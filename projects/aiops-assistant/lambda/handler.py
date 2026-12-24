"""Kira's SRE + SecOps tools in one Lambda, routed by apiPath (see ../schemas/*.json).

One function serves all Bedrock action groups; the envelope and parameter
parsing live here once instead of across separate functions.
"""

import json
import os
from datetime import datetime, timedelta, timezone

import boto3

DEFAULT_REGION = os.environ.get("AWS_REGION", "us-east-1")
DEFAULT_CLUSTER = os.environ.get("EKS_CLUSTER_NAME", "eks-cluster")
DEFAULT_LOG_GROUP = os.environ.get("LOG_GROUP_NAME", f"/aws/containerinsights/{DEFAULT_CLUSTER}/application")
DEFAULT_NAMESPACE = os.environ.get("K8S_NAMESPACE", "boutique")
GUARDDUTY_DETECTOR_ID = os.environ.get("GUARDDUTY_DETECTOR_ID", "")

def fetch_logs(params):
    filter_pattern = params.get("filter_pattern", "ERROR")
    log_group_name = params.get("log_group_name", DEFAULT_LOG_GROUP)
    hours_back = int(params.get("hours_back", "1"))
    region = params.get("region", DEFAULT_REGION)

    cloudwatch_logs = boto3.client("logs", region_name=region)

    end_time = int(datetime.now(timezone.utc).timestamp() * 1000)
    start_time = int((datetime.now(timezone.utc) - timedelta(hours=hours_back)).timestamp() * 1000)

    try:
        response = cloudwatch_logs.filter_log_events(
            logGroupName=log_group_name,
            startTime=start_time,
            endTime=end_time,
            filterPattern=filter_pattern,
            limit=50,
        )

        events = response.get("events", [])

        if not events:
            return {
                "status": "no_logs_found",
                "message": f"No logs matching '{filter_pattern}' in {log_group_name} ({region}) for the last {hours_back} hour(s).",
                "log_group": log_group_name,
                "filter": filter_pattern,
                "time_range_hours": hours_back,
                "region": region,
            }

        formatted_logs = []
        for e in events:
            timestamp = datetime.fromtimestamp(e["timestamp"] / 1000, tz=timezone.utc).strftime(
                "%Y-%m-%d %H:%M:%S UTC"
            )
            formatted_logs.append(
                {"timestamp": timestamp, "message": e["message"].strip()}
            )

        return {
            "status": "logs_found",
            "log_group": log_group_name,
            "filter": filter_pattern,
            "time_range_hours": hours_back,
            "region": region,
            "total_events": len(formatted_logs),
            "logs": formatted_logs,
        }

    except cloudwatch_logs.exceptions.ResourceNotFoundException:
        return {
            "status": "error",
            "message": f"Log group '{log_group_name}' does not exist in {region}.",
        }
    except Exception as e:
        return {"status": "error", "message": str(e)}


def fetch_metrics(params):
    name = params.get("metric_name", "namespace_number_of_running_pods")
    namespace = params.get("namespace", "ContainerInsights")
    statistic = params.get("statistic", "Average")
    hours = max(1, min(int(params.get("hours_back", "1")), 24))
    period = max(1, min(int(params.get("period_minutes", "5")), 60))
    end = datetime.now(timezone.utc)

    dimensions = []
    if namespace == "ContainerInsights":
        dimensions.append({"Name": "ClusterName", "Value": DEFAULT_CLUSTER})
        if name == "namespace_number_of_running_pods" and not params.get("dimension_name"):
            dimensions.append({"Name": "Namespace", "Value": DEFAULT_NAMESPACE})

    supplied = (params.get("dimension_name"), params.get("dimension_value"))
    if any(supplied) and not all(supplied):
        raise ValueError("Supply both dimension_name and dimension_value.")
    if all(supplied):
        key, value = supplied
        if not any(dimension["Name"] == key for dimension in dimensions):
            dimensions.append({"Name": key, "Value": value})
        elif not any(dimension["Name"] == key and dimension["Value"] == value for dimension in dimensions):
            raise ValueError("Container Insights metrics are scoped to the configured EKS cluster.")

    response = boto3.client("cloudwatch", region_name=DEFAULT_REGION).get_metric_statistics(
        Namespace=namespace,
        MetricName=name,
        Dimensions=dimensions,
        StartTime=end - timedelta(hours=hours),
        EndTime=end,
        Period=period * 60,
        Statistics=[statistic],
    )
    points = sorted(response.get("Datapoints", []), key=lambda point: point["Timestamp"])
    if not points:
        return {"status": "no_data", "metric": name, "namespace": namespace, "dimensions": dimensions}

    return {
        "status": "ok",
        "metric": name,
        "namespace": namespace,
        "dimensions": dimensions,
        "statistic": statistic,
        "unit": points[-1].get("Unit"),
        "latest": points[-1][statistic],
        "datapoints": [
            {"time": point["Timestamp"].isoformat(), "value": point[statistic]}
            for point in points[-48:]
        ],
    }


