<p align="center">
  <img src="./docs/images/icon.png" width="128" height="128" alt="Omni Hub Icon" style="border-radius: 26px; box-shadow: 0 8px 24px rgba(0,0,0,0.3);" />
</p>

<h1 align="center">Omni Hub for Raycast</h1>

<p align="center">
  <strong>现代化文娱生活多合一聚合搜索扩展</strong><br>
  整合豆瓣电影/图书、HowLongToBeat 游戏通关时长、有道词典即时互译、小红书与网盘快捷检索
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

## 📸 视觉预览 (Visual Showcase)

### 🎮 HowLongToBeat 原生实时看板 (以 Hades 为例)

无需跳转或等待加载，在 Raycast 窗口内直接掌握全球玩家众包的游戏时长分布、核心通关指标与好评生态：

<p align="center">
  <img src="./docs/images/hltb_preview.jpg" alt="HowLongToBeat Preview" width="850" style="border-radius: 12px; box-shadow: 0 12px 32px rgba(0,0,0,0.35);" />
</p>

---

## ✨ 核心功能矩阵 (Feature Matrix)

| 命令名称 | 命令 ID | 视图模式 | 核心亮点与能力 |
| :--- | :--- | :--- | :--- |
| **HowLongToBeat** | `howlongtobeat` | 原生双栏看板 | 检索游戏主线通关、主线+支线、完美全成就四大维度耗时；实时展示玩家评分、在玩/通关/吃灰生态，支持 `⌥ + ↵` 一键直达 Steam 商店。 |
| **豆瓣搜索** | `douban` | 原生双栏视图 | 深度覆盖电影、电视剧、图书与音乐，展示评分、海报、演职员与剧情简介；按 `⌘ + D` 自由折叠/展开高清单栏与详细看板。 |
| **有道词典** | `youdao` | 原生列表视图 | 英汉双向即时查词与发音释义，支持自动识别中英文、展示英美音标、高频释义与真实双语例句，回车一键复制译文。 |
| **小红书搜索** | `xiaohongshu` | 快捷直达参数 | 输入关键词后秒级唤起网页，搜索美食打卡、旅行攻略、潮流穿搭与生活灵感笔记。 |
| **阿里盘搜** | `alipan` | 快捷直达参数 | 聚合检索阿里网盘影视原盘、高质量音乐与考研/学习课件资源。 |

---

## 🏗️ 架构与交互流 (Architecture & Data Flow)

```mermaid
graph TD
    User([👤 用户呼出 Raycast]) --> Input[输入关键词]
    
    subgraph Omni_Hub_Engine [Omni Hub 核心命令引擎]
        Input -->|游戏名称| HLTB[HowLongToBeat 命令]
        Input -->|影视/书籍| Douban[豆瓣搜索 命令]
        Input -->|词汇/短语| Youdao[有道词典 命令]
        Input -->|生活灵感| XHS[小红书直达]
        Input -->|网盘资源| Alipan[阿里盘搜直达]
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

启动 `npm run dev` 后，直接呼出 Raycast 即可在本地扩展列表中看到 **Omni Hub**。

---

## 🤝 参与贡献

欢迎提交 Issue 和 Pull Request！详细贡献规范请参考 [CONTRIBUTING.md](./CONTRIBUTING.md)。

---

## 📄 开源许可证

本项目遵循 [MIT License](./LICENSE) 许可证。
