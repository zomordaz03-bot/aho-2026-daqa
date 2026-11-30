"""Evidence-based triage; never patches code or suppresses scanner findings."""
import re
from collections import Counter
from datetime import date

SEVERITIES = {"critical", "high", "medium", "warning", "low", "info", "informational", "secure", "good"}


def safe_rule(value):
    # Identifiers only, never source snippets or descriptions in logs.
    text = str(value)
    if re.fullmatch(r"[a-z][a-z0-9_.]{0,119}", text) or re.fullmatch(r"android\.permission\.[A-Z_]+", text):
        return text
    return "redacted_rule"


def normalize(report):
    findings = []

    def add(source, rule, severity, path):
        raw = str(severity).lower()
        if raw not in SEVERITIES:
            raw = "unknown"
        level = {"warning": "medium", "informational": "info"}.get(raw, raw)
        findings.append({"source": source, "rule": safe_rule(rule), "severity": level, "path": path})

    def walk(value, source, path, rule=None):
        if isinstance(value, dict):
            if "severity" in value:
                add(source, value.get("rule", value.get("rule_id", rule or path)), value["severity"], path)
            for key, child in value.items():
                if isinstance(child, (dict, list)):
                    walk(child, source, f"{path}/{safe_rule(key)}", key)
        elif isinstance(value, list):
            # MobSF certificate findings are [severity, title, description] triples.
            if value and isinstance(value[0], str) and value[0].lower() in SEVERITIES:
                add(source, value[1] if len(value) > 1 else path, value[0], path)
            else:
                for index, child in enumerate(value):
                    walk(child, source, f"{path}/{index}", rule)

    for source, value in report.items():
        if source != "permissions":
            walk(value, safe_rule(source), safe_rule(source))
    covered = {f["source"] for f in findings}
    for source in ("manifest_analysis", "code_analysis", "certificate_analysis", "binary_analysis", "network_security", "firebase_urls"):
        if report.get(source) and source not in covered:
            findings.append({"source": source, "rule": "schema_review", "severity": "unknown", "path": source})
    return findings


def validate_policy(policy):
    if policy.get("schema_version") != 1:
        raise ValueError("Unsupported triage policy")
    if not isinstance(policy.get("required_permissions"), dict) or not isinstance(policy.get("exceptions"), list):
        raise ValueError("Invalid triage policy")
    for permission, reason in policy["required_permissions"].items():
        if not permission.startswith("android.permission.") or not str(reason).strip():
            raise ValueError("Permissions need an explicit functional reason")
    for exception in policy["exceptions"]:
        required = ("source", "rule", "path", "severity", "reason", "evidence", "reviewer", "expires", "apk_sha256")
        if any(not exception.get(key) for key in required):
            raise ValueError("Exception needs evidence, reviewer, expiry and exact APK hash")
        date.fromisoformat(exception["expires"])
        if not re.fullmatch(r"[a-f0-9]{64}", exception["apk_sha256"]):
            raise ValueError("Exception must refer to an exact APK SHA256")


def triage(report, policy, apk_sha256, today=None):
    validate_policy(policy)
    today = today or date.today()
    findings = normalize(report)
    for finding in findings:
        level = finding["severity"]
        finding["classification"] = (
            "priority_review" if level in {"critical", "high"} else
            "context_review" if level not in {"info", "secure", "good"} else "informational"
        )
        for exception in policy["exceptions"]:
            if (exception["source"] == finding["source"] and exception["rule"] == finding["rule"]
                    and exception["path"] == finding["path"]
                    and exception["severity"] == level and exception["apk_sha256"] == apk_sha256
                    and today <= date.fromisoformat(exception["expires"])):
                finding["classification"] = "reviewed_exception"
                finding["exception_expires"] = exception["expires"]
                break
    permissions = report.get("permissions", {})
    if not isinstance(permissions, dict):
        raise ValueError("Unsupported permissions report schema")
    for name in permissions:
        required = name in policy["required_permissions"]
        findings.append({"source": "permissions", "rule": safe_rule(name), "severity": "permission",
                         "classification": "required_permission" if required else "context_review",
                         "path": "permissions/" + safe_rule(name)})
    counts = dict(Counter(f["classification"] for f in findings))
    return {"apk_sha256": apk_sha256, "findings": findings, "counts": counts,
            "needs_priority_review": counts.get("priority_review", 0) > 0}


def markdown(result):
    labels = {"priority_review": "مراجعة ذات أولوية — ليست تأكيدًا تلقائيًا لثغرة",
              "context_review": "تحتاج مراجعة السياق", "informational": "معلومة",
              "required_permission": "صلاحية مطلوبة وظيفيًا — لا تعفي سوء استخدامها",
              "reviewed_exception": "استثناء موثق لهذا الملف فقط"}
    lines = ["# فحص AHO الأمني", "", "فحص APK ثابت، وليس فحصًا للسيرفر أو iOS أو ضمانًا لخلو التطبيق من الثغرات.",
             "لا يغيّر التطبيق ولا ينشر نسخة ولا يصلح ملاحظة تلقائيًا.", "",
             f"APK SHA256: `{result['apk_sha256']}`", "", "## التصنيف"]
    lines.extend(f"- {labels[k]}: {v}" for k, v in sorted(result["counts"].items()))
    lines += ["", "## الملاحظات", "", "| المصدر | القاعدة | الشدة | التصنيف |", "|---|---|---|---|"]
    for item in result["findings"]:
        lines.append(f"| {item['source']} | {item['rule']} | {item['severity']} | {labels[item['classification']]} |")
    return "\n".join(lines) + "\n"