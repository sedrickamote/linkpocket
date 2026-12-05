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
  const profileControl = document.querySelector(".profile-control");
  const profileToggle = document.getElementById("profile-toggle");
  const userMenu = document.getElementById("user-menu");
  const searchInput = document.getElementById("search-input");
  const viewGridBtn = document.getElementById("view-grid");
  const viewListBtn = document.getElementById("view-list");
  const addModal = document.getElementById("add-modal");
  const openAddModal = document.getElementById("open-add-modal");
  const closeAddModal = document.getElementById("close-add-modal");
  const cancelAddModal = document.getElementById("cancel-add-modal");
  const addLinkForm = document.getElementById("add-link-form");
  const toastRegion = document.getElementById("toast-region");
  const addModalTitle = document.getElementById("add-modal-title");
  const addLinkSubmit = addLinkForm.querySelector('[type="submit"]');
  const signOutButtons = document.querySelectorAll("[data-sign-out]");
  const confirmationModal = document.getElementById("confirmation-modal");
  const confirmationTitle = document.getElementById("confirmation-title");
  const confirmationMessage = document.getElementById("confirmation-message");
  const confirmationCancel = document.getElementById("confirmation-cancel");
  const confirmationAccept = document.getElementById("confirmation-accept");
  let editingLinkId = null;
  let confirmationResolver = null;
  let confirmationReturnFocus = null;

  function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[character]);
  }

  function showToast(title, message) {
    const toast = document.createElement("div");
    toast.className = "toast-item";
    toast.setAttribute("role", "status");
    toast.innerHTML = `<span class="toast-check" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg></span><span class="toast-copy"><strong class="toast-title"></strong><span class="toast-message"></span></span><button type="button" class="toast-dismiss" aria-label="Dismiss notification"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m18 6-12 12M6 6l12 12"/></svg></button>`;
    toast.querySelector(".toast-title").textContent = title;
    toast.querySelector(".toast-message").textContent = message;
    toastRegion.append(toast);

    let timeoutId;
    const dismiss = () => {
      clearTimeout(timeoutId);
      toast.classList.add("is-leaving");
      setTimeout(() => toast.remove(), 180);
    };
    toast.querySelector(".toast-dismiss").addEventListener("click", dismiss);
    timeoutId = setTimeout(dismiss, 4200);
  }

  function requestConfirmation(title, message, acceptLabel) {
    return new Promise((resolve) => {
      confirmationResolver = resolve;
      confirmationReturnFocus = document.activeElement;
      confirmationTitle.textContent = title;
      confirmationMessage.textContent = message;
      confirmationAccept.textContent = acceptLabel;
      confirmationModal.classList.remove("hidden");
      confirmationCancel.focus();
    });
  }

  function finishConfirmation(confirmed) {
    if (!confirmationResolver) return;
    confirmationModal.classList.add("hidden");
    const resolve = confirmationResolver;
    confirmationResolver = null;
    resolve(confirmed);
    if (confirmationReturnFocus?.isConnected) confirmationReturnFocus.focus();
    confirmationReturnFocus = null;
  }

  confirmationCancel.addEventListener("click", () => finishConfirmation(false));
  confirmationAccept.addEventListener("click", () => finishConfirmation(true));
  confirmationModal.addEventListener("click", (event) => {
    if (event.target === confirmationModal) finishConfirmation(false);
  });
  confirmationModal.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      finishConfirmation(false);
    } else if (event.key === "Tab") {
      const activeButton = document.activeElement;
      if (event.shiftKey && activeButton === confirmationCancel) {
        event.preventDefault();
        confirmationAccept.focus();
      } else if (!event.shiftKey && activeButton === confirmationAccept) {
        event.preventDefault();
        confirmationCancel.focus();
      }
    }
  });

  signOutButtons.forEach((button) => {
    button.addEventListener("click", async () => {
      profileToggle.setAttribute("aria-expanded", "false");
      userMenu.classList.add("hidden");
      button.focus();
      const confirmed = await requestConfirmation("Sign out?", "You will be returned to the sign-in screen.", "Sign out");
      if (confirmed) window.location.href = "index.html";
    });
  });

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

  profileToggle.addEventListener("click", () => {
    const isOpen = profileToggle.getAttribute("aria-expanded") === "true";
    profileToggle.setAttribute("aria-expanded", String(!isOpen));
    userMenu.classList.toggle("hidden", isOpen);
  });

  document.addEventListener("click", (event) => {
    if (!profileControl.contains(event.target)) {
      profileToggle.setAttribute("aria-expanded", "false");
      userMenu.classList.add("hidden");
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && profileToggle.getAttribute("aria-expanded") === "true") {
      profileToggle.setAttribute("aria-expanded", "false");
      userMenu.classList.add("hidden");
      profileToggle.focus();
    }
  });

  function getDomain(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return url;
    }
  }

  function startEditLink(id) {
    const link = links.find((item) => item.id === id);
    if (!link) return;
    editingLinkId = link.id;
    document.getElementById("link-url").value = link.url;
    document.getElementById("link-title").value = link.title;
    document.getElementById("link-tag").value = link.tag || "";
    document.getElementById("link-description").value = link.description || "";
    addModalTitle.textContent = "Edit Link";
    addLinkSubmit.textContent = "Save Changes";
    addModal.classList.remove("hidden");
    document.getElementById("link-url").focus();
  }

  function startAddLink() {
    editingLinkId = null;
    addLinkForm.reset();
    addModalTitle.textContent = "Add Link";
    addLinkSubmit.textContent = "Save Link";
    addModal.classList.remove("hidden");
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
        <button type="button" class="nav-item ${selectedTag === tag ? "active" : ""}" data-tag="${escapeHTML(tag)}">
          <span class="nav-item-label"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V4h9l8.6 8.6a.6.6 0 0 1 0 .8Z"/><circle cx="7.5" cy="8.5" r="1"/></svg>${escapeHTML(tag)}</span>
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
            `<button type="button" class="pill ${selectedTag === t ? "active" : ""}" data-tag-pill="${escapeHTML(t)}">${escapeHTML(t)}</button>`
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
        (l.tag && l.tag.toLowerCase().includes(q)) ||
        (l.description && l.description.toLowerCase().includes(q))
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
        const description = l.description?.trim();
        const safeUrl = escapeHTML(l.url);
        const safeId = escapeHTML(l.id);
        const safeTitle = escapeHTML(l.title);
        return `
        <article class="link-card">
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
              <button type="button" class="card-btn" data-edit="${l.id}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg><span>Edit</span></button>
              <button type="button" class="card-btn delete" data-del="${l.id}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2m3 0-.8 14H5.8L5 6m4 4v6m6-6v6"/></svg><span>Delete</span></button>
            </div>
          </div>
          <section class="link-preview" aria-label="Complete link information">
            <div class="preview-heading">
              <img class="preview-favicon" src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64" alt="" />
              <div class="preview-heading-text"><h2>${safeTitle}</h2><p>${escapeHTML(domain)}</p></div>
              <span class="preview-star" aria-label="${l.isFavorite ? "Favorite" : "Not a favorite"}"><svg width="19" height="19" viewBox="0 0 24 24" fill="${l.isFavorite ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg></span>
            </div>
            <div class="preview-meta">
              ${l.tag ? `<span class="tag-badge">${escapeHTML(l.tag)}</span>` : ""}
              <span class="preview-status ${l.isUnread ? "unread" : "read"}">${l.isUnread ? "Unread" : "Read"}</span>
            </div>
            <a class="preview-url" href="${safeUrl}" target="_blank" rel="noopener noreferrer">${safeUrl}</a>
            <div class="preview-description"><strong>Description</strong><p>${description ? escapeHTML(description) : "No description added."}</p></div>
            <div class="preview-actions">
              <button type="button" class="card-btn" data-copy="${safeUrl}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg><span>Copy link</span></button>
              <button type="button" class="card-btn" data-fav="${safeId}">${l.isFavorite ? "Remove favorite" : "Add to favorites"}</button>
              <button type="button" class="card-btn" data-edit="${safeId}">Edit</button>
              <button type="button" class="card-btn delete" data-del="${safeId}">Delete</button>
              <a class="preview-open" href="${safeUrl}" target="_blank" rel="noopener noreferrer">Open link</a>
            </div>
          </section>
        </article>`;
      })
      .join("");

    linksContainer.querySelectorAll("[data-fav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-fav");
        links = links.map((l) => (l.id === id ? { ...l, isFavorite: !l.isFavorite } : l));
        render();
      });
    });

    linksContainer.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => startEditLink(btn.getAttribute("data-edit")));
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
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-del");
        const deletedLink = links.find((link) => link.id === id);
        if (!deletedLink) return;
        const confirmed = await requestConfirmation(
          `Delete "${deletedLink.title}"?`,
          "This link will be removed from your library.",
          "Delete link"
        );
        if (!confirmed) return;

        links = links.filter((l) => l.id !== id);
        render();
        showToast("Link deleted", `${deletedLink.title} was removed.`);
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

  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      searchInput.focus();
      searchInput.select();
    }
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
  openAddModal.addEventListener("click", startAddLink);
  closeAddModal.addEventListener("click", closeModal);
  cancelAddModal.addEventListener("click", closeModal);

  addLinkForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const rawUrl = document.getElementById("link-url").value.trim();
    const title = document.getElementById("link-title").value.trim();
    const tag = document.getElementById("link-tag").value.trim();
    const description = document.getElementById("link-description").value.trim();
    if (!rawUrl) return;
    const url = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const nextTitle = title || url;
    let toastTitle;
    let toastMessage;

    if (editingLinkId) {
      links = links.map((link) => link.id === editingLinkId
        ? { ...link, title: nextTitle, url, tag: tag || undefined, description: description || undefined }
        : link);
      toastTitle = "Link updated";
      toastMessage = `${nextTitle} was saved.`;
    } else {
      links.unshift({
        id: String(Date.now()),
        title: nextTitle,
        url,
        tag: tag || undefined,
        description: description || undefined,
        isFavorite: false,
        isUnread: true,
      });
      toastTitle = "Link created";
      toastMessage = `${nextTitle} was added to your library.`;
    }

    editingLinkId = null;
    addLinkForm.reset();
    closeModal();
    render();
    showToast(toastTitle, toastMessage);
  });

  render();
}
