"""Offline checks for the Bedrock action-group contract and CloudWatch telemetry."""

import importlib.util
import json
import sys
import unittest
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import Mock, patch
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "lambda" / "handler.py"
spec = importlib.util.spec_from_file_location("flowstack_handler", SOURCE)
handler = importlib.util.module_from_spec(spec)
with patch.dict(sys.modules, {"boto3": Mock()}):
    spec.loader.exec_module(handler)


class HandlerSmokeTest(unittest.TestCase):
    def invoke(self, path, **params):
        result = handler.lambda_handler({
            "actionGroup": "audit",
            "apiPath": path,
            "httpMethod": "GET",
            "parameters": [{"name": name, "value": value} for name, value in params.items()],
        }, None)
        self.assertEqual(result["response"]["httpStatusCode"], 200)
        body = result["response"]["responseBody"]["application/json"]["body"]
        return json.loads(body)

    def test_schemas_and_lambda_package(self):
        paths = set()
        for source in (ROOT / "schemas").glob("*.json"):
            paths.update(json.loads(source.read_text(encoding="utf-8"))["paths"])
        self.assertEqual(paths, set(handler.TOOLS))
        with ZipFile(SOURCE.with_name("aiops-tools.zip")) as archive:
            self.assertEqual(archive.read("handler.py").decode().splitlines(),
                             SOURCE.read_text(encoding="utf-8").splitlines())

    def test_metrics_use_cloudwatch_and_report_latest_datapoint(self):
        client = Mock()
        client.get_metric_statistics.return_value = {"Datapoints": [
            {"Timestamp": datetime(2026, 1, 1, 0, 5, tzinfo=timezone.utc), "Average": 13},
            {"Timestamp": datetime(2026, 1, 1, 0, 0, tzinfo=timezone.utc), "Average": 12},
        ]}
        with patch.object(handler.boto3, "client", return_value=client):
            body = self.invoke("/fetch_cloudwatch_metrics",
                               metric_name="namespace_number_of_running_pods",
                               namespace="ContainerInsights")
        self.assertEqual(body["latest"], 13)
        self.assertEqual([point["value"] for point in body["datapoints"]], [12, 13])
        self.assertIn({"Name": "Namespace", "Value": handler.DEFAULT_NAMESPACE},
                      client.get_metric_statistics.call_args.kwargs["Dimensions"])

    def test_health_does_not_report_healthy_without_telemetry(self):
        eks = Mock()
        eks.describe_cluster.return_value = {"cluster": {"status": "ACTIVE"}}
        eks.list_nodegroups.return_value = {"nodegroups": ["workers"]}
        eks.describe_nodegroup.return_value = {"nodegroup": {
            "status": "ACTIVE", "scalingConfig": {"desiredSize": 2},
        }}
        metrics = Mock()
        metrics.get_metric_statistics.return_value = {}
        with patch.object(handler.boto3, "client", side_effect=[eks, metrics]):
            body = self.invoke("/fetch_service_health")
        self.assertFalse(body["overall_healthy"])
        self.assertEqual(body["details"]["eks"]["workload_telemetry"], "no_data")


if __name__ == "__main__":
    unittest.main()
