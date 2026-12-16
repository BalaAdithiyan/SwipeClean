# SwipeClean

A free, MIT-licensed cleanup assistant. Sort apps and files with a swipe. No account, ads, analytics or subscriptions.

**[Download Android APK](https://github.com/BalaAdithiyan/SwipeClean/releases/latest/download/SwipeClean.apk)** · **[Open on iPhone](https://balaadithiyan.github.io/SwipeClean/)** · [Releases and checksums](https://github.com/BalaAdithiyan/SwipeClean/releases)

<p>
<img src="screenshots/home.png" width="30%" alt="Storage overview with sample figures">
<img src="screenshots/deck.png" width="30%" alt="Reviewing a sample app">
<img src="screenshots/review.png" width="30%" alt="Guided cleanup checklist">
</p>

## Install

**Android** — Download SwipeClean.apk from this project's latest release. Open the file, allow your browser to install apps if prompted, then install. You can revoke the browser permission afterwards. Updates use the same link and signing key. Your device or administrator may restrict outside-store installations. Compare the SHA-256 hash with SHA256SUMS on the release page before installation.

**iPhone** — In Safari open [SwipeClean](https://balaadithiyan.github.io/SwipeClean/), tap Share → Add to Home Screen, enable Open as Web App if shown, then Add. Open the Home Screen app online once to cache it. Enter your figures from Settings → General → iPhone Storage there. Browser and installed app data can be separate.

The Android signing certificate SHA-256 fingerprint is `40:EE:C7:EF:96:68:24:F5:15:91:D9:35:41:F3:89:42:6A:FD:E0:99:C1:3A:17:DE:32:4B:6E:11:A8:5C:ED:26`. This identifies the signing key across versions. The APK file checksum changes per build.

## Review first

1. Choose local files or scan apps on Android. On iPhone, type in apps you want to review. Re-select files after reloading.
2. Choose Quick Clean for up to five suggestions, set a storage goal for the shortest size-based list, or compare files by SHA-256. Potential savings only cover known sizes.
3. Swipe left to queue, right to keep, up for later. You can also use the buttons. Undo works within the current deck. The lock protects an item across sessions until you unlock it.
4. Check Review before confirming. Back up anything important first. Android can permanently delete selected files and requests a system prompt for each app. On iPhone, do each action yourself in Files or Settings, then tick completed items and log them.
5. Journey shows estimates. Actual free space depends on trash, shared storage and background activity.

| Capability | Android APK | iPhone and web |
| --- | --- | --- |
| Storage | Device capacity and available data storage, which may differ from Settings | Manually entered |
| Apps | Visible third-party launcher apps. Optional usage access for sizes and known last use. Rescan after granting it. | Manual entries and removal checklist |
| Files | Selected local documents from supported Android system providers. Write access depends on provider. | Selected files read for comparison. Deletion is manual. |
| Offline | Bundled interface | After successful initial online load, while site storage persists |

**Photo Shield** skips image types and unsupported formats. Supported candidates include common plain text, PDF, ZIP, Office Open XML, APK, MP4/MOV, MP3, M4A, WAV and Ogg files with recognized headers. Some variants are skipped conservatively. Files with identical hashes retain one copy in the selection. Always check the exact file and location. Mislabelled content, embedded images, archives, videos and private photos inside apps cannot be guaranteed safe. Removing apps may erase all their data. Cloud deletions can propagate to other devices.

See [privacy](PRIVACY.md), [building and testing](CONTRIBUTING.md), and the [MIT license](LICENSE). Physical-device verification is pending. Please report device-specific issues without personal file or app names.
