<p align="center">
  <img src="./docs/images/icon.png" width="128" height="128" alt="Omni Hub Icon" style="border-radius: 26px; box-shadow: 0 8px 24px rgba(0,0,0,0.3);" />
</p>

<h1 align="center">Omni Hub for Raycast</h1>

<p align="center">
  <strong>现代化文娱生活多合一聚合搜索扩展</strong><br>
  为各个功能量身定制专属原生图标与双栏详情看板，涵盖游戏时长、影音图书、词典翻译与生活检索
</p>

<p align="center">
  <a href="./README.md">简体中文</a> | <a href="./README_EN.md">English</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Raycast-Extension-FF6363?style=flat-square&logo=raycast&logoColor=white" alt="Raycast">
  <img src="https://img.shields.io/badge/TypeScript-5.4-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19">
  <img src="https://img.shields.io/badge/Platform-macOS-lightgrey?style=flat-square&logo=apple&logoColor=black" alt="Platform">
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="License">
</p>

---

## 🌟 各功能专属图标与特性矩阵

Omni Hub 遵循原生化与高辨识度设计，**每一个命令均配置了专属质感图标**，在 Raycast 启动器中一目了然：

| 专属图标 | 命令名称 | 命令 ID | 视图模式 | 核心亮点与能力 |
| :---: | :--- | :--- | :--- | :--- |
| <img src="./assets/hltb.png" width="36" height="36" style="border-radius: 8px;" /> | **HowLongToBeat** | `howlongtobeat` | 原生双栏看板 | 检索游戏主线通关、主线+支线、完美全成就四大维度耗时；实时展示玩家评分、在玩/通关/吃灰生态，支持 `⌥ + ↵` 一键直达 Steam 商店。 |
| <img src="./assets/douban.png" width="36" height="36" style="border-radius: 8px;" /> | **豆瓣搜索** | `douban` | 原生双栏视图 | 深度覆盖电影、电视剧、图书与音乐，展示评分、海报、演职员与剧情简介；按 `⌘ + D` 自由折叠/展开高清单栏与详细看板。 |
| <img src="./assets/youdao.png" width="36" height="36" style="border-radius: 8px;" /> | **有道词典** | `youdao` | 原生列表视图 | 英汉双向即时查词与发音释义，支持自动识别中英文、展示英美音标、高频释义与真实双语例句，回车一键复制译文。 |
| <img src="./assets/xiaohongshu.png" width="36" height="36" style="border-radius: 8px;" /> | **小红书搜索** | `xiaohongshu` | 快捷直达参数 | 输入关键词后秒级唤起网页，搜索美食打卡、旅行攻略、潮流穿搭与生活灵感笔记。 |
| <img src="./assets/alipan.png" width="36" height="36" style="border-radius: 8px;" /> | **阿里盘搜** | `alipan` | 快捷直达参数 | 聚合检索阿里网盘影视原盘、高质量音乐与考研/学习课件资源。 |

---

## 📸 核心功能全景配图演示 (Visual Showcase)

### 1. 🎮 HowLongToBeat 游戏通关时长看板

无需跳转网页，在 Raycast 原生双栏中直接查阅全球玩家众包的游戏时长分布、核心通关指标与好评生态：

<p align="center">
  <img src="./docs/images/hltb_preview.jpg" alt="HowLongToBeat Preview" width="850" style="border-radius: 12px; box-shadow: 0 12px 32px rgba(0,0,0,0.35);" />
</p>

- 🎯 **主线剧情 (Main Story)**：快速通关主线所需平均时间及真实玩家提交样本数；
- ⚔️ **主线 + 支线 (Main + Extras)**：完成主线并体验大部分支线任务的平均用时；
- 🏆 **完美全成就 (Completionist)**：全成就/全收集达成耗时；
- 📊 **社区游玩生态**：好评率百分比、通关玩家数、正在游玩数与吃灰/弃坑统计；
- 🕹️ **Steam 直达联动**：支持 `⌥ + Enter` 一键直达 Steam 商店。

---

### 2. 🎬 豆瓣搜索：电影 / 电视剧 / 图书 / 音乐

毫秒级响应豆瓣 Rexxar 官方数据，高清海报、演职人员阵容、评分与剧情简介尽收眼底：

<p align="center">
  <img src="./docs/images/douban_preview.jpg" alt="Douban Search Preview" width="850" style="border-radius: 12px; box-shadow: 0 12px 32px rgba(0,0,0,0.35);" />
</p>

- 🎞️ **全门类覆盖**：输入电影名、剧集、图书或音乐专辑名称，实时返回条目；
- 🌟 **双栏视觉盛宴**：左侧为搜索结果卡片，右侧为高清海报、豆瓣评分、导演/主演与详细剧情；
- ⌨️ **灵活切换视图**：按 `⌘ + D` 自由在“极简单列列表”与“图文双栏看板”之间切换。

---

### 3. 📖 有道词典：中英双向即时互译

针对查词与翻译深度定制的原生交互，单词英美音标、详细词性释义与地道双语例句即时呈现：

<p align="center">
  <img src="./docs/images/youdao_preview.jpg" alt="Youdao Dictionary Preview" width="850" style="border-radius: 12px; box-shadow: 0 12px 32px rgba(0,0,0,0.35);" />
</p>

- 🗣️ **音标与词性**：精准展示英式与美式音标，按词性归类常见释义；
- 📝 **地道双语例句**：搭配真实语境例句与中文对照翻译；
- ⚡ **闪电复制**：按回车（Enter）直接将翻译释义复制到剪贴板。

---

### 4. 📕 小红书 & 💾 阿里盘搜：生活灵感与网盘直达

通过 Raycast 的 Direct Argument 参数直接接收检索词，免去多次点击，直达高质量目标内容：

<p align="center">
  <img src="./docs/images/quick_search_preview.jpg" alt="Quick Search Preview" width="850" style="border-radius: 12px; box-shadow: 0 12px 32px rgba(0,0,0,0.35);" />
</p>

- 💄 **小红书搜索**：键入关键词秒级唤起小红书，直达穿搭、美食、旅行攻略与生活笔记；
- ☁️ **阿里盘搜**：键入剧集、电影名称或课件，快速聚合搜索阿里网盘高码率资源。

---

## 🏗️ 架构与交互流 (Architecture & Data Flow)

```mermaid
graph TD
    User([👤 用户呼出 Raycast]) --> Input[输入关键词]
    
    subgraph Omni_Hub_Engine [Omni Hub 核心命令引擎]
        Input -->|游戏名称| HLTB[HowLongToBeat 命令 - 专属图标]
        Input -->|影视/书籍| Douban[豆瓣搜索 命令 - 专属图标]
        Input -->|词汇/短语| Youdao[有道词典 命令 - 专属图标]
        Input -->|生活灵感| XHS[小红书直达 - 专属图标]
        Input -->|网盘资源| Alipan[阿里盘搜直达 - 专属图标]
    end

    subgraph Data_Layer [服务与数据层]
        HLTB -->|WAF/Token 签名 & 逆向解析| HLTB_API[(HLTB API / Games Data)]
        Douban -->|Rexxar API 聚合| Douban_API[(Douban Public API)]
        Youdao -->|即时翻译词条| Youdao_API[(Youdao Dictionary)]
    end

    subgraph Rich_UI [原生 Raycast UI]
        HLTB_API --> HLTB_View[原生双栏看板 + 时长表格 + Steam 直达]
        Douban_API --> Douban_View[海报卡片 + 演职员表 + 剧情简介]
        Youdao_API --> Youdao_View[音标释义列表 + 双语例句 + 快捷复制]
    end
```

---

## ⌨️ 常用快捷键一览

| 快捷键 | 对应动作 | 使用场景与说明 |
| :--- | :--- | :--- |
| `↵` (Enter) | 主要操作 | 打开 HLTB / 豆瓣详情页；在有道词典中复制释义 |
| `⌘ + D` | 切换分栏视图 | 在“紧凑单列列表”与“全功能详细双栏面板”间自由切换 |
| `⌥ + ↵` (Option+Enter) | 平台生态直达 | 在 Steam 中直接查看/搜索对应游戏 |
| `⌘ + C` | 复制格式化摘要 | 一键复制结构化通关耗时或词典发音释义到剪贴板 |
| `⌘ + ⇧ + C` | 复制来源链接 | 快速复制官网页面 URL 便于在群聊中分享 |

---

## 🚀 本地开发与安装

### 前置要求
- macOS 12.0+
- [Raycast](https://www.raycast.com/) 已安装并启用开发者模式
- Node.js 18.0+

### 开发步骤

```bash
# 1. 克隆代码仓库
git clone https://github.com/xqingting/raycast-omni-hub.git
cd raycast-omni-hub

# 2. 安装项目依赖
npm install

# 3. 启动 Raycast 开发守护进程（热重载）
npm run dev

# 4. 构建生产发布包
npm run build
```

---

## 🤝 参与贡献

欢迎提交 Issue 和 Pull Request！详细贡献规范请参考 [CONTRIBUTING.md](./CONTRIBUTING.md)。

---

## 📄 开源许可证

本项目遵循 [MIT License](./LICENSE) 许可证。
