# Mobile iOS Setup Runbook

This runbook is for the Expo/React Native iOS app in `mobile/`.

## 1) First-Time Setup

1. Install dependencies:
   - `cd /Volumes/Mini/XCode/HarcamaTakip/mobile`
   - `npm install`
2. Generate native iOS files (if needed):
   - `npx expo prebuild --platform ios`
3. Install pods:
   - `cd ios`
   - `pod install`
4. Open the workspace (not `.xcodeproj`):
   - `open /Volumes/Mini/XCode/HarcamaTakip/mobile/ios/HarcamaTakip.xcworkspace`

## 2) Required Signing Configuration

In Xcode target `HarcamaTakip` -> `Signing & Capabilities`:

1. Team: your Apple team.
2. Automatically manage signing: enabled.
3. Bundle Identifier: unique and owned by your team (current project value: `com.fatihustun.harcamatakip`).

## 3) Build-Script Sandbox Fix

If you see:
- `Sandbox: ... deny(1) file-write-create .../HarcamaTakip.app/ip.txt`

Then for target `HarcamaTakip` set:
- `Build Settings` -> `User Script Sandboxing` = `No`

This is required because React Native's bundle script writes `ip.txt` for device debug builds.

## 4) Common Error Fixes

1. `No profiles found` / `Failed Registering Bundle Identifier`
   - Use a globally unique bundle id.
   - Keep the same id in `mobile/app.json` (`expo.ios.bundleIdentifier`) and Xcode target.
   - Re-run `pod install` and rebuild.

2. `CDN: trunk URL couldn't be downloaded ... Couldn’t resolve host name`
   - Network/DNS issue, not project logic.
   - Retry on stable network, then run `pod install` again.

3. Expo dependency compatibility warnings
   - Run `npx expo install --fix` when internet is available.
   - If offline, keep existing lockfile and re-run when online.

## 5) Quick Validation Commands

1. Workspace health:
   - `xcodebuild -workspace /Volumes/Mini/XCode/HarcamaTakip/mobile/ios/HarcamaTakip.xcworkspace -list`
2. Device build without signing gate:
   - `xcodebuild -workspace /Volumes/Mini/XCode/HarcamaTakip/mobile/ios/HarcamaTakip.xcworkspace -scheme HarcamaTakip -configuration Debug -sdk iphoneos CODE_SIGNING_ALLOWED=NO build`
3. Device build with signing:
   - `xcodebuild -workspace /Volumes/Mini/XCode/HarcamaTakip/mobile/ios/HarcamaTakip.xcworkspace -scheme HarcamaTakip -configuration Debug -destination "id=<YOUR_DEVICE_ID>" -allowProvisioningUpdates build`

