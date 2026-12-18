# My Arabic Dictionary

Offline-first Arabic vocabulary trainer for Android, built with React Native + TypeScript.

## Features
- Four bottom tabs: Dictionary, Review, Trainer, Settings.
- Local SQLite storage (Nitro SQLite).
- Add, search, import (JSON/CSV/TXT), and export JSON.
- SM-2 spaced repetition.
- Optional on-device GGUF inference through llama.cpp / `llama.rn`.
- Model files are stored outside the APK and can be downloaded or imported.

## Requirements
- Node.js 20
- JDK 17
- Android SDK 35 and Android NDK 27.1.12297006
- Android device with arm64-v8a recommended for local inference

## Build
```bash
npm ci
npm run android
```

Release APK:
```bash
cd android
./gradlew assembleRelease
```

The GitHub Actions workflow builds and uploads the release APK as an artifact. If signing secrets are not configured, it uses a temporary CI-only keystore; that APK is installable but not suitable for publishing/updating a store release.

## GGUF models
No GGUF file belongs in this repository or APK. Open **Settings → Local AI** to download one of the presets or import a GGUF file from device storage. After the model is present locally, inference works offline. Initial download requires internet and enough free storage.

Default presets:
- Qwen2.5 1.5B Instruct Q4_K_M (approx. 1.1 GB)
- Qwen2.5 3B Instruct Q4_K_M (approx. 2.0 GB)

Check the model card and license before distributing a model file.
