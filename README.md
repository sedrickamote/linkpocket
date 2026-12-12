# LinkPocket

**LinkPocket** is a full-stack web-based personal bookmark management system that allows users to save, organize, tag, search, and manage their web links in one centralized dashboard.

> **Academic Notice:** This open-source project is developed strictly for educational and academic purposes by **Bachelor of Science in Information Technology (BSIT)** students of **Batangas State University (BatStateU)**.

---

## Features

- **User Authentication:** Secure account registration, login, logout, and session management.
- **Bookmark Management (CRUD):** Save, view, edit, and delete bookmarks with titles, URLs, notes, and favorite status.
- **Categories & Tags:** Organize links using custom categories and many-to-many tagging (`link_tags`).
- **Search & Filtering:** Filter saved links by keyword, category, tags, or favorites.
- **Dashboard Overview:** Quick summary statistics of total links, categories, tags, and recently added bookmarks.

---

## Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Runtime** | Node.js | Server-side JavaScript execution environment |
| **Backend Framework** | Express.js | REST API routing and static file serving |
| **Database** | SQLite (`better-sqlite3`) | Lightweight, embedded relational database |
| **Security & Auth** | `bcrypt` & `express-session` | Password hashing and tamper-proof HTTP session cookies |
| **Configuration** | `dotenv` | Environment variable management (`PORT`, `SESSION_SECRET`) |
| **Frontend** | HTML5, CSS3, Vanilla JavaScript | Responsive client-side interface served from `public/` |
| **Dev Tooling** | `nodemon` | Automatic server restart during local development |

---

## Project File Structure

```text
linkpocket/
├── database/
│   └── linkpocket.sqlite         # Auto-generated SQLite database (ignored in Git)
├── public/                       # Static frontend files served at web root (/)
│   ├── css/                      # Stylesheets
│   ├── js/                       # Client-side scripts (Fetch API calls)
│   ├── index.html                # Landing / Login page
│   ├── register.html             # Account registration page
│   └── dashboard.html            # Main bookmark management dashboard
├── src/
│   ├── config/
│   │   └── db.js                 # SQLite connection and table schema initialization
│   ├── middleware/
│   │   └── auth.middleware.js    # Route protection for authenticated users
│   └── routes/
│       ├── auth.routes.js        # Registration, login, and logout endpoints
│       ├── categories.routes.js  # Category management endpoints
│       ├── links.routes.js       # Bookmark and tag CRUD endpoints
│       └── dashboard.routes.js   # Dashboard summary and statistics endpoints
├── .env                          # Private environment variables (ignored in Git)
├── .gitignore                    # Files and folders excluded from version control
├── LICENSE                       # MIT Open-Source License
├── package.json                  # Project metadata and npm dependencies
├── README.md                     # Project documentation
└── server.js                     # Main Express application entry point
```

---

## Getting Started

### 1. Clone the Repository
```bash
git clone [https://github.com/](https://github.com/)<your-username>/linkpocket.git
cd linkpocket
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Create a `.env` file in the root directory and add:
```env
PORT=3000
SESSION_SECRET=replace_with_a_long_random_secret_string
```

### 4. Run the Application
- **Development mode (with auto-reload):**
  ```bash
  npm run dev
  ```
- **Standard mode:**
  ```bash
  npm start
  ```

Open your browser and visit **`http://localhost:3000`**.

---

## Credits & License

- **Developers:** BSIT Students — **Batangas State University (The National Engineering University)**
- **License:** Released under the [MIT License](LICENSE) for open-source learning and academic use.