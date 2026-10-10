# P00-S01-T003 — Local build and native-resource inventory

| Field | Record |
|---|---|
| Owner / date | Codex; 2026-10-08, Asia/Calcutta |
| References | D03; D24 §§4/21–26; D28 §14.3; D31 §2.1; Q-004/009; G31-06 |
| Revision / scope | `main` at `b88a1c8` plus uncommitted records; local read-only inspection |
| Result | PASS for inventory; signed build/physical installation/update NOT RUN |

## Measured local facts

Commands: `Get-Command` for tool presence; `node --version`; `pnpm.cmd --version`; `java -version`; JAVA_HOME `javac -version`; `Get-CimInstance Win32_OperatingSystem/Win32_Processor`; `Get-PSDrive D`; Android SDK directory/version inspection. No environment dump, private phone enumeration, tooling install, or device action occurred.

| Resource | Actual observation |
|---|---|
| OS | Windows 11 Home Single Language, 64-bit, 10.0.26300 |
| CPU | Intel Core i5-10210U; four cores/eight logical processors |
| Visible RAM | 8,212,980 KiB; available build headroom not benchmarked |
| D: free storage | Approximately 56.2 GiB at inspection; mutable snapshot |
| Node / pnpm | 24.13.1 / 8.7.5; repository version freeze remains P01 |
| Java / JAVA_HOME compiler | 1.8.0_411; compatible native compiler not verified |
| Android SDK | Present under the normal local SDK directory, outside PATH |
| Platforms / build tools | android-32/33/34; build-tools 30.0.3/33.0.1/34.0.0 |
| adb | 1.0.41, platform-tools 35.0.0-11411520 |
| Android Studio bundled JDK | Not found at the inspected conventional installation path |
| ANDROID_HOME | Not configured |
| Owner phone/model/OS/region/install permission | Details unavailable |
| Signing identity, custody and update route | Not established |
| Mac/Xcode/iOS signing/device route | Not established; iOS remains conditional |

## Compatibility evidence

The current [Expo SDK reference](https://docs.expo.dev/versions/latest/) maps SDK 57 to React Native 0.86/React 19.2.3 and compile/target API 36. Checked 2026-10-08. The installed SDK inventory lacks that platform. [Android Java guidance](https://developer.android.com/build/jdks) requires choosing Java according to the Gradle/plugin toolchain; the visible Java 8 is not proof of compatibility.

BLK-004 carries the concrete positive-build/device gap. No emulator/debug/Expo Go result is recorded as physical acceptance. The actual phone and supported toolchain must be established before S03-T006; artifacts/signing material stay outside tracked source. Framework minima and the project's Android 12+ floor remain distinct. Next task: delivery and independent storage inventory.
