# Changelog

يتبع [Keep a Changelog](https://keepachangelog.com/) و[SemVer](https://semver.org/lang/ar/).

## [1.0.0] - غير منشور

### Added
- الحاوية الأساسية للتطبيق (`App.tsx`) مع طبقة عرض واجهة AHO داخل WebView.
- مزامنة سجل التنقل بين الحاوية والويب (رجوع/تقدّم على iOS و Android).
- حقن خط Cairo وإعدادات الـ text rendering لمطابقة الويب حرفيًا.
- دعم Safe Area / عرض edge-to-edge على أجهزة الـ notch.
- شاشة تحميل وشاشة انقطاع اتصال بهوية AHO مع إعادة المحاولة و pull-to-refresh.
- بروفايلات بناء EAS: development / preview / testflight / production.
- تحميل الإعدادات من متغيرات البيئة عبر `app.config.ts`.

### Notes
- الحاوية طبقة عرض فقط؛ منطق العمل كله في الباك اند والويب.
