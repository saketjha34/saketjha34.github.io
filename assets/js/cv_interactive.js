(function () {
  const CACHE_TTL_MS = 30 * 60 * 1000;

  function getCached(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (Date.now() - parsed.ts > CACHE_TTL_MS) return null;
      return parsed.data;
    } catch {
      return null;
    }
  }

  function setCached(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data: data }));
    } catch {
      // Ignore storage quota errors
    }
  }

  async function fetchJsonWithCache(url, cacheKey) {
    const cached = getCached(cacheKey);
    if (cached) return cached;
    const res = await fetch(url, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!res.ok) throw new Error("GitHub API status " + res.status);
    const data = await res.json();
    setCached(cacheKey, data);
    return data;
  }

  function initCopyButtons() {
    document.querySelectorAll("[data-copy-email]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const email = btn.dataset.copyEmail;
        if (!email) return;
        try {
          await navigator.clipboard.writeText(email);
          btn.classList.add("copied");
          const icon = btn.querySelector("i");
          if (icon) icon.className = "fa-solid fa-check";
          setTimeout(() => {
            btn.classList.remove("copied");
            if (icon) icon.className = "fa-regular fa-copy";
          }, 1600);
        } catch {
          // Clipboard permission denied; ignore gracefully
        }
      });
    });
  }

  function initPrintButton() {
    const printBtn = document.querySelector("[data-cv-print]");
    if (printBtn) {
      printBtn.addEventListener("click", () => window.print());
    }
  }

  function initCollapsibleSections() {
    const sections = Array.from(document.querySelectorAll("[data-cv-section]"));
    const toggleAllBtn = document.querySelector("[data-cv-toggle-all]");

    function setSectionCollapsed(section, collapsed) {
      section.classList.toggle("is-collapsed", collapsed);
      const btn = section.querySelector(".cv-section-toggle");
      if (btn) btn.setAttribute("aria-expanded", String(!collapsed));
    }

    function updateToggleAllLabel() {
      if (!toggleAllBtn || sections.length === 0) return;
      const allCollapsed = sections.every((s) => s.classList.contains("is-collapsed"));
      const label = toggleAllBtn.querySelector("span");
      const icon = toggleAllBtn.querySelector("i");
      toggleAllBtn.setAttribute("aria-expanded", String(!allCollapsed));
      if (label) label.textContent = allCollapsed ? "Expand All" : "Collapse All";
      if (icon) icon.className = allCollapsed ? "fa-solid fa-expand" : "fa-solid fa-compress";
    }

    sections.forEach((section) => {
      const header = section.querySelector(".cv-section-header");
      if (!header) return;
      header.addEventListener("click", () => {
        const isCollapsed = section.classList.contains("is-collapsed");
        setSectionCollapsed(section, !isCollapsed);
        updateToggleAllLabel();
      });
    });

    if (toggleAllBtn) {
      toggleAllBtn.addEventListener("click", () => {
        const allCollapsed = sections.every((s) => s.classList.contains("is-collapsed"));
        sections.forEach((s) => setSectionCollapsed(s, !allCollapsed));
        updateToggleAllLabel();
      });
    }
  }

  async function initGitHubSync() {
    const userLink = document.querySelector("[data-cv-github-user]");
    const username = userLink?.dataset.cvGithubUser;
    if (!username) return;

    try {
      const [userData, repos] = await Promise.all([
        fetchJsonWithCache("https://api.github.com/users/" + username, "gh_user_" + username),
        fetchJsonWithCache("https://api.github.com/users/" + username + "/repos?per_page=100&sort=updated", "gh_repos_" + username),
      ]);

      const reposCountEl = document.querySelector("[data-cv-gh-repos]");
      if (reposCountEl && userData?.public_repos != null) {
        reposCountEl.textContent = userData.public_repos;
      }

      if (Array.isArray(repos)) {
        const repoByName = {};
        repos.forEach((r) => {
          repoByName[r.full_name.toLowerCase()] = r;
        });

        document.querySelectorAll("[data-cv-github-url]").forEach((item) => {
          const url = item.dataset.cvGithubUrl || "";
          const match = url.match(/github\.com\/([^/]+\/[^/]+)/i);
          if (!match) return;
          const fullName = match[1].replace(/\.git$/, "").toLowerCase();
          const data = repoByName[fullName];
          const badge = item.querySelector("[data-cv-gh-meta]");
          if (data && badge) {
            const parts = ["★ " + (data.stargazers_count ?? 0)];
            if (data.language) parts.push(data.language);
            badge.textContent = parts.join(" · ");
            badge.style.display = "inline-flex";
          }
        });
      }
    } catch {
      // Fail silently and keep static CV content
    }
  }

  function init() {
    initCopyButtons();
    initPrintButton();
    initCollapsibleSections();
    initGitHubSync();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
