"""Scan a freshly built APK against an operator-controlled MobSF service."""
import argparse
import hashlib
import json
import os
import re
import sys
import zipfile
from pathlib import Path
from urllib.parse import urlsplit

import requests

from mobsf_triage import markdown, triage


def validate_apk(path):
    if path.suffix.lower() != ".apk" or not path.is_file():
        raise ValueError("Expected an APK file")
    with zipfile.ZipFile(path) as archive:
        names = set(archive.namelist())
        if "AndroidManifest.xml" not in names or not any(re.fullmatch(r"classes\d*\.dex", n) for n in names):
            raise ValueError("File is not an Android APK")
        if "BundleConfig.pb" in names or "base/manifest/AndroidManifest.xml" in names:
            raise ValueError("AAB is not an APK")


def validate_url(url):
    parsed = urlsplit(url)
    if (parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password
            or parsed.query or parsed.fragment or parsed.hostname == "mobsf.live"
            or parsed.hostname.endswith(".mobsf.live")):
        raise ValueError("Use an HTTPS operator-controlled private MobSF server, not a public shared scanner")
    return url.rstrip("/")


def post(session, base, endpoint, timeout=180, **kwargs):
    response = session.post(base + "/api/v1/" + endpoint, timeout=timeout,
                            allow_redirects=False, **kwargs)
    if response.status_code != 200:
        raise RuntimeError(f"MobSF {endpoint} failed (HTTP {response.status_code})")
    return response


def json_response(response):
    data = response.json()
    if not isinstance(data, dict) or data.get("error"):
        raise ValueError("MobSF returned an invalid/error report")
    return data


def run(apk, policy_path, output, session, base):
    validate_apk(apk)
    output.mkdir(parents=True, exist_ok=True)
    with apk.open("rb") as file:
        digest = hashlib.file_digest(file, "sha256").hexdigest()
    with apk.open("rb") as file:
        upload = json_response(post(session, base, "upload", files={"file": (apk.name, file, "application/vnd.android.package-archive")}))
    checksum = upload.get("hash", "")
    if not isinstance(checksum, str) or not re.fullmatch(r"[a-fA-F0-9]{32}", checksum) or upload.get("scan_type") != "apk":
        raise ValueError("MobSF did not recognize the upload as an APK")
    json_response(post(session, base, "scan", timeout=1800, data={"hash": checksum, "re_scan": "1"}))
    report = json_response(post(session, base, "report_json", data={"hash": checksum}))
    if report.get("package_name") != "com.mohamedessa.aho":
        raise ValueError("Report does not belong to the AHO customer Android package")
    if report.get("md5", checksum).lower() != checksum.lower():
        raise ValueError("Report checksum mismatch")
    essential = ("manifest_analysis", "code_analysis", "permissions", "certificate_analysis")
    if any(key not in report for key in essential):
        raise ValueError("Incomplete/unsupported MobSF report: do not treat as clean")
    result = triage(report, json.loads(policy_path.read_text()), digest)
    (output / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2))
    (output / "triage.json").write_text(json.dumps(result, ensure_ascii=False, indent=2))
    summary = markdown(result)
    (output / "summary.md").write_text(summary)
    pdf = post(session, base, "download_pdf", data={"hash": checksum})
    if not pdf.content.startswith(b"%PDF-"):
        raise ValueError("MobSF did not return a PDF report")
    (output / "report.pdf").write_bytes(pdf.content)
    print(json.dumps({"counts": result["counts"], "needs_priority_review": result["needs_priority_review"]}))
    summary_path = os.getenv("GITHUB_STEP_SUMMARY")
    if summary_path:
        with open(summary_path, "a") as file:
            file.write(summary)
    return 2 if result["needs_priority_review"] else 0


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--apk", type=Path, required=True)
    parser.add_argument("--policy", type=Path, default=Path("security/mobsf-policy.json"))
    parser.add_argument("--output", type=Path, default=Path("/tmp/aho-security-reports"))
    args = parser.parse_args()
    try:
        key = os.getenv("MOBSF_API_KEY")
        if not key:
            raise ValueError("MOBSF_API_KEY is not configured")
        base = validate_url(os.getenv("MOBSF_URL", ""))
        with requests.Session() as session:
            session.headers["Authorization"] = key
            return run(args.apk, args.policy, args.output, session, base)
    except (ValueError, RuntimeError, OSError, requests.RequestException):
        print("Scan incomplete: check private scanner configuration/connectivity or report schema. No clean result recorded.", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())