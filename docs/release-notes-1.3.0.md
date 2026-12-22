# v1.3.0 — Major Update / 重大更新

- Expanded the offline database from 501 to 3,332 recipes. Added 21,239 attributed cooking steps, ingredient amounts where specified, and source notes.
- Added cooking-video searches on YouTube, TikTok, Douyin, Bilibili and Google. Searches open only after an explicit user action.
- Added food handling, minimum cooking temperature and possible allergen guidance. Compatibility scores do not assess allergens.
- Added a native SwiftUI iOS 17+ application with system Liquid Glass on iOS 26+. The iOS IPA requires personal signing before device installation.
- Preserved the inverse recommendation model, local inventory, 120 display options and existing ingredient identifiers.

---

- 离线菜谱从 501 道扩充至 3,332 道，新增 21,239 条具备来源的制作步骤、已知用量及数据来源说明。
- 新增 YouTube、TikTok、抖音、哔哩哔哩和 Google 的烹饪视频搜索入口。
- 新增食品处理、烹饪温度及可能涉及的过敏原提示。食材匹配度不能用于过敏判断。
- 新增 iOS 17+ 原生 SwiftUI 版，iOS 26+ 使用系统 Liquid Glass；IPA 需自行签名后安装。
- 保留原有逆向推荐、本地库存、120 种显示方式和已有食材 ID。

## Downloads / 下载

- Windows x64: portable ZIP (extract and launch; not Authenticode-signed).
- Android 6.0+: APK signed with the existing release certificate (version code 5).
- iOS 17+: unsigned ARM64 IPA for personal signing and simulator ZIP; no App Store or TestFlight distribution.
- `release.json`: SHA-256 checksums; `android-signature.txt`: certificate fingerprint.

Windows 解压使用，Android APK 延用原发行签名，iOS IPA 需自行签名。未进行 Windows 或 Android 实机验证。
