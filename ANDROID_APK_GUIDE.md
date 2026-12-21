# دليل بناء APK للعبة قفزة الأبطال – Qafzat AlAbtal

هذا المشروع جاهز تماماً لبناء ملف **Android APK (نسخة Debug تجريبية)** بالوضع الأفقي **16:9** مع الاحتفاظ بجميع المراحل الثماني، الشخصيات، الحركات الـ 14، الصوتيات، وخيارات جودة الرسومات الثلاثة، وربط اللعب الجماعي مباشرة بالخادم.

## الطريقة الأسهل (تلقائياً عبر GitHub Actions بدون تثبيت Android Studio)
1. ارفع هذا المشروع إلى مستودع GitHub (أو زامن المشروع مع GitHub).
2. ادخل إلى تبويب **Actions** في المستودع.
3. شغّل مسار العمل **Build Android Debug APK (Qafzat AlAbtal)**.
4. تأكد من رابط الخادم (`ws_url`) أو استخدم الرابط الافتراضي:
   `wss://ais-pre-tdf6qij5hwdf63srqgq5v5-578197859083.europe-west2.run.app/ws`
5. بعد انتهاء البناء، حمّل ملف `QafzatAlAbtal-debug-apk` (`app-debug.apk`) وثبّته على هاتفك الأندرويد.

## الطريقة اليدوية محلياً (باستخدام Node.js + Java 21 + Android Studio)
```bash
npm install
VITE_WS_URL="wss://ais-pre-tdf6qij5hwdf63srqgq5v5-578197859083.europe-west2.run.app/ws" npm run build
npm install --no-save @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```
الناتج: `android/app/build/outputs/apk/debug/app-debug.apk`

## ملاحظات وقيود مهمة
- النسخة الناتجة من `assembleDebug` هي **Debug APK** (موقّعة بمفتاح تطوير تجريبي)، وليست Release لمتجر Google Play.
- اللعب الجماعي يعتمد على بقاء الخادم المستضاف متصلاً ونشطاً؛ أما اللعب الفردي فيعمل بالملفات المدمجة داخل التطبيق.
- يُنصح باستخدام جودة **متوسطة (Medium)** أو **منخفضة (Low)** على الهواتف المتوسطة والاقتصادية.
