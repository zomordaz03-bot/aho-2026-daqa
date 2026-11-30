import copy
import json
import sys
import tempfile
import unittest
import zipfile
from datetime import date, timedelta
from pathlib import Path
from unittest.mock import Mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from security_schedule import is_due
from mobsf_triage import triage
from mobsf_scan import run, validate_apk, validate_url

POLICY = json.loads((Path(__file__).resolve().parents[2] / "security/mobsf-policy.json").read_text())
SHA = "a" * 64
REPORT = {
    "package_name": "com.mohamedessa.aho", "md5": "b" * 32,
    "manifest_analysis": {"manifest_findings": [{"rule": "exported_component", "severity": "high"}]},
    "code_analysis": {"findings": {"insecure_storage": {"metadata": {"severity": "warning"}}}},
    "permissions": {"android.permission.ACCESS_FINE_LOCATION": {"status": "dangerous"}},
    "certificate_analysis": {"certificate_findings": [["high", "debug_certificate", "analysis signing"]]}
}


class SecurityRules(unittest.TestCase):
    def test_every_three_days_across_month_and_year(self):
        start = date(2026, 11, 30)
        actual = [start + timedelta(days=i) for i in range(100) if is_due(start + timedelta(days=i))]
        self.assertEqual(actual[:3], [date(2026, 11, 30), date(2026, 12, 3), date(2026, 12, 6)])
        self.assertTrue(all((b - a).days == 3 for a, b in zip(actual, actual[1:])))
        self.assertFalse(is_due(date(2026, 11, 29)))

    def test_required_location_does_not_hide_exported_component(self):
        result = triage(REPORT, POLICY, SHA)
        self.assertEqual(result["counts"]["required_permission"], 1)
        self.assertEqual(result["counts"]["priority_review"], 2)
        self.assertTrue(result["needs_priority_review"])

    def test_unknown_permission_needs_review(self):
        report = copy.deepcopy(REPORT)
        report["permissions"] = {"android.permission.READ_SMS": {}}
        result = triage(report, POLICY, SHA)
        self.assertEqual(result["findings"][-1]["classification"], "context_review")

    def test_exact_evidence_exception_only_for_reviewed_binary(self):
        policy = copy.deepcopy(POLICY)
        policy["exceptions"] = [{"source": "manifest_analysis", "rule": "exported_component", "severity": "high",
            "path": "manifest_analysis/manifest_findings/0",
            "reason": "fixture review", "evidence": "fixture evidence", "reviewer": "reviewer",
            "expires": "2026-12-03", "apk_sha256": SHA}]
        result = triage(REPORT, policy, SHA, date(2026, 12, 2))
        self.assertEqual(result["counts"]["reviewed_exception"], 1)
        self.assertTrue(result["needs_priority_review"])
        self.assertNotIn("reviewed_exception", triage(REPORT, policy, "c" * 64, date(2026, 12, 2))["counts"])
        self.assertNotIn("reviewed_exception", triage(REPORT, policy, SHA, date(2026, 12, 4))["counts"])

    def test_no_blanket_undocumented_exception(self):
        policy = copy.deepcopy(POLICY)
        policy["exceptions"] = [{"source": "manifest_analysis", "rule": "exported_component"}]
        with self.assertRaises(ValueError):
            triage(REPORT, policy, SHA)

    def test_exception_does_not_hide_another_component_with_same_rule(self):
        report = copy.deepcopy(REPORT)
        report["manifest_analysis"]["manifest_findings"].append({"rule": "exported_component", "severity": "high"})
        policy = copy.deepcopy(POLICY)
        policy["exceptions"] = [{"source": "manifest_analysis", "rule": "exported_component", "severity": "high",
            "path": "manifest_analysis/manifest_findings/0", "reason": "fixture", "evidence": "fixture",
            "reviewer": "reviewer", "expires": "2026-12-03", "apk_sha256": SHA}]
        result = triage(report, policy, SHA, date(2026, 12, 2))
        self.assertEqual(result["counts"]["reviewed_exception"], 1)
        self.assertEqual(result["counts"]["priority_review"], 2)

    def test_unrecognized_schema_not_silently_clean(self):
        report = copy.deepcopy(REPORT)
        report["binary_analysis"] = {"unrecognized": "finding"}
        self.assertTrue(any(f["source"] == "binary_analysis" and f["severity"] == "unknown"
                            for f in triage(report, POLICY, SHA)["findings"]))

    def test_https_and_no_public_scanner_or_embedded_credentials(self):
        for url in ("http://scanner.example", "https://mobsf.live", "https://a.mobsf.live", "https://user:pass@scanner.example"):
            with self.assertRaises(ValueError):
                validate_url(url)
        self.assertEqual(validate_url("https://scanner.example/"), "https://scanner.example")

    def test_reject_aab_disguised_as_apk(self):
        with tempfile.TemporaryDirectory() as temp:
            apk = Path(temp) / "file.apk"
            with zipfile.ZipFile(apk, "w") as archive:
                archive.writestr("BundleConfig.pb", b"test")
                archive.writestr("base/manifest/AndroidManifest.xml", b"test")
            with self.assertRaises(ValueError):
                validate_apk(apk)

    def test_upload_scan_reports_complete_flow_with_fixture(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            apk = root / "fixture.apk"
            with zipfile.ZipFile(apk, "w") as archive:
                archive.writestr("AndroidManifest.xml", b"fixture")
                archive.writestr("classes.dex", b"fixture")
            policy_path = root / "policy.json"
            policy_path.write_text(json.dumps(POLICY))
            def response(data=None, content=b""):
                item = Mock(status_code=200, content=content)
                item.json.return_value = data
                return item
            session = Mock()
            session.post.side_effect = [response({"hash": "b" * 32, "scan_type": "apk"}),
                                       response({"status": "ok"}), response(REPORT), response(content=b"%PDF-fixture")]
            output = root / "reports"
            self.assertEqual(run(apk, policy_path, output, session, "https://scanner.example"), 2)
            self.assertEqual({p.name for p in output.iterdir()}, {"report.json", "report.pdf", "triage.json", "summary.md"})
            calls = session.post.call_args_list
            self.assertEqual([c.args[0].split("/")[-1] for c in calls], ["upload", "scan", "report_json", "download_pdf"])
            self.assertTrue(all(c.kwargs["allow_redirects"] is False for c in calls))

    def test_remote_error_is_not_a_clean_result(self):
        from mobsf_scan import post
        session = Mock()
        session.post.return_value = Mock(status_code=502)
        with self.assertRaises(RuntimeError):
            post(session, "https://scanner.example", "scan")


if __name__ == "__main__":
    unittest.main()