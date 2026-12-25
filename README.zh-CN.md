# Fridge of Disappointment

[English](README.md) | 简体中文 | [日本語](README.ja.md) | [Español](README.es.md) | [Português](README.pt.md) | [Français](README.fr.md) | [Deutsch](README.de.md) | [Русский](README.ru.md) | [العربية](README.ar.md) | [한국어](README.ko.md) | [हिन्दी](README.hi.md)

> 🎄 **圣诞快乐，新年快乐！**
>
> 愿你的冰箱满满当当，家里温暖如初，假期没有一点失望。感谢大家一路以来对这个小项目的支持。祝你和你爱的人平安健康、常有欢笑，迎来美好的 2027 年！

Fridge of Disappointment 是一款基于食材不相容度的跨平台菜谱推荐软件。系统根据用户提供的现有食材清单，计算各菜谱的食材缺失比例，并优先推荐与当前库存匹配度最低的菜谱。

软件内置 3,332 道菜谱和 6,086 种标准化食材。数据库覆盖 130 个已明确来源的国家或地区，另有 2,054 道菜谱未注明来源地区。排序、检索和数据存储均在本地完成。软件提供 **120 种界面语言及显示方式**。

## 支持平台

- **Windows x64**：Electron 桌面应用。
- **Android 6.0 及以上**：原生 Android 应用，提供签名 APK。
- **iOS 17 及以上**：SwiftUI 原生应用，iOS 26 及以上支持原生 Liquid Glass。参见 [iOS 构建说明](ios/README.md)。

三端共用菜谱库、推荐规则及界面词表。

## 中国大陆网络支持

> 全球失望值等服务器联网功能暂不支持中国大陆地区的稳定访问。我们会尽快完善中国大陆网络适配。菜谱浏览、食材管理和本地推荐等离线功能不受影响。

## 下载

源码版本：v1.4.1。发行包及校验值请见 GitHub Releases。

[最新正式版本](https://github.com/nocoe-ohayo/fridge-of-disappointment/releases/latest)

| 平台 | 安装方式 |
| --- | --- |
| Windows x64 | 免安装 ZIP，解压后运行 `Fridge of Disappointment.exe` |
| Android 6.0 及以上 | 已签名 APK |
| iOS 17 及以上 | 原生 Xcode 工程及模拟器 ZIP；本次暂不提供真机安装包或 App Store / TestFlight 分发。 |
| 文件校验 | `release.json`，包含 SHA-256 校验值 |

Windows 程序尚未进行 Authenticode 代码签名。Android 发行版本采用固定签名证书及递增版本号，支持覆盖升级。Windows 和 Android 目前通过 GitHub Releases 手动下载更新；iOS 真机安装需要具备授权的 Apple 开发团队签名。

## v1.4.0 更新

全新冰箱交互、实时冷气、透明控件、多冰箱管理、收藏与历史、购物清单、每日及高级挑战、菜谱地图和成就。可选全球失望值服务地址：`https://fridge-global-relay.nocoe.chatgpt.site`。完整说明见 [版本更新](docs/release-notes-1.4.0.md)。

## 推荐模型

设 P 为现有食材 ID 集合，R 为单道菜谱所需食材 ID 集合。

```text
匹配度(P, R)   = |P ∩ R| / |R|
不相容度(P, R) = 1 - 匹配度(P, R)
```

默认推荐模式以最大化不相容度为目标。分值相同时，按照缺失食材数量降序排列，再按菜谱 ID 升序排列；常规推荐模式以最大化匹配度为目标。排序采用整数交叉相乘比较分数，仅在界面展示时进行舍入。

模型以食材 ID 为匹配单位，不评估食材用量、替代关系、营养成分或过敏原。

## 技术实现

- 支持食材检索、别名匹配、库存持久化及菜谱筛选。
- Windows 桌面端基于 Electron，Android 端基于 Java 原生 WebView，iOS 端基于 SwiftUI（非 WebView）。
- 三端共用推荐规则和菜谱数据；SwiftUI 版使用等价的 Swift 排序实现。
- 响应式半透明界面，支持可拖动的玻璃选中滑块、亮色及暗色主题与无障碍降级效果。
- 库存及界面偏好保存在设备本地，无需账号；全球失望值为可选联网功能。

## 多语言支持

支持现代语言、历史语言、地区方言、人造语言、语音标注及实验性文本编码。可在设置页面切换语言，首次启动默认为英文。语言列表支持搜索，出厂顺序固定，英文固定在首位，简体中文和繁体中文固定在末尾。界面已进行本地化；本次发行包暂不包含未人工验收的菜谱译文，暂缺译文明确提示；部分实验性语言使用近似表达或不完整词表。详见[本地化说明](docs/GLASS-I18N.md)。

## 食谱详情

- 提供 21,239 条来源可追溯的制作步骤及食材用量；未注明的时间、份数和用量保留未知状态，机器翻译内容单独标记。
- 支持从菜名直接在 YouTube、TikTok、抖音、哔哩哔哩和 Google 视频搜索教学内容。外部链接需要联网，不在应用中加载第三方网页。
- 根据美国官方食品安全指南展示食材可能涉及的过敏原、烹饪温度及处理和保存提示。名称筛查并不全面，也不能判定食物是否适合过敏人群。

## AI 翻译说明

> 后续版本将采用 AI 菜谱翻译，未经过人工校对的译文会明确标注，可能存在错误。食材用量、计量单位、温度、烹饪时间及过敏原信息须与原文核对；存在疑问或安全风险的内容暂不提供。v1.4.1 仍沿用此前的仅发行已审核译文策略。欢迎大家贡献人工校对与纠错。

## 欢迎贡献翻译

欢迎大家多多贡献翻译！尤其欢迎母语者帮忙校对界面文案、菜名、食材、用量和制作方法。可以提交 [Issue](https://github.com/nocoe-ohayo/fridge-of-disappointment/issues/new/choose) 或 Pull Request，附上语言、原文及建议译文；请确保用量、温度、烹饪时间和过敏原信息与原文一致。纠错和认领审核批次请见[翻译贡献指南](CONTRIBUTING.md#翻译校对)。

## 开发

需要 Node.js 20 或以上版本；本地开发预览需要 Python 3。

```sh
npm run prepare-data
npm test
npm run benchmark
npm start
```

发行构建及签名流程见 [docs/RELEASING.md](docs/RELEASING.md)。已完成的验证及仍需开展的实机测试见 [QA 报告](docs/QA.md)。性能基准采用合成食材库存。

## 许可证

源代码采用 MIT 许可证；菜谱数据来自 UniTools World Recipes、英文 Wikibooks Cookbook 与 Polish Wikibooks 来源的 Open recipe corpus 子集，采用 CC BY-SA 4.0 许可证。来源声明及数据复现说明见 [DATA-LICENSE.md](DATA-LICENSE.md)。
