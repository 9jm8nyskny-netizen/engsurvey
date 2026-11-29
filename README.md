# دليل مقابلة حديقة الأمير ماجد

**Associations Between Path Shading, Thermal Exposure, and Walking Use in Prince Majid Park, Jeddah**

| الصفحة | الرابط | لمن |
|---|---|---|
| المقابلة | https://9jm8nyskny-netizen.github.io/engsurvey/ | مدير المشروع ومهندس المشروع |
| النتائج (خاصة) | https://9jm8nyskny-netizen.github.io/engsurvey/results.html | صاحب البحث فقط بعد الدخول بحساب Google |

- قاعدة البيانات: Firebase Firestore، مجموعة `interviews`.
- القواعد في `firestore.rules`: الحفظ لأي شخص عنده رابط المقابلة، والقراءة والحذف للمسؤول فقط.
- الأسئلة كلها في `js/schema.js` (31 سؤالاً من دليل المقابلة).
- صفحة النتائج: رسم لكل سؤال، إجابات «أخرى» والملاحظات، عرض كل مقابلة كاملة وطباعتها، تصدير CSV، طباعة PDF، بطاقة QR.
