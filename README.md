# LinkPocket

> A clean, minimal, Apple-inspired link manager for organizing and accessing your saved links.

![React](https://img.shields.io/badge/React-19-1D1D1F?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-1D1D1F?style=flat-square&logo=typescript&logoColor=3178C6)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-1D1D1F?style=flat-square&logo=tailwindcss&logoColor=06B6D4)
![Vite](https://img.shields.io/badge/Vite-6-1D1D1F?style=flat-square&logo=vite&logoColor=646CFF)

---

## Overview

**LinkPocket** is a lightweight, white-dominant web application designed with Apple Human Interface Guidelines in mind—prioritizing clarity, generous whitespace, and fast keyboard-friendly workflows.

## Key Features

- **Authentication UI** — Centered Log In / Sign Up card with a segmented mode switcher, password visibility toggle, and clean validation.
- **Library Sidebar** — Collapsible navigation for **All Links**, **Favorites**, and **Unread**, plus dynamic **Collections** grouped by tag.
- **Flexible Views** — Switch seamlessly between **Grid** and **List** layouts with a live quick-stats strip.
- **Instant Search & Actions** — Real-time filtering by title, domain, or tag, with one-click URL copying, favoriting, and deletion confirmation.

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | React 19 + TypeScript |
| **Build Tool** | Vite 6 |
| **Styling** | Tailwind CSS v4 |
| **Routing** | React Router v7 |

## Project Structure

```text
linkpocket-frontend/
├── src/
│   ├── components/       # Sidebar, LinkCard, Modal, LinkForm, ConfirmDialog
│   ├── pages/            # LoginPage, DashboardPage
│   ├── types/            # TypeScript interfaces
│   ├── App.tsx           # Application routes
│   ├── index.css         # Global design tokens & base styles
│   └── main.tsx          # Entry point
├── index.html
└── package.json
```

## Getting Started

### Prerequisites

- Node.js 18+ and `npm`

### Installation & Development

```bash
# Clone the repository
git clone https://github.com/sedrickamote/linkpocket.git
cd linkpocket/linkpocket-frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```

### Production Build

```bash
npm run build
```

---

## License

This project is open source and available under the [MIT License](LICENSE).
