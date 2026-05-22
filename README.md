# catch-the-cta
Transit tracking application to help commuting with the Chicago Transit Authority (CTA)

## How It Works

The app is a plain HTML/JS file wrapped in a native Android WebView via Capacitor. Plain `fetch()` calls from a browser WebView are blocked by the CTA API's CORS policy, so Capacitor's built-in `CapacitorHttp` plugin is enabled in the config — this intercepts all `fetch()` calls and routes them through Android's native HTTP layer, bypassing CORS entirely. No backend or proxy server is required.

Users enter their own CTA API key on first launch, which is saved to `localStorage` and persists between app opens.

---

## Prerequisites

Install these once on your development machine:

- [Node.js](https://nodejs.org) (LTS version)
- [Android Studio](https://developer.android.com/studio) (includes Android SDK)
- JDK 17 (Android Studio can install this for you)

---

## First-Time Setup

### 1. Get a CTA API Key

Apply for a free key at:
`https://www.transitchicago.com/developers/traintrackerapply/`

Each person who uses the app needs their own key. The app prompts for it on first launch.

### 2. Install dependencies

```powershell
npm install
```

### 3. Add the Android platform

```powershell
npx cap add android
```

### 4. Configure Android network security

Capacitor's native HTTP needs permission to make external requests. Add the following file:

**`android/app/src/main/res/xml/network_security_config.xml`** (create the `xml` folder if it doesn't exist):
```xml
<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <domain-config cleartextTrafficPermitted="true">
        <domain includeSubdomains="true">lapi.transitchicago.com</domain>
    </domain-config>
</network-security-config>
```

Then reference it in **`android/app/src/main/AndroidManifest.xml`** by adding two attributes to the `<application>` tag:
```xml
<application
    android:networkSecurityConfig="@xml/network_security_config"
    android:usesCleartextTraffic="true"
    ...>
```

Also confirm this permission exists in the manifest (it usually does by default):
```xml
<uses-permission android:name="android.permission.INTERNET" />
```

### 5. Sync and open in Android Studio

```powershell
npx cap sync
npx cap open android
```

### 6. Build the APK

In Android Studio:
- Wait for Gradle to finish syncing (watch the progress bar at the bottom)
- Go to **Build → Build Bundle(s) / APK(s) → Build APK(s)**
- Click the **locate** link in the notification that appears when the build finishes

### 7. Distribute to friends

Share the APK file via Google Drive, WhatsApp, email, etc. Recipients need to:
1. Go to **Settings → Apps → Special App Access → Install Unknown Apps**
2. Allow installs from whichever app they use to open the APK (e.g. Files, Chrome)
3. Tap the APK to install

---

## Making Changes

After editing files within `www/` you run:

```powershell
npx cap sync
```

Then rebuild the APK in Android Studio and reshare.

---

## Wireless Debugging

To run and debug directly on your phone without building an APK every time:

1. On your phone: **Settings → About Phone** → tap **Build Number** 7 times to unlock Developer Options
2. Go to **Settings → Developer Options → Wireless Debugging** and enable it
3. In Android Studio: **Run → Pair Devices Using WiFi → Pair using pairing code**
4. On your phone, tap **Pair device with pairing code** and enter the code shown
5. Once paired, select your phone from the device dropdown and hit the green **Run** button

To view errors, open **Logcat** (bottom toolbar) and filter by `Chromium` to see WebView console output.

---

## Restoring on a New Machine

```powershell
npm install
npx cap add android
# Re-apply the network_security_config.xml and AndroidManifest.xml changes (see above)
npx cap sync
npx cap open android
```