def check_eks_health(cluster_name, k8s_namespace):
    eks = boto3.client("eks", region_name=DEFAULT_REGION)

    cluster = eks.describe_cluster(name=cluster_name)["cluster"]
    cluster_healthy = cluster["status"] == "ACTIVE"

    nodegroup_names = eks.list_nodegroups(clusterName=cluster_name)["nodegroups"]
    nodegroups = []
    for ng_name in nodegroup_names:
        ng = eks.describe_nodegroup(clusterName=cluster_name, nodegroupName=ng_name)["nodegroup"]
        issues = ng.get("health", {}).get("issues", [])
        nodegroups.append({
            "name": ng_name,
            "status": ng["status"],
            "desired_nodes": ng["scalingConfig"]["desiredSize"],
            "healthy": ng["status"] == "ACTIVE" and not issues,
            "issues": [i["message"] for i in issues],
        })

    telemetry = fetch_metrics({
        "dimension_name": "Namespace",
        "dimension_value": k8s_namespace,
        "period_minutes": "1",
    })
    nodes_healthy = bool(nodegroups) and all(n["healthy"] for n in nodegroups)
    workloads_observed = telemetry["status"] == "ok"
    return {
        "cluster": cluster_name,
        "namespace": k8s_namespace,
        "cluster_status": cluster["status"],
        "nodegroups": nodegroups,
        "running_pods": telemetry.get("latest"),
        "workload_telemetry": telemetry["status"],
        "all_healthy": cluster_healthy and nodes_healthy and workloads_observed and telemetry["latest"] > 0,
    }


def fetch_health(params):
    cluster_name = params.get("cluster_name", DEFAULT_CLUSTER)
    k8s_namespace = params.get("namespace", DEFAULT_NAMESPACE)

    try:
        eks_health = check_eks_health(cluster_name, k8s_namespace)
        return {
            "status": "success",
            "overall_healthy": eks_health["all_healthy"],
            "details": {"eks": eks_health},
        }
    except Exception as e:
        return {"status": "error", "message": str(e)}


def fetch_security_findings(params):
    min_severity = float(params.get("min_severity", "4.0"))
    max_results = min(int(params.get("max_results", "10")), 25)
    findings = {"guardduty": [], "securityhub": []}

    try:
        if GUARDDUTY_DETECTOR_ID:
            gd = boto3.client("guardduty", region_name=DEFAULT_REGION)
            ids_resp = gd.list_findings(
                DetectorId=GUARDDUTY_DETECTOR_ID,
                FindingCriteria={
                    "Criterion": {
                        "severity": {"Gte": int(min_severity)},
                        "service.archived": {"Eq": ["false"]},
                    }
                },
                MaxResults=max_results,
            )
            finding_ids = ids_resp.get("FindingIds", [])
            if finding_ids:
                details = gd.get_findings(
                    DetectorId=GUARDDUTY_DETECTOR_ID,
                    FindingIds=finding_ids,
                )
                for f in details.get("Findings", []):
                    findings["guardduty"].append({
                        "id": f.get("Id"),
                        "type": f.get("Type"),
                        "severity": f.get("Severity"),
                        "title": f.get("Title"),
                        "updated_at": f.get("UpdatedAt"),
                    })
    except Exception as e:
        findings["guardduty_error"] = str(e)

    try:
        sh = boto3.client("securityhub", region_name=DEFAULT_REGION)
        sh_resp = sh.get_findings(
            Filters={
                "RecordState": [{"Value": "ACTIVE", "Comparison": "EQUALS"}],
                "WorkflowStatus": [{"Value": "NEW", "Comparison": "EQUALS"}],
                "SeverityLabel": [
                    {"Value": "CRITICAL", "Comparison": "EQUALS"},
                    {"Value": "HIGH", "Comparison": "EQUALS"},
                ],
            },
            MaxResults=max_results,
        )
        for f in sh_resp.get("Findings", []):
            findings["securityhub"].append({
                "id": f.get("Id"),
                "title": f.get("Title"),
                "severity": f.get("Severity", {}).get("Label"),
                "product": f.get("ProductName"),
                "updated_at": f.get("UpdatedAt"),
            })
    except Exception as e:
        findings["securityhub_error"] = str(e)

    return {"status": "ok", "region": DEFAULT_REGION, "findings": findings}


def fetch_cloudtrail_events(params):
    event_name = params.get("event_name")
    hours_back = int(params.get("hours_back", "6"))

    try:
        ct = boto3.client("cloudtrail", region_name=DEFAULT_REGION)
        end_time = datetime.now(timezone.utc)
        start_time = end_time - timedelta(hours=hours_back)

        kwargs = {
            "StartTime": start_time,
            "EndTime": end_time,
            "MaxResults": 25,
        }
        if event_name:
            kwargs["LookupAttributes"] = [
                {"AttributeKey": "EventName", "AttributeValue": event_name}
            ]

        resp = ct.lookup_events(**kwargs)
        events = []
        for ev in resp.get("Events", []):
            events.append({
                "event_time": ev.get("EventTime").isoformat() if ev.get("EventTime") else None,
                "event_name": ev.get("EventName"),
                "event_source": ev.get("EventSource"),
                "username": ev.get("Username"),
                "read_only": ev.get("ReadOnly"),
            })
        return {"status": "ok", "hours_back": hours_back, "events": events}
    except Exception as e:
        return {"status": "error", "message": str(e)}


TOOLS = {
    "/fetch_cloudwatch_logs": fetch_logs,
    "/fetch_cloudwatch_metrics": fetch_metrics,
    "/fetch_service_health": fetch_health,
    "/fetch_security_findings": fetch_security_findings,
    "/fetch_cloudtrail_events": fetch_cloudtrail_events,
}


def lambda_handler(event, context):
    params = {}
    for param in event.get("parameters", []):
        params[param["name"]] = param["value"]

    tool = TOOLS.get(event.get("apiPath", ""))
    if tool is None:
        result = {"status": "error", "message": f"Unknown apiPath: {event.get('apiPath')}"}
    else:
        try:
            result = tool(params)
        except Exception as error:
            result = {"status": "error", "message": str(error)}

    return {
        "messageVersion": "1.0",
        "response": {
            "actionGroup": event.get("actionGroup", ""),
            "apiPath": event.get("apiPath", ""),
            "httpMethod": event.get("httpMethod", ""),
            "httpStatusCode": 200,
            "responseBody": {
                "application/json": {
                    "body": json.dumps(result, separators=(",", ":"))
                }
            },
        },
    }
