# Contributing to Omni Hub

Thank you for your interest in contributing to **Omni Hub**! We welcome bug reports, feature requests, and pull requests from the community.

---

## 🛠️ Local Development Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/xqingting/raycast-omni-hub.git
   cd raycast-omni-hub
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start local development**:
   ```bash
   npm run dev
   ```
   This command starts the Raycast development server with hot-reloading. Raycast will automatically register the extension in development mode.

4. **Verify production build**:
   ```bash
   npm run build
   ```

---

## 📐 Code Style & Conventions

- **TypeScript**: Strict type-checking is enforced. Ensure all types are accurately declared.
- **Raycast Guidelines**:
  - Favor native `@raycast/api` components (`List`, `Detail`, `ActionPanel`, `Action`).
  - Follow the [Raycast Extension Guidelines](https://developers.raycast.com/).
  - Ensure fast responses by caching or debouncing requests where appropriate.

---

## 🚀 Pull Request Workflow

1. Fork the repo and create your branch from `main`:
   ```bash
   git checkout -b feature/my-new-feature
   ```
2. Commit your changes with clear, descriptive messages following Conventional Commits:
   ```bash
   git commit -m "feat(douban): add support for book tags"
   ```
3. Ensure `npm run build` passes with zero errors.
4. Push to your fork and submit a Pull Request!
