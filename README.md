# 晴野物语 · Sunny Farm

原创、无广告、离线运行的 2D 休闲农场经营游戏。用自己的节奏经营农场和花园，收获、加工、送货，在小镇中逐步建设设施。

**当前版本：V1.3**

## 下载

请前往 [Releases](https://github.com/BigRiver-Teacher/Sunny-Farm/releases) 获取：

| 平台 | 文件 | 使用方式 |
| --- | --- | --- |
| Windows | SunnyFarm-v1.3-Windows.zip | 解压后双击 EXE。退出旧版托盘服务再升级。 |
| Android | SunnyFarm-v1.3-Android.apk | 下载后安装，已有正式版可覆盖更新。 |
| iPad / 网页 | SunnyFarm-v1.3-Web.zip | 解压，通过本地 HTTP 服务或支持本地网页的应用打开 dist/index.html；不是 IPA 安装包。 |

更新前请在游戏的「存档」中导出 JSON 备份，不要先卸载旧版 Android 应用。Windows 原有存档路径不变。所有游戏内容均在本地运行；不需要注册账号或联网。

## 游戏特色

- 18 个闯关关卡，以及独立的无尽经营模式。
- 农场、花园、加工工坊、订单与运输，逐步建设晴野小镇。
- 昼夜和天气、动物健康、成就、研究、图鉴与存档管理。
- V1.3 新增仓库丢弃、高价值优先拾取以及可重新拾取的暂存堆叠物。
- 原创图形资源与 Web Audio 程序化音效和背景音乐，独立音量控制。

## 从源码运行

项目核心是免构建的原生 JavaScript、HTML 和 CSS。克隆仓库后，在根目录运行：

```shell
python -m http.server 8796 --bind 127.0.0.1 --directory dist
```

浏览器打开 http://127.0.0.1:8796/ 。使用支持 JavaScript 与 Web Audio 的现代浏览器；建议横屏体验。

- `dist/`：完整游戏核心源码及本地资源（与 V1.3 安卓网页载荷逐文件校验一致）。
- `windows/SunnyFarm.cs`：Windows 单机启动器源码（内嵌游戏网页并启动本地 HTTP 服务）。
- 根目录 `*.test.js`：游戏逻辑回归测试。
- Android APK 是已签名正式版；仓库公开的是跨平台游戏核心与 Windows 启动器源码，暂未包含 Android 原生打包工程，私有签名密钥不会公开。

## 开发测试

需要 Node.js，运行：

```shell
node --test *.test.js
```

## 开源许可

项目原创代码及原创资源按 MIT 许可证开放。请保留版权与许可证声明。签名密钥、玩家存档、私人配置及测试截图不在仓库中。
