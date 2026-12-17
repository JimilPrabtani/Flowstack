"""Kira's SRE + SecOps tools in one Lambda, routed by apiPath (see ../schemas/*.json).

One function serves all Bedrock action groups; the envelope and parameter
parsing live here once instead of across separate functions.
"""

import json
import os
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

import boto3

DEFAULT_LOG_GROUP = os.environ.get("LOG_GROUP_NAME", "/eks/boutique/pods")
DEFAULT_REGION = os.environ.get("AWS_REGION", "us-east-1")
DEFAULT_CLUSTER = os.environ.get("EKS_CLUSTER_NAME", "eks-cluster")
DEFAULT_NAMESPACE = os.environ.get("K8S_NAMESPACE", "boutique")
PROMETHEUS_URL = os.environ.get("PROMETHEUS_URL", "")
GUARDDUTY_DETECTOR_ID = os.environ.get("GUARDDUTY_DETECTOR_ID", "")

METRIC_QUERIES = {
    "pod_cpu_utilization": 'sum(rate(container_cpu_usage_seconds_total{{namespace="{namespace}", container!=""}}[5m])) by (pod)',
    "pod_memory_utilization": 'sum(container_memory_working_set_bytes{{namespace="{namespace}", container!=""}}) by (pod)',
    "pod_restarts": 'increase(kube_pod_container_status_restarts_total{{namespace="{namespace}"}}[1h])',
    "deployment_replicas_unavailable": 'kube_deployment_status_replicas_unavailable{{namespace="{namespace}"}}',
    "deployment_replicas_available": 'kube_deployment_status_replicas_available{{namespace="{namespace}"}}',
}


def _require_prometheus():
    if not PROMETHEUS_URL or "<" in PROMETHEUS_URL:
        raise ValueError(
            "PROMETHEUS_URL is not configured on the aiops-tools Lambda environment."
        )


def prometheus_query(query):
    """Run an instant PromQL query and return the result."""
    _require_prometheus()
    url = f"{PROMETHEUS_URL}/api/v1/query?query={urllib.parse.quote(query)}"
    with urllib.request.urlopen(url, timeout=10) as resp:
        return json.loads(resp.read())["data"]["result"]


def prometheus_range_query(query, hours_back, step="5m"):
    """Run a range PromQL query and return time-series data."""
    _require_prometheus()
    end = int(datetime.now(timezone.utc).timestamp())
    start = end - (hours_back * 3600)
    url = (
        f"{PROMETHEUS_URL}/api/v1/query_range"
        f"?query={urllib.parse.quote(query)}"
        f"&start={start}&end={end}&step={step}"
    )
    with urllib.request.urlopen(url, timeout=10) as resp:
        return json.loads(resp.read())["data"]["result"]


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
    metric_name = params.get("metric_name", "pod_cpu_utilization")
    namespace = params.get("namespace", DEFAULT_NAMESPACE)
    hours_back = int(params.get("hours_back", "1"))

    try:
        if metric_name in METRIC_QUERIES:
            query = METRIC_QUERIES[metric_name].format(namespace=namespace)
        else:
            query = metric_name.format(namespace=namespace)

        raw_results = prometheus_range_query(query, hours_back)

        if not raw_results:
            return {"status": "no_data", "metric": metric_name, "ns": namespace}

        series = []
        for r in raw_results[:10]:
            label = r["metric"].get("pod") or r["metric"].get("deployment") or "unknown"
            values = [float(v[1]) for v in r["values"]]
            series.append({
                "pod": label,
                "cur": round(values[-1], 3),
                "avg": round(sum(values) / len(values), 3),
                "max": round(max(values), 3),
            })

        return {"status": "ok", "metric": metric_name, "ns": namespace, "data": series}

    except Exception as e:
        return {"status": "error", "message": str(e)}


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

    desired_results = prometheus_query(
        f'kube_deployment_spec_replicas{{namespace="{k8s_namespace}"}}'
    )
    available_results = prometheus_query(
        f'kube_deployment_status_replicas_available{{namespace="{k8s_namespace}"}}'
    )
    available_map = {r["metric"].get("deployment"): int(float(r["value"][1])) for r in available_results}

    deployments = []
    unhealthy_deployments = []
    for r in desired_results:
        name = r["metric"].get("deployment")
        desired = int(float(r["value"][1]))
        available = available_map.get(name, 0)
        healthy = desired > 0 and available == desired
        issue = "scaled to zero" if desired == 0 else (f"{desired - available} replica(s) unavailable" if not healthy else None)
        deployments.append({"name": name, "desired": desired, "available": available, "healthy": healthy})
        if not healthy:
            unhealthy_deployments.append({"name": name, "issue": issue})

    restart_results = prometheus_query(
        f'increase(kube_pod_container_status_restarts_total{{namespace="{k8s_namespace}"}}[1h])'
    )
    crashing_pods = [
        {
            "pod": r["metric"].get("pod"),
            "container": r["metric"].get("container"),
            "restarts": round(float(r["value"][1]), 1),
        }
        for r in restart_results if float(r["value"][1]) > 0
    ]
    crashing_pods.sort(key=lambda x: x["restarts"], reverse=True)

    all_healthy = (
        cluster_healthy
        and all(n["healthy"] for n in nodegroups)
        and not unhealthy_deployments
        and not crashing_pods
    )

    return {
        "cluster": cluster_name,
        "ns": k8s_namespace,
        "cluster_status": cluster["status"],
        "nodes_healthy": all(n["healthy"] for n in nodegroups),
        "deployments": deployments,
        "unhealthy_deployments": unhealthy_deployments,
        "crashing_pods": crashing_pods,
        "all_healthy": all_healthy,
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
        result = tool(params)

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
