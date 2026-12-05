// Theme initialization (persisted in localStorage)
(function initTheme() {
  const saved = localStorage.getItem("linkpocket-theme");
  if (saved === "dark") {
    document.documentElement.classList.add("dark");
  }
})();

// Auth Page Logic (index.html)
const authForm = document.getElementById("auth-form");
if (authForm) {
  let mode = "login";
  const tabLogin = document.getElementById("tab-login");
  const tabSignup = document.getElementById("tab-signup");
  const confirmGroup = document.getElementById("confirm-group");
  const authSubmit = document.getElementById("auth-submit");
  const authError = document.getElementById("auth-error");
  const passwordInput = document.getElementById("password");
  const confirmInput = document.getElementById("confirm-password");
  const togglePw = document.getElementById("toggle-pw");

  function setMode(nextMode) {
    mode = nextMode;
    tabLogin.classList.toggle("active", mode === "login");
    tabSignup.classList.toggle("active", mode === "signup");
    confirmGroup.classList.toggle("hidden", mode === "login");
    authSubmit.textContent = mode === "login" ? "Log In" : "Create Account";
    authError.classList.add("hidden");
  }

  tabLogin.addEventListener("click", () => setMode("login"));
  tabSignup.addEventListener("click", () => setMode("signup"));

  togglePw.addEventListener("click", () => {
    const isPw = passwordInput.type === "password";
    passwordInput.type = isPw ? "text" : "password";
    confirmInput.type = isPw ? "text" : "password";
    togglePw.textContent = isPw ? "Hide" : "Show";
  });

  authForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (mode === "signup" && passwordInput.value !== confirmInput.value) {
      authError.textContent = "Passwords do not match.";
      authError.classList.remove("hidden");
      return;
    }
    window.location.href = "dashboard.html";
  });
}

