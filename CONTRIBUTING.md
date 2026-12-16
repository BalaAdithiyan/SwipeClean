# Contributing

Use Node.js 22+, npm, JDK 21 and Android SDK 35. Run these commands from the repository root.

```sh
npm ci
npm test
npm run build
npx vite preview --host 127.0.0.1 --port 4187
```

In a second terminal run `node tests/mobile.mjs` with Edge installed. It captures screenshots with synthetic data. On Linux use `npx playwright install --with-deps webkit` followed by `WEBKIT=1 node tests/mobile.mjs` to exercise the Safari engine. For local web development use `npx vite`. Use a production build for offline testing.

For Android run `npx cap sync android` after the web build. Open the android folder in Android Studio or run `./gradlew :app:assembleDebug` in that folder (gradlew.bat on Windows). The mobile workflow uses only disposable Android emulators with synthetic data. Never use personal files to test deletion.

Before submitting a pull request include tests and describe permissions, storage effects and failure behavior. Verify the lock, undo, duplicate retention, denied access, changed files and canceled removal. Test on a real iPhone and Android before claiming hardware coverage.

## Maintainers

Pages uses GitHub Actions. Pushes to main build the web bundle and Android project before publishing Pages. The mobile workflow checks WebKit and an emulator separately. Review those results before tagging. Push a new v-prefixed semantic version tag from main to build a release. Version codes use the build workflow run number. Keep that workflow's numbering increasing.

Set repository secrets SIGNING_KEY (base64 PKCS12 keystore with alias release) and SIGNING_PASSWORD (same key and store password). Back up the original key and password securely outside the repository. Never commit them. Signing occurs in the release job after compilation. The job verifies the signature and publishes SwipeClean.apk and SHA256SUMS with generated release notes. Verify the published checksum and signing certificate against the local key before announcing an update.
