# fridge-of-disappointment

[English](README.md) | 简体中文

正常的菜谱软件：告诉它你冰箱里有什么，它告诉你能做什么菜。

这个是反过来的。

我点了一下示例食材，它给我推荐 Katong laksa，需要 17 种食材，
我缺 17 种。匹配度 0%。算法正常运行。

501 道菜，127 个国家。用的是真实食材列表，不是 AI 编的。
当然，如果你真的饿了，也可以切到正常推荐模式。

## 下载

[正式版 v1.0.0](https://github.com/nocoe-ohayo/fridge-of-disappointment/releases/tag/v1.0.0)

- Windows x64：解压 zip，运行 `Fridge of Disappointment.exe`。
- Android 6.0+：安装 apk。
- `release.json`：两个安装包的 SHA-256 校验值。

不用注册，不用服务器，断网也能用。冰箱列表和主题都存在本地。
Windows 是免安装版，没做代码签名，SmartScreen 可能会提醒。

后续 Android 版本使用同一签名密钥，直接覆盖安装。
Windows 换掉程序文件夹就行。目前手动更新。

## 排序

```
匹配度 = 已有的食材数 / 菜谱需要的食材数
失望度 = 1 - 匹配度
```

先排匹配度最低的。同分就排缺少食材更多的，再按菜谱 ID 排。
比较的时候用整数分数，不会因为百分比四舍五入把顺序排错。
正常模式反着排。

匹配的是食材 ID，不管数量和替代品，也别拿它判断过敏。

755 个食材 ID。可以搜索、用别名添加、按国家/餐别/用时筛选，
每道菜缺什么都会列出来。数据来自 UniTools World Recipes 2.0.0。

## 从源码运行

Node 20+，本地预览需要 Python 3。不需要额外 npm 依赖。

```sh
npm test
npm run benchmark
npm start
```

预览是开发用的，下载版是 Windows Electron 程序和 Android Java WebView 应用。

8 项核心测试通过。Android 正式 APK 在 GitHub Actions 构建，
v1/v2/v3 签名通过验证。Windows 的压缩包和校验值也检查过。
暂时还没有做实机测试，具体看 [QA](docs/QA.md) 和[发布文档](docs/RELEASING.md)。

## 许可证

代码 MIT，菜谱数据 CC BY-SA 4.0，详见 [DATA-LICENSE.md](DATA-LICENSE.md)。
