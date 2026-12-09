(function () {
  const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
  const LANG_COLORS = {
    Python: "#3572A5",
    TypeScript: "#3178c6",
    JavaScript: "#f1e05a",
    "C++": "#f34b7d",
    C: "#555555",
    "Jupyter Notebook": "#DA5B0B",
    HTML: "#e34c26",
    CSS: "#563d7c",
    SCSS: "#c6538c",
    Shell: "#89e051",
    Go: "#00ADD8",
    Rust: "#dea584",
    Java: "#b07219",
  };

  // Static fallback data so the page renders immediately even if GitHub API is rate-limited
  const FALLBACK_USERS = {
    saketjha34: {
      login: "saketjha34",
      name: "Saket Jha",
      bio: "Student at National Institute of Technology Karnataka, Mangalore, India. Deeply entrenched in AI and Data Science.",
      public_repos: 13,
      followers: 11,
      following: 4,
      created_at: "2023-10-20T14:45:45Z",
      avatar_url: "https://avatars.githubusercontent.com/u/148564188?v=4",
    },
  };

  const FALLBACK_REPOS = {
    "saketjha34/ResearchTube": {
      description:
        "Automated Multi-Agent YouTube Research Platform. Transform raw YouTube video streams into structured, publication-grade research reports using LangGraph autonomous agents and PostgreSQL.",
      language: "Python",
      stargazers_count: 1,
      forks_count: 0,
      topics: ["agentic-ai", "fastapi", "langchain", "langgraph", "pgvector"],
      updated_at: "2026-12-07T09:21:34Z",
    },
    "saketjha34/PARAGON": {
      description:
        "PARAGON: Parallel Graph Engine is a high-performance C++ parallel graph processing engine that implements and benchmarks core graph algorithms on multicore CPUs.",
      language: "Python",
      stargazers_count: 1,
      forks_count: 0,
      topics: ["cmake", "cpp17", "openmp", "python"],
      updated_at: "2026-09-03T06:59:24Z",
    },
    "saketjha34/ATLAS": {
      description:
        "ATLAS – Adaptive Traffic Light Allocation System using real-time YOLOv8 vehicle detection and a Density-Based Weighted Algorithm to dynamically optimize signal timings.",
      language: "Python",
      stargazers_count: 3,
      forks_count: 1,
      topics: ["yolov8", "computer-vision", "traffic-optimization", "python"],
      updated_at: "2026-04-01T18:55:09Z",
    },
    "saketjha34/FilmFusion": {
      description: "FilmFusion is an AI-powered Movie Recommendation System that suggests films based on genres or descriptions using NLP and ML.",
      language: "Python",
      stargazers_count: 1,
      forks_count: 0,
      topics: ["nlp", "machine-learning", "recommender-system", "python"],
      updated_at: "2025-05-12T05:05:07Z",
    },
    "saketjha34/FileForge": {
      description:
        "Modern, secure distributed file management system built with FastAPI and ReactJS, featuring JWT & Google OAuth, MinIO (S3-compatible) storage, and PostgreSQL.",
      language: "JavaScript",
      stargazers_count: 1,
      forks_count: 0,
      topics: ["distributed-systems", "docker", "fastapi", "minio", "postgresql"],
      updated_at: "2026-09-03T06:58:50Z",
    },
    "saketjha34/KaggleX-Skill-Assessment-ML-Competition-top-1-Solution": {
      description: "KaggleX Skill Assessment ML Competition (Top 1%) Solution.",
      language: "Jupyter Notebook",
      stargazers_count: 4,
      forks_count: 0,
      topics: ["kaggle", "machine-learning", "xgboost"],
      updated_at: "2025-06-04T13:18:44Z",
    },
    "saketjha34/ARC": {
      description: "AI-powered platform that predicts time delays and actual construction costs for large-scale infrastructure projects.",
      language: "TypeScript",
      stargazers_count: 1,
      forks_count: 0,
      topics: ["fastapi", "react", "scikit-learn", "feature-engineering"],
      updated_at: "2026-04-12T08:18:48Z",
    },
    "saketjha34/Weather-Analytics-API": {
      description:
        "Full-stack Weather Intelligence & Rainfall Prediction platform with real-time Weather + AQI data, visual dashboards, and ML rainfall prediction (FastAPI + React).",
      language: "TypeScript",
      stargazers_count: 1,
      forks_count: 0,
      topics: ["docker", "fastapi", "react", "xgboost-regression"],
      updated_at: "2026-08-30T05:52:22Z",
    },
  };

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

  function formatMonthYear(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  }

  function computeRank(value, thresholds) {
    // thresholds: [[min, rank, pct], ...] descending
    for (const [min, rank, pct] of thresholds) {
      if (value >= min) return { rank: rank, pct: pct };
    }
    return { rank: "C", pct: 20 };
  }

  function updateTrophy(container, key, value, label, thresholds) {
    const card = container.querySelector('[data-trophy="' + key + '"]');
    if (!card) return;
    const { rank, pct } = computeRank(value, thresholds);
    const rankEl = card.querySelector(".gh-trophy-rank");
    const valEl = card.querySelector("[data-trophy-val]");
    const barEl = card.querySelector(".gh-trophy-bar-fill");

    if (rankEl) {
      rankEl.textContent = rank;
      rankEl.className = "gh-trophy-rank rank-" + rank.toLowerCase();
    }
    if (valEl) valEl.textContent = label;
    if (barEl) barEl.style.width = pct + "%";
  }

  function renderUserAndTrophies(username, userData, userRepos) {
    const profileCard = document.querySelector('[data-gh-user="' + username + '"]');
    const totalStars = (userRepos || []).reduce((sum, r) => sum + (r.stargazers_count || 0), 0);

    if (profileCard && userData) {
      const nameEl = profileCard.querySelector('[data-gh-field="name"]');
      const bioEl = profileCard.querySelector('[data-gh-field="bio"]');
      const joinedEl = profileCard.querySelector('[data-gh-field="joined"] span');
      const reposEl = profileCard.querySelector('[data-gh-field="public_repos"]');
      const starsEl = profileCard.querySelector('[data-gh-field="total_stars"]');
      const followersEl = profileCard.querySelector('[data-gh-field="followers"]');
      const followingEl = profileCard.querySelector('[data-gh-field="following"]');
      const avatarEl = profileCard.querySelector(".gh-avatar");

      if (nameEl) nameEl.textContent = userData.name || userData.login || username;
      if (bioEl) bioEl.textContent = userData.bio || "Open-source developer on GitHub.";
      if (joinedEl && userData.created_at) {
        joinedEl.textContent = "Joined " + formatMonthYear(userData.created_at);
      }
      if (reposEl) reposEl.textContent = userData.public_repos ?? "--";
      if (starsEl) starsEl.textContent = totalStars;
      if (followersEl) followersEl.textContent = userData.followers ?? "--";
      if (followingEl) followingEl.textContent = userData.following ?? "--";
      if (avatarEl && userData.avatar_url) avatarEl.src = userData.avatar_url;
    }

    const trophyGrid = document.querySelector('[data-gh-trophies="' + username + '"]');
    if (trophyGrid && userData) {
      const repoCount = userData.public_repos || (userRepos ? userRepos.length : 0);
      const followers = userData.followers || 0;
      const languages = new Set((userRepos || []).map((r) => r.language).filter(Boolean));
      const topics = new Set((userRepos || []).flatMap((r) => r.topics || []));
      const created = userData.created_at ? new Date(userData.created_at) : new Date("2023-10-20");
      const years = Math.max(1, Number(((Date.now() - created.getTime()) / (365.25 * 86400000)).toFixed(1)));

      updateTrophy(trophyGrid, "repos", repoCount, repoCount + " Repos", [
        [50, "SSS", 100],
        [30, "SS", 92],
        [20, "S", 84],
        [12, "AA", 74],
        [6, "A", 60],
        [3, "B", 40],
      ]);
      updateTrophy(trophyGrid, "stars", totalStars, totalStars + " Stars", [
        [100, "SSS", 100],
        [50, "SS", 90],
        [25, "S", 80],
        [15, "AA", 70],
        [5, "A", 55],
        [1, "B", 38],
      ]);
      updateTrophy(trophyGrid, "followers", followers, followers + " Followers", [
        [100, "SSS", 100],
        [50, "SS", 90],
        [25, "S", 80],
        [10, "AA", 68],
        [5, "A", 52],
        [1, "B", 35],
      ]);
      updateTrophy(trophyGrid, "languages", languages.size, languages.size + " Languages", [
        [8, "SSS", 100],
        [6, "SS", 90],
        [5, "S", 82],
        [4, "AA", 72],
        [3, "A", 58],
        [1, "B", 35],
      ]);
      updateTrophy(trophyGrid, "experience", years, years + " Years", [
        [6, "SSS", 100],
        [5, "SS", 90],
        [4, "S", 80],
        [3, "AA", 70],
        [2, "A", 58],
        [1, "B", 40],
      ]);
      updateTrophy(trophyGrid, "topics", topics.size, topics.size + " Topics", [
        [25, "SSS", 100],
        [18, "SS", 90],
        [12, "S", 82],
        [8, "AA", 72],
        [4, "A", 56],
        [1, "B", 35],
      ]);
    }
  }

  function renderRepoCard(card, repoData) {
    if (!card || !repoData) return;
    const descEl = card.querySelector('[data-repo-field="description"]');
    const topicsEl = card.querySelector('[data-repo-field="topics"]');
    const langWrap = card.querySelector('[data-repo-field="language-wrap"]');
    const langColorEl = card.querySelector('[data-repo-field="language-color"]');
    const langEl = card.querySelector('[data-repo-field="language"]');
    const starsEl = card.querySelector('[data-repo-field="stars"]');
    const forksEl = card.querySelector('[data-repo-field="forks"]');
    const updatedEl = card.querySelector('[data-repo-field="updated"]');

    if (descEl) {
      descEl.textContent = repoData.description || "No description provided.";
    }

    if (topicsEl) {
      topicsEl.textContent = "";
      const topics = (repoData.topics || []).slice(0, 4);
      topics.forEach((topic) => {
        const span = document.createElement("span");
        span.className = "gh-topic-badge";
        span.textContent = topic;
        topicsEl.appendChild(span);
      });
    }

    if (langWrap && langEl && langColorEl) {
      if (repoData.language) {
        langWrap.style.display = "inline-flex";
        langEl.textContent = repoData.language;
        langColorEl.style.backgroundColor = LANG_COLORS[repoData.language] || "#8b949e";
      } else {
        langWrap.style.display = "none";
      }
    }

    if (starsEl) starsEl.textContent = repoData.stargazers_count ?? 0;
    if (forksEl) forksEl.textContent = repoData.forks_count ?? 0;
    if (updatedEl && repoData.updated_at) {
      updatedEl.textContent = "Updated " + formatMonthYear(repoData.updated_at);
    }
  }

  async function init() {
    const grid = document.querySelector(".github-repos-grid");
    if (grid && grid.dataset.maxLines) {
      grid.style.setProperty("--repo-desc-lines", grid.dataset.maxLines);
    }

    // 1. Render static fallbacks immediately
    const userCards = document.querySelectorAll("[data-gh-user]");
    const repoCards = document.querySelectorAll("[data-gh-repo]");

    const fallbackRepoList = Object.entries(FALLBACK_REPOS).map(([fullName, data]) => ({
      full_name: fullName,
      ...data,
    }));

    userCards.forEach((card) => {
      const username = card.dataset.ghUser;
      if (FALLBACK_USERS[username]) {
        renderUserAndTrophies(username, FALLBACK_USERS[username], fallbackRepoList);
      }
    });

    repoCards.forEach((card) => {
      const fullName = card.dataset.ghRepo;
      if (FALLBACK_REPOS[fullName]) {
        renderRepoCard(card, FALLBACK_REPOS[fullName]);
      }
    });

    // 2. Hydrate live from GitHub REST API (no token needed for public repos)
    const repoMap = {};

    for (const card of userCards) {
      const username = card.dataset.ghUser;
      try {
        const [userData, userRepos] = await Promise.all([
          fetchJsonWithCache("https://api.github.com/users/" + username, "gh_user_" + username),
          fetchJsonWithCache("https://api.github.com/users/" + username + "/repos?per_page=100&sort=updated", "gh_repos_" + username),
        ]);
        if (Array.isArray(userRepos)) {
          userRepos.forEach((r) => {
            repoMap[r.full_name.toLowerCase()] = r;
          });
        }
        renderUserAndTrophies(username, userData, userRepos);
      } catch (err) {
        console.warn("Using fallback GitHub profile data for " + username + ":", err.message);
      }
    }

    for (const card of repoCards) {
      const fullName = card.dataset.ghRepo;
      const key = fullName.toLowerCase();
      if (repoMap[key]) {
        renderRepoCard(card, repoMap[key]);
      } else {
        try {
          const singleRepo = await fetchJsonWithCache("https://api.github.com/repos/" + fullName, "gh_repo_" + key);
          renderRepoCard(card, singleRepo);
        } catch (err) {
          console.warn("Using fallback GitHub repo data for " + fullName + ":", err.message);
        }
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
