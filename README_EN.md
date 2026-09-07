<p align="center">
  <img src="./docs/images/icon.png" width="128" height="128" alt="Omni Hub Icon" style="border-radius: 26px; box-shadow: 0 8px 24px rgba(0,0,0,0.3);" />
</p>

<h1 align="center">Omni Hub for Raycast</h1>

<p align="center">
  <strong>Modern All-in-One Media, Entertainment & Daily Search Hub</strong><br>
  Integrates Douban Movies/Books, HowLongToBeat Game Completion Times, Youdao Dictionary, Xiaohongshu & Cloud Drive Search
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

## 📸 Visual Showcase

### 🎮 HowLongToBeat Native Live Dashboard (e.g. Hades)

Inspect global crowdsourced game completion times, core milestone metrics, and player community stats natively inside Raycast without opening a browser:

<p align="center">
  <img src="./docs/images/hltb_preview.jpg" alt="HowLongToBeat Preview" width="850" style="border-radius: 12px; box-shadow: 0 12px 32px rgba(0,0,0,0.35);" />
</p>

---

## ✨ Feature Matrix

| Command | ID | View Mode | Key Capabilities |
| :--- | :--- | :--- | :--- |
| **HowLongToBeat** | `howlongtobeat` | Native Split View | Real-time game duration stats across 4 dimensions (Main Story, Main+Extras, Completionist, All Styles). Shows player reviews, backlog/playing stats, and `⌥ + ↵` Steam integration. |
| **Douban Search** | `douban` | Native Split View | Comprehensive search across movies, TV series, books, and music with ratings, posters, cast/authors, and synopsis. Toggle full detail view via `⌘ + D`. |
| **Youdao Dictionary** | `youdao` | Native List View | Real-time bidirectional Chinese-English translation with phonetic symbols, definitions, and bilingual example sentences. Instant copy on Enter. |
| **Xiaohongshu Search** | `xiaohongshu` | Quick Link | Instantly open browser queries for food, travel guides, fashion, and lifestyle notes. |
| **Alipan Search** | `alipan` | Quick Link | Quick search for movies, music, and educational resources on Alibaba Cloud Drive. |

---

## 🏗️ Architecture & Data Flow

```mermaid
graph TD
    User([👤 User summons Raycast]) --> Input[Type query]
    
    subgraph Omni_Hub_Engine [Omni Hub Command Engine]
        Input -->|Video Game Title| HLTB[HowLongToBeat Command]
        Input -->|Movie / TV / Book| Douban[Douban Search Command]
        Input -->|Word / Phrase| Youdao[Youdao Dictionary Command]
        Input -->|Lifestyle / Notes| XHS[Xiaohongshu Quick Search]
        Input -->|Cloud Drive Resource| Alipan[Alipan Quick Search]
    end

    subgraph Data_Layer [Services & Data Layer]
        HLTB -->|WAF/Token Auth & Parsing| HLTB_API[(HLTB API / Games Data)]
        Douban -->|Rexxar API Aggregation| Douban_API[(Douban Public API)]
        Youdao -->|Instant Dictionary API| Youdao_API[(Youdao Dictionary)]
    end

    subgraph Rich_UI [Native Raycast UI]
        HLTB_API --> HLTB_View[Native Split Dashboard + Time Matrix + Steam Link]
        Douban_API --> Douban_View[Poster Card + Cast List + Synopsis]
        Youdao_API --> Youdao_View[Phonetic List + Bilingual Examples + Copy Action]
    end
```

---

## ⌨️ Common Shortcuts

| Shortcut | Action | Description |
| :--- | :--- | :--- |
| `↵` (Enter) | Primary Action | Open detail page on HLTB/Douban; copy definition in Youdao |
| `⌘ + D` | Toggle Detail Sidebar | Switch between compact single column and full split detail view |
| `⌥ + ↵` (Option+Enter) | Ecosystem Link | Directly open or search game on Steam |
| `⌘ + C` | Copy Formatted Summary | Copy clean structured time summary or translation to clipboard |
| `⌘ + ⇧ + C` | Copy Web URL | Copy official website link for easy sharing |

---

## 🚀 Local Development & Setup

### Prerequisites
- macOS 12.0+
- [Raycast](https://www.raycast.com/) with Developer Mode enabled
- Node.js 18.0+

### Setup Commands

```bash
# 1. Clone repository
git clone https://github.com/xqingting/raycast-omni-hub.git
cd raycast-omni-hub

# 2. Install dependencies
npm install

# 3. Start local development server (with hot reload)
npm run dev

# 4. Build production distribution
npm run build
```

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome! See [CONTRIBUTING.md](./CONTRIBUTING.md) for details.

---

## 📄 License

This project is licensed under the [MIT License](./LICENSE).