// Dashboard Page Logic (dashboard.html)
const linksContainer = document.getElementById("links-container");
if (linksContainer) {
  let links = [
    {
      id: "1",
      title: "Apple Human Interface Guidelines",
      url: "https://developer.apple.com/design/human-interface-guidelines/",
      tag: "Design",
      isFavorite: true,
      isUnread: false,
    },
    {
      id: "2",
      title: "MDN Web Docs",
      url: "https://developer.mozilla.org/",
      tag: "Docs",
      isFavorite: false,
      isUnread: true,
    },
    {
      id: "3",
      title: "CSS-Tricks",
      url: "https://css-tricks.com/",
      tag: "Reading",
      isFavorite: true,
      isUnread: true,
    },
  ];

  let activeFilter = "all";
  let selectedTag = null;
  let searchQuery = "";
  let viewMode = "grid";

  const themeToggle = document.getElementById("theme-toggle");
  const searchInput = document.getElementById("search-input");
  const viewGridBtn = document.getElementById("view-grid");
  const viewListBtn = document.getElementById("view-list");
  const addModal = document.getElementById("add-modal");
  const openAddModal = document.getElementById("open-add-modal");
  const closeAddModal = document.getElementById("close-add-modal");
  const cancelAddModal = document.getElementById("cancel-add-modal");
  const addLinkForm = document.getElementById("add-link-form");

  function updateThemeIcon() {
    const isDark = document.documentElement.classList.contains("dark");
    themeToggle.innerHTML = isDark
      ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`
      : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
  }
  updateThemeIcon();

  themeToggle.addEventListener("click", () => {
    const isDark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("linkpocket-theme", isDark ? "dark" : "light");
    updateThemeIcon();
  });

  function getDomain(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return url;
    }
  }

  function render() {
    const counts = {
      all: links.length,
      favorites: links.filter((l) => l.isFavorite).length,
      unread: links.filter((l) => l.isUnread).length,
    };

    document.getElementById("badge-all").textContent = counts.all;
    document.getElementById("badge-favorites").textContent = counts.favorites;
    document.getElementById("badge-unread").textContent = counts.unread;
    document.getElementById("stat-total").textContent = counts.all;
    document.getElementById("stat-favorites").textContent = counts.favorites;
    document.getElementById("stat-unread").textContent = counts.unread;

    const tags = Array.from(new Set(links.map((l) => l.tag).filter(Boolean))).sort();

    // Sidebar tags
    const sidebarTags = document.getElementById("sidebar-tags");
    sidebarTags.innerHTML = tags
      .map(
        (tag) => `
        <button type="button" class="nav-item ${selectedTag === tag ? "active" : ""}" data-tag="${tag}">
          <span>${tag}</span>
        </button>`
      )
      .join("");

    sidebarTags.querySelectorAll("[data-tag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const t = btn.getAttribute("data-tag");
        selectedTag = selectedTag === t ? null : t;
        render();
      });
    });

    // Filter bar
    const filterBar = document.getElementById("filter-bar");
    const pills = [
      { id: "all", label: "All" },
      { id: "favorites", label: "Favorites" },
      { id: "unread", label: "Unread" },
    ];
    filterBar.innerHTML =
      pills
        .map(
          (p) =>
            `<button type="button" class="pill ${activeFilter === p.id && !selectedTag ? "active" : ""}" data-pill="${p.id}">${p.label}</button>`
        )
        .join("") +
      tags
        .map(
          (t) =>
            `<button type="button" class="pill ${selectedTag === t ? "active" : ""}" data-tag-pill="${t}">${t}</button>`
        )
        .join("");

    filterBar.querySelectorAll("[data-pill]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFilter = btn.getAttribute("data-pill");
        selectedTag = null;
        render();
      });
    });

    filterBar.querySelectorAll("[data-tag-pill]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const t = btn.getAttribute("data-tag-pill");
        selectedTag = selectedTag === t ? null : t;
        render();
      });
    });

    const q = searchQuery.trim().toLowerCase();
    const filtered = links.filter((l) => {
      if (selectedTag && l.tag !== selectedTag) return false;
      if (!selectedTag) {
        if (activeFilter === "favorites" && !l.isFavorite) return false;
        if (activeFilter === "unread" && !l.isUnread) return false;
      }
      if (!q) return true;
      return (
        l.title.toLowerCase().includes(q) ||
        l.url.toLowerCase().includes(q) ||
        (l.tag && l.tag.toLowerCase().includes(q))
      );
    });

    const titles = { all: "All Links", favorites: "Favorites", unread: "Unread" };
    document.getElementById("view-title").textContent = selectedTag || titles[activeFilter];
    document.getElementById("view-count").textContent = `${filtered.length} ${filtered.length === 1 ? "saved link" : "saved links"}`;

    linksContainer.className = `${viewMode === "grid" ? "links-grid" : "links-list"} animate-fade-up`;

    if (filtered.length === 0) {
      linksContainer.innerHTML = `<div class="stat-card" style="text-align:center; padding: 3rem;">No links found.</div>`;
      return;
    }

    linksContainer.innerHTML = filtered
      .map((l) => {
        const domain = getDomain(l.url);
        return `
        <div class="link-card">
          <div class="link-card-top">
            <a class="link-card-main" href="${l.url}" target="_blank" rel="noopener noreferrer">
              <img class="favicon" src="https://www.google.com/s2/favicons?domain=${domain}&sz=64" alt="" />
              <div style="min-width:0;">
                <div class="link-title">${l.title}</div>
                <div class="link-domain">${domain}</div>
              </div>
            </a>
            <button type="button" class="card-btn" data-fav="${l.id}" aria-label="Toggle favorite" style="color: ${l.isFavorite ? "#f59e0b" : "var(--text-secondary)"}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="${l.isFavorite ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
            </button>
          </div>
          <div class="link-card-footer">
            <div>${l.tag ? `<span class="tag-badge">${l.tag}</span>` : ""}</div>
            <div class="card-actions">
              <button type="button" class="card-btn" data-copy="${l.url}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg><span>Copy link</span></button>
              <button type="button" class="card-btn delete" data-del="${l.id}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2m3 0-.8 14H5.8L5 6m4 4v6m6-6v6"/></svg><span>Delete</span></button>
            </div>
          </div>
        </div>`;
      })
      .join("");

    linksContainer.querySelectorAll("[data-fav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-fav");
        links = links.map((l) => (l.id === id ? { ...l, isFavorite: !l.isFavorite } : l));
        render();
      });
    });

    linksContainer.querySelectorAll("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await navigator.clipboard.writeText(btn.getAttribute("data-copy"));
        const label = btn.querySelector("span");
        label.textContent = "Copied";
        setTimeout(() => (label.textContent = "Copy link"), 1200);
      });
    });

    linksContainer.querySelectorAll("[data-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del");
        links = links.filter((l) => l.id !== id);
        render();
      });
    });
  }

  document.querySelectorAll("#sidebar-nav [data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeFilter = btn.getAttribute("data-filter");
      selectedTag = null;
      document.querySelectorAll("#sidebar-nav .nav-item").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      render();
    });
  });

  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    render();
  });

  viewGridBtn.addEventListener("click", () => {
    viewMode = "grid";
    viewGridBtn.classList.add("active");
    viewListBtn.classList.remove("active");
    render();
  });

  viewListBtn.addEventListener("click", () => {
    viewMode = "list";
    viewListBtn.classList.add("active");
    viewGridBtn.classList.remove("active");
    render();
  });

  const closeModal = () => addModal.classList.add("hidden");
  openAddModal.addEventListener("click", () => addModal.classList.remove("hidden"));
  closeAddModal.addEventListener("click", closeModal);
  cancelAddModal.addEventListener("click", closeModal);

  addLinkForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const rawUrl = document.getElementById("link-url").value.trim();
    const title = document.getElementById("link-title").value.trim();
    const tag = document.getElementById("link-tag").value.trim();
    if (!rawUrl) return;
    const url = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    links.unshift({
      id: String(Date.now()),
      title: title || url,
      url,
      tag: tag || undefined,
      isFavorite: false,
      isUnread: true,
    });
    addLinkForm.reset();
    closeModal();
    render();
  });

  render();
}
