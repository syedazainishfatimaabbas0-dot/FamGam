# 📱 Android Installation & APK Build Guide — Baba & Daughters (FAMGAM)

You have **three easy ways** to install **Baba & Daughters** on Baba's, Maheen's, and Mahnoor's Android phones!

---

## Option 1: Instant Android Install (No Cables or Android Studio Needed!)

Because FAMGAM is a full **Android Progressive Web App (PWA)** with offline caching, voice audio, and fullscreen app icon:

1. Start the server on your PC (or deploy `server/` + `client/dist` to Render / Railway):
   ```powershell
   npm run build
   npm start
   ```
2. Find your PC's local Wi-Fi IP (`ipconfig`), e.g. `http://192.168.1.10:4000` (or use your deployed HTTPS link for playing from different cities!).
3. Open that URL in **Chrome on Android**.
4. Tap the **⋮ menu → "Install app" / "Add to Home screen"**.
5. A colorful **Baba & Daughters** icon appears on the Android home screen and launches full-screen like a native app!

---

## Option 2: Automatic Cloud APK Build (Zero Local Setup!)

If you want a standalone `.apk` file to send to Maheen & Mahnoor via WhatsApp without installing Android Studio on your PC:

1. Push this folder to a private GitHub repository.
2. Open the **Actions** tab in GitHub → run **Build Baba & Daughters Android APK**.
3. Download **`Baba-and-Daughters-Android-APK`** (`app-debug.apk`).
4. Send `app-debug.apk` to your three Android phones and tap to install!
5. Inside the app, log into **Baba → Parent Dashboard → Safety & Android Server** and enter your deployed server URL (for remote multiplayer across cities).

---

## Option 3: Build the Native Android APK Locally with Android Studio

This project already includes the native **Capacitor Android project** in `client/android/` (`com.famgam.babadaughters`).

Prerequisites:
- **Android Studio** (with Android SDK + Java 17)

Steps:
```powershell
# 1. Build latest web + 3D bundle and sync into Android project
npm run android:sync

# 2. Open in Android Studio to run on USB phone or Build -> Build APK(s)
npm --prefix client run android:open
```

The generated APK will be located at:
`client/android/app/build/outputs/apk/debug/app-debug.apk`

---

## Future iOS Expansion
Because the app is built with **Capacitor + Three.js + React**, expanding to iPhone/iPad later takes only one command on a Mac:
```bash
npm --prefix client install @capacitor/ios
npx --prefix client cap add ios
npx --prefix client cap sync ios
```
