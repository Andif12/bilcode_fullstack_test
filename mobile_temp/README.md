# ProjectPulse — Ionic React Mobile Workspace Client

This is the mobile application workspace for ProjectPulse, designed specifically for project members (developer and designer roles). It is built using **Ionic 8, Capacitor 6, React, and TypeScript**, supporting cross-platform web and native Android execution.

---

## 1. Requirements

*   Node.js 18.0 or higher
*   **Ionic CLI**: Install globally using:
    ```bash
    npm install -g @ionic/cli
    ```
*   **Android Studio**: Required to compile and run on native Android platforms.
*   **Java Development Kit (JDK)**: JDK 17+ recommended.
*   **Android SDK**: Android API level 33 or 34 recommended.

---

## 2. Folder Structure

```
mobile_temp/
├── android/           # Android Studio native platform build
├── src/
│   ├── components/    # Reusable widgets (e.g. StatusBadge, LogTimeModal)
│   ├── contexts/      # AuthContext manager (handles session, logout triggers)
│   ├── hooks/         # useAuth context hook wrapper
│   ├── pages/         # Dashboard.tsx, TaskDetail.tsx, TaskHistory.tsx, Login.tsx
│   ├── services/      # Axios api.ts connector with loopback configuration
│   ├── types/         # TypeScript model declarations (User, Task, TimeLog)
│   └── utils/         # statusTransition.ts workflow validations
├── capacitor.config.ts # Capacitor configuration file
└── package.json
```

---

## 3. Installation & Run

1.  Navigate into mobile folder:
    ```bash
    cd mobile_temp
    ```
2.  Install packages:
    ```bash
    npm install
    ```
3.  Launch local web preview:
    ```bash
    npm run dev
    ```

---

## 4. Building and Running on Android Emulator

1.  Compile Vite web assets:
    ```bash
    npm run build
    ```
2.  Synchronize compiled assets with the Android native project:
    ```bash
    npx cap sync android
    ```
3.  Open the Android project in Android Studio:
    ```bash
    npx cap open android
    ```
4.  Inside Android Studio, select your virtual device (e.g., Pixel 5 API 33) and run the application.

---

## 5. Android WebView Network Configuration

To enable insecure connections to local backend endpoints inside the emulator WebView:
1.  **Cleartext Traffic**: Enabled in [AndroidManifest.xml](file:///d:/bilcode_fullstack_test/mobile_temp/android/app/src/main/AndroidManifest.xml) by adding `usesCleartextTraffic="true"` to `<application>`.
2.  **Mixed Content Mode**: Enabled in [MainActivity.java](file:///d:/bilcode_fullstack_test/mobile_temp/android/app/src/main/java/io/ionic/starter/MainActivity.java) by overriding `onStart()` and setting `setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW)` on the WebView.
3.  **Local API Endpoint Routing**: Mapped to `10.0.2.2:8000/api` natively on Android platforms, which resolves emulator connectivity issues.

---

## 6. Troubleshooting

*   **Mixed Content Error**: If Android WebView blocks the Laravel API calls, confirm that `setMixedContentMode` is enabled inside the native `MainActivity.java`.
*   **Emulator Connection Failures**: Make sure your local Laravel serve command is active. Emulators cannot use `localhost` to connect to host ports; check that the Axios connector correctly falls back to `10.0.2.2`.
