# Preparing Curiosity for F-Droid

Curiosity's Android application ID is `com.github.indubrata.curiosity`. F-Droid
builds apps in its main repository from public source; an APK attached to a
GitHub release alone is not a submission.

## Build from source

The current project uses Node.js 24, OpenJDK 21, and Android SDK platform and
build-tools 37. Install the Android SDK and set `ANDROID_HOME` to its directory.
From a checkout containing the Android project:

```sh
cd frontend
npm ci
npm run build
npx cap sync android
cd android
./gradlew --no-daemon assembleRelease
```

The unsigned APK is generated at
`frontend/android/app/build/outputs/apk/release/app-release-unsigned.apk`.
The release script `frontend/android-release.sh` additionally signs an APK with
the developer's local key; an F-Droid build must not require that private key.

The app connects to a hosted backend. The default endpoint is defined in
`frontend/src/api.js`; `VITE_ANDROID_API_URL` can override it at build time.
The backend uses external embedding and language-model services for some
features. F-Droid reviewers should assess applicable anti-features and whether
the Android app's native functionality satisfies its inclusion policy.

## Submission work remaining

- Publish the Android source, Capacitor configuration, lockfile, MIT license,
  and listing metadata in the public source repository, without credentials,
  generated output, private signing keys, or local user data.
- Tag a source commit that actually builds the release to be submitted.
- Audit source, artwork, and dependencies for compatible licenses, and test
  the build using F-Droid's build tools and clean environment. The local build
  instructions above are not a validated F-Droid build recipe.
- Prepare a build recipe and request inclusion through F-Droid's submission
  queue, or submit a tested fdroiddata merge request. Review is at F-Droid's
  discretion.
- Decide signing with F-Droid. Its standard signing key differs from the key
  used for the existing GitHub APK, so Android cannot update between those
  signatures in place. Developer-signed releases may be possible if F-Droid
  can reproduce and verify the APK. Limited-distribution registration must
  cover the relevant package and signing certificate.

See https://f-droid.org/docs/Submitting_to_F-Droid_Quick_Start_Guide/ and
https://f-droid.org/docs/Inclusion_Policy/.
