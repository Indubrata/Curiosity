# Curiosity Android test release

This project uses Capacitor to bundle the React frontend. The app still needs the hosted API and an internet connection; it does not bundle the Python backend. The provisional application ID is `com.github.indubrata.curiosity`. Confirm the ID is available before registering it with Android Developer Console; changing it after distribution creates a different app.

## Before sharing

- Install a supported Node.js version, Android SDK platform 37, build-tools 37.0.0, and a compatible JDK. Accept the Android SDK license yourself when prompted. Set `ANDROID_HOME` to the SDK directory and `JAVA_HOME` to the JDK.
- The Android build uses `https://rag-slcm-3az8.onrender.com` by default, as referenced by the existing website proxy. To use another backend, set `VITE_ANDROID_API_URL` to its HTTPS origin when running the release script. Check the chosen endpoint is reachable and trusted before building.
- Deploy the backend changes in this repository and configure `COOKIE_SECURE=true`, `ALLOWED_ORIGINS` including `https://localhost` alongside `https://slcm.freedev.app`, and `ANDROID_ALLOWED_ORIGIN=https://localhost`. The website retains strict cookies; the Android origin receives a secure cross-site session cookie. Recheck these settings if the Capacitor origin changes. Do not deploy until you have reviewed the security and operational implications.
- Ensure the backend uses persistent storage and backups. The existing Render configuration does not specify a persistent disk. Deploying this code does not fix ephemeral data storage or provider costs.
- Account creation and login have been tested on one Android phone. Test restarting the app, file uploads, viewing PDF and Office-derived sources, course plans, links, connectivity failures, and logout on additional devices.

## Sign and build

The local signing key is `.android-signing/curiosity-release.p12` and its password is in `.android-signing/keystore-password.txt` at the repository root. Both are private and Git-ignored. Back up both together in secure storage; losing them can prevent users from updating the app. Never commit or publish them. The key alias is `curiosity`.

From `frontend`, install dependencies with `npm ci`, then run `./android-release.sh`. Set `CURIOSITY_KEYSTORE` and `CURIOSITY_KEYSTORE_PASSWORD_FILE` if your secure copies live elsewhere. The script builds the frontend, syncs Capacitor, builds a release APK, signs it, verifies the signature, and prints its SHA-256 checksum. The APK is generated in `android/app/build/outputs/apk/release/curiosity-release.apk`.

The SDK and Gradle cache prepared on this machine are under the ignored `.android-sdk/` directory at the repository root. They can be used again by setting `ANDROID_HOME` to that directory and `GRADLE_USER_HOME` to its `gradle-home` subdirectory. Set `JAVA_HOME` to a compatible JDK, such as the installed Java 21 JDK.

## Limited distribution and GitHub

The package `com.github.indubrata.curiosity` and its release signing certificate are registered in Android Developer Console for limited distribution. Follow Google's current instructions to authorize each trusted recipient's device. The free account supports up to 50 authorized devices at a time. The signed APK and checksum can be published as GitHub Release assets, with a note that recipients may need device authorization. Do not upload the keystore or password. Publishing a release and deploying the backend are separate actions.
