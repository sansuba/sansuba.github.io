(() => {
  const { username } = window.DASHBOARD_CONFIG;
  const LANG_COLORS = window.LANGUAGE_COLORS;

  // Deep clone baseline snapshot as initial state
  const state = {
    profile: structuredClone(window.BASELINE_DATA.profile),
    organizations: structuredClone(window.BASELINE_DATA.organizations),
    gists: structuredClone(window.BASELINE_DATA.gists),
    events: structuredClone(window.BASELINE_DATA.events),
    repos: structuredClone(window.BASELINE_DATA.repos),
    filters: {
      search: "",
      type: "all", // all | public | private | original | code | scaffold | fork
      language: null,
      year: null,
      sort: "recent", // recent | created | size | name
      view: "grid", // grid | list
    },
    selectedRepo: null,
    activityCollapsed: false,
  };

  // DOM references
  const el = {
    syncDot: document.getElementById("syncDot"),
    syncText: document.getElementById("syncText"),
    syncBtn: document.getElementById("syncBtn"),
    themeToggle: document.getElementById("themeToggle"),
    profileAvatar: document.getElementById("profileAvatar"),
    profileName: document.getElementById("profileName"),
    profileHandle: document.getElementById("profileHandle"),
    profileBio: document.getElementById("profileBio"),
    profileLocation: document.getElementById("profileLocation"),
    profileJoined: document.getElementById("profileJoined"),
    profileUpdated: document.getElementById("profileUpdated"),
    githubProfileLink: document.getElementById("githubProfileLink"),
    lastActiveAge: document.getElementById("lastActiveAge"),
    lastActiveRepo: document.getElementById("lastActiveRepo"),
    lastActiveSha: document.getElementById("lastActiveSha"),
    lastActiveMsg: document.getElementById("lastActiveMsg"),
    lastActiveDate: document.getElementById("lastActiveDate"),
    inspectLastActiveBtn: document.getElementById("inspectLastActiveBtn"),
    kpiTotalRepos: document.getElementById("kpiTotalRepos"),
    kpiRepoSplit: document.getElementById("kpiRepoSplit"),
    kpiActiveCount: document.getElementById("kpiActiveCount"),
    kpiOrgsCount: document.getElementById("kpiOrgsCount"),
    kpiOrgsSub: document.getElementById("kpiOrgsSub"),
    langBar: document.getElementById("langBar"),
    langLegend: document.getElementById("langLegend"),
    clearLangFilter: document.getElementById("clearLangFilter"),
    timelineBars: document.getElementById("timelineBars"),
    clearYearFilter: document.getElementById("clearYearFilter"),
    activityRail: document.getElementById("activityRail"),
    activitySub: document.getElementById("activitySub"),
    toggleActivityBtn: document.getElementById("toggleActivityBtn"),
    resultCounter: document.getElementById("resultCounter"),
    searchInput: document.getElementById("searchInput"),
    typeChips: document.getElementById("typeChips"),
    sortSelect: document.getElementById("sortSelect"),
    gridViewBtn: document.getElementById("gridViewBtn"),
    listViewBtn: document.getElementById("listViewBtn"),
    activeFiltersBar: document.getElementById("activeFiltersBar"),
    repoGrid: document.getElementById("repoGrid"),
    emptyState: document.getElementById("emptyState"),
    resetAllFiltersBtn: document.getElementById("resetAllFiltersBtn"),
    orgsBadge: document.getElementById("orgsBadge"),
    orgsContainer: document.getElementById("orgsContainer"),
    gistsBadge: document.getElementById("gistsBadge"),
    gistsContainer: document.getElementById("gistsContainer"),
    drawerBackdrop: document.getElementById("drawerBackdrop"),
    repoDrawer: document.getElementById("repoDrawer"),
    drawerBadges: document.getElementById("drawerBadges"),
    drawerTitle: document.getElementById("drawerTitle"),
    drawerBody: document.getElementById("drawerBody"),
    drawerFooter: document.getElementById("drawerFooter"),
    closeDrawerBtn: document.getElementById("closeDrawerBtn"),
    toast: document.getElementById("toast"),
  };

  // Utilities
  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDate(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
  }

  function formatMonthYear(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", { year: "numeric", month: "short" });
  }

  function relativeTime(iso) {
    if (!iso) return "—";
    const ms = Date.now() - new Date(iso).getTime();
    if (Number.isNaN(ms)) return "—";
    const sec = Math.max(1, Math.floor(ms / 1000));
    if (sec < 60) return "just now";
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    const day = Math.floor(hr / 24);
    if (day < 30) return `${day}d ago`;
    const mo = Math.floor(day / 30.4);
    if (mo < 12) return `${mo}mo ago`;
    const yr = (day / 365.25).toFixed(1).replace(/\.0$/, "");
    return `${yr}y ago`;
  }

  function formatSize(kb) {
    if (!kb || kb <= 0) return "0 KB";
    if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
    return `${kb} KB`;
  }

  function getLangLabel(repo) {
    return repo.language || "Docs / Starter";
  }

  function getLangColor(lang) {
    return LANG_COLORS[lang] || LANG_COLORS.Other;
  }

  function getRepoTitle(repo) {
    if (repo.displayName) return repo.displayName;
    return String(repo.name || "")
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/[-_.]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  }

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.add("hidden"), 2400);
  }

  // Theme handling
  function initTheme() {
    const saved = localStorage.getItem("sansuba_theme");
    const theme = saved || (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    document.documentElement.setAttribute("data-theme", theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme") || "dark";
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("sansuba_theme", next);
  }

  // Render Hero & Last Active Interaction Spotlight
  function renderProfileAndSpotlight() {
    const p = state.profile;
    el.profileAvatar.src = p.avatar_url;
    el.profileName.textContent = p.name || p.login;
    el.profileHandle.textContent = `@${p.login}`;
    el.profileBio.textContent = p.bio || "Software Engineer";
    el.githubProfileLink.href = p.html_url;

    const cleanLocation = p.location === "Sri Lanks" ? "Sri Lanka" : p.location || "Earth";
    el.profileLocation.querySelector("span").textContent = cleanLocation;
    el.profileJoined.querySelector("span").textContent = `Joined ${formatMonthYear(p.created_at)}`;
    el.profileUpdated.querySelector("span").textContent = `Profile updated ${formatDate(p.updated_at)}`;

    const sortedByPush = state.repos.filter((repo) => repo.visibility !== "Private").sort(
      (a, b) => new Date(b.pushed_at || 0) - new Date(a.pushed_at || 0)
    );
    const latestRepo = sortedByPush[0];
    if (!latestRepo) return;

    const latestEvent = state.events[0];
    if (latestEvent) {
      const repoShort = (latestEvent.repo?.name || "").replace(`${username}/`, "");
      const matchedRepo = state.repos.find((r) => r.name.toLowerCase() === repoShort.toLowerCase());
      el.lastActiveRepo.textContent = matchedRepo ? getRepoTitle(matchedRepo) : (repoShort ? getRepoTitle({ name: repoShort }) : getRepoTitle(latestRepo));
      el.lastActiveAge.textContent = relativeTime(latestEvent.created_at);
      el.lastActiveDate.textContent = `${latestEvent.type.replace("Event", "")} · ${formatDate(latestEvent.created_at)}`;
      const commit = latestEvent.payload?.commits?.[0];
      if (commit) {
        el.lastActiveSha.textContent = commit.sha.slice(0, 7);
        el.lastActiveSha.href = `https://github.com/${latestEvent.repo.name}/commit/${commit.sha}`;
        el.lastActiveSha.classList.remove("hidden");
        el.lastActiveMsg.textContent = commit.message;
      } else {
        el.lastActiveSha.classList.add("hidden");
        el.lastActiveMsg.textContent = `Live ${latestEvent.type.replace("Event", "")} interaction on ${latestEvent.repo.name}`;
      }
      el.inspectLastActiveBtn.onclick = () => {
        const match = state.repos.find((r) => r.name === repoShort) || latestRepo;
        openDrawer(match);
      };
    } else {
      el.lastActiveRepo.textContent = getRepoTitle(latestRepo);
      el.lastActiveAge.textContent = relativeTime(latestRepo.pushed_at);
      el.lastActiveDate.textContent = `Pushed ${formatDate(latestRepo.pushed_at)}`;
      if (latestRepo.last_commit) {
        el.lastActiveSha.textContent = latestRepo.last_commit.sha;
        el.lastActiveSha.href = latestRepo.last_commit.url;
        el.lastActiveSha.classList.remove("hidden");
        el.lastActiveMsg.textContent = latestRepo.last_commit.message;
      } else {
        el.lastActiveSha.classList.add("hidden");
        el.lastActiveMsg.textContent = latestRepo.whatItDoes;
      }
      el.inspectLastActiveBtn.onclick = () => openDrawer(latestRepo);
    }
  }

  // Render Bento KPI Strip
  function renderMetrics() {
    const allRepos = state.repos;
    const publicRepos = allRepos.filter((repo) => repo.visibility !== "Private");
    const privateRepos = allRepos.filter((repo) => repo.visibility === "Private");
    const total = allRepos.length;
    const forks = allRepos.filter((r) => r.fork).length;
    const originals = total - forks;
    const activeCode = allRepos.filter((r) => r.status === "code").length;

    el.kpiTotalRepos.textContent = String(total);
    el.kpiRepoSplit.textContent = `${publicRepos.length} public · ${privateRepos.length} private`;
    el.kpiActiveCount.textContent = `${originals} original · ${forks} fork${forks === 1 ? "" : "s"} · ${activeCode} with code`;

    const orgCount = state.organizations.length;
    const gistCount = state.gists.length;
    el.kpiOrgsCount.textContent = String(orgCount);
    el.kpiOrgsSub.textContent = `public org${orgCount === 1 ? "" : "s"} · ${gistCount} gist${gistCount === 1 ? "" : "s"}`;

    // Language distribution across all repositories
    const langCounts = {};
    allRepos.forEach((r) => {
      const lang = getLangLabel(r);
      langCounts[lang] = (langCounts[lang] || 0) + 1;
    });
    const langEntries = Object.entries(langCounts).sort((a, b) => b[1] - a[1]);

    el.langBar.innerHTML = langEntries
      .map(([lang, count]) => {
        const pct = ((count / Math.max(1, total)) * 100).toFixed(2);
        return `<div class="lang-segment" data-lang="${esc(lang)}" style="width:${pct}%;background:${getLangColor(lang)}" title="${esc(lang)}: ${count} repo${count === 1 ? "" : "s"}"></div>`;
      })
      .join("");

    el.langLegend.innerHTML = langEntries
      .map(([lang, count]) => {
        const active = state.filters.language === lang ? "active" : "";
        return `<button class="lang-pill ${active}" data-lang="${esc(lang)}" type="button">
          <span class="lang-dot" style="background:${getLangColor(lang)}"></span>
          <span>${esc(lang)}</span>
          <strong>${count}</strong>
        </button>`;
      })
      .join("");

    el.clearLangFilter.classList.toggle("hidden", !state.filters.language);

    // Click handlers for language filter
    el.langBar.querySelectorAll(".lang-segment").forEach((seg) => {
      seg.addEventListener("click", () => toggleLangFilter(seg.dataset.lang));
    });
    el.langLegend.querySelectorAll(".lang-pill").forEach((btn) => {
      btn.addEventListener("click", () => toggleLangFilter(btn.dataset.lang));
    });

    // Activity timeline by push year
    const yearCounts = {};
    publicRepos.forEach((r) => {
      const yr = r.pushed_at ? new Date(r.pushed_at).getFullYear() : null;
      if (yr) yearCounts[yr] = (yearCounts[yr] || 0) + 1;
    });
    const years = Object.keys(yearCounts)
      .map(Number)
      .sort((a, b) => a - b);
    const maxCount = Math.max(1, ...Object.values(yearCounts));

    el.timelineBars.innerHTML = years
      .map((yr) => {
        const c = yearCounts[yr];
        const heightPct = Math.max(18, Math.round((c / maxCount) * 100));
        const active = state.filters.year === yr ? "active" : "";
        return `<button class="year-col ${active}" data-year="${yr}" type="button" title="${yr}: ${c} repo${c === 1 ? "" : "s"} last pushed">
          <div class="year-bar-track">
            <div class="year-bar-fill" style="height:${heightPct}%"></div>
          </div>
          <span class="year-label">${yr}</span>
        </button>`;
      })
      .join("");

    el.clearYearFilter.classList.toggle("hidden", !state.filters.year);
    el.timelineBars.querySelectorAll(".year-col").forEach((btn) => {
      btn.addEventListener("click", () => toggleYearFilter(Number(btn.dataset.year)));
    });
  }

  function toggleLangFilter(lang) {
    state.filters.language = state.filters.language === lang ? null : lang;
    renderAll();
  }

  function toggleYearFilter(year) {
    state.filters.year = state.filters.year === year ? null : year;
    renderAll();
  }

  // Render Recent Interactions Rail
  function renderActivityRail() {
    el.activityRail.classList.toggle("hidden", state.activityCollapsed);
    el.toggleActivityBtn.setAttribute("aria-expanded", String(!state.activityCollapsed));
    el.toggleActivityBtn.querySelector("span").textContent = state.activityCollapsed ? "Expand" : "Collapse";

    const items = [];

    // Include live GitHub public events first if any exist
    state.events.slice(0, 4).forEach((ev) => {
      const repoName = (ev.repo?.name || "").replace(`${username}/`, "");
      const commit = ev.payload?.commits?.[0];
      items.push({
        kind: "push",
        label: ev.type.replace("Event", ""),
        title: repoName || ev.repo?.name || "GitHub Event",
        msg: commit?.message || `Public ${ev.type.replace("Event", "")} interaction`,
        date: ev.created_at,
        repoMatch: repoName,
        url: `https://github.com/${ev.repo?.name || username}`,
      });
    });

    // Fill up to 4 cards using most recent repo pushes & gists
    if (items.length < 4) {
      const recentRepos = state.repos
        .filter((repo) => repo.visibility !== "Private")
        .sort((a, b) => new Date(b.pushed_at || 0) - new Date(a.pushed_at || 0))
        .slice(0, 4);

      recentRepos.forEach((r) => {
        if (items.length >= 4) return;
        if (items.some((i) => i.repoMatch === r.name)) return;
        items.push({
          kind: r.last_commit ? "push" : "init",
          label: r.last_commit ? `Commit ${r.last_commit.sha}` : "Initialized",
          title: getRepoTitle(r),
          msg: r.last_commit ? r.last_commit.message : r.whatItDoes,
          date: r.pushed_at,
          repoMatch: r.name,
          url: r.html_url,
        });
      });
    }

    el.activityRail.innerHTML = items
      .map(
        (item) => `
      <div class="activity-item" role="button" tabindex="0" data-repo="${esc(item.repoMatch)}">
        <div class="activity-top">
          <span class="activity-type ${esc(item.kind)}">${esc(item.label)}</span>
          <span class="muted-mono">${esc(formatDate(item.date))}</span>
        </div>
        <div class="activity-repo">${esc(item.title)}</div>
        <p class="activity-msg">${esc(item.msg)}</p>
      </div>`
      )
      .join("");

    el.activityRail.querySelectorAll(".activity-item").forEach((card) => {
      const open = () => {
        const repo = state.repos.find((r) => r.name === card.dataset.repo);
        if (repo) openDrawer(repo);
      };
      card.addEventListener("click", open);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
    });
  }

  // Filter & Sort Repositories
  function getFilteredRepos() {
    const q = state.filters.search.trim().toLowerCase();

    return state.repos
      .filter((r) => {
        if (state.filters.type === "public" && r.visibility === "Private") return false;
        if (state.filters.type === "private" && r.visibility !== "Private") return false;
        if (state.filters.type === "original" && r.fork) return false;
        if (state.filters.type === "fork" && !r.fork) return false;
        if (state.filters.type === "code" && r.status !== "code") return false;
        if (state.filters.type === "scaffold" && r.status !== "scaffold") return false;

        if (state.filters.language && getLangLabel(r) !== state.filters.language) return false;

        if (state.filters.year) {
          const yr = r.pushed_at ? new Date(r.pushed_at).getFullYear() : null;
          if (yr !== state.filters.year) return false;
        }

        if (q) {
          const haystack = [
            r.name,
            getRepoTitle(r),
            r.visibility || "Public",
            r.category,
            r.whatItDoes,
            r.language || "docs starter",
            ...(r.highlights || []),
            ...(r.tags || []),
            r.last_commit?.message || "",
            r.last_commit?.sha || "",
          ]
            .join(" ")
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (state.filters.sort === "name") return getRepoTitle(a).localeCompare(getRepoTitle(b));
        if (state.filters.sort === "size") return (b.size || 0) - (a.size || 0);
        if (state.filters.sort === "created") {
          return new Date(b.created_at || 0) - new Date(a.created_at || 0);
        }
        return Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || new Date(b.pushed_at || 0) - new Date(a.pushed_at || 0);
      });
  }

  function renderActiveFiltersBar() {
    const pills = [];
    if (state.filters.language) {
      pills.push(
        `<span class="active-filter-pill">Language: ${esc(state.filters.language)} <button type="button" data-clear="language" aria-label="Remove language filter">×</button></span>`
      );
    }
    if (state.filters.year) {
      pills.push(
        `<span class="active-filter-pill">Year: ${esc(state.filters.year)} <button type="button" data-clear="year" aria-label="Remove year filter">×</button></span>`
      );
    }
    if (state.filters.search.trim()) {
      pills.push(
        `<span class="active-filter-pill">Query: "${esc(state.filters.search.trim())}" <button type="button" data-clear="search" aria-label="Remove search filter">×</button></span>`
      );
    }

    el.activeFiltersBar.classList.toggle("hidden", pills.length === 0);
    el.activeFiltersBar.innerHTML = pills.join("");
    el.activeFiltersBar.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.clear;
        if (key === "search") {
          state.filters.search = "";
          el.searchInput.value = "";
        } else {
          state.filters[key] = null;
        }
        renderAll();
      });
    });
  }

  function renderRepoGrid() {
    const repos = getFilteredRepos();
    el.resultCounter.textContent = `Showing ${repos.length} of ${state.repos.length}`;
    el.repoGrid.classList.toggle("list-view", state.filters.view === "list");

    const isEmpty = repos.length === 0;
    el.emptyState.classList.toggle("hidden", !isEmpty);
    el.repoGrid.classList.toggle("hidden", isEmpty);

    el.repoGrid.innerHTML = repos
      .map((r) => {
        const lang = getLangLabel(r);
        const langColor = getLangColor(lang);
        const badges = [];
        if (r.featured) badges.push(`<span class="badge badge-featured">Flagship</span>`);
        if (r.visibility === "Private") {
          badges.push(`<span class="badge badge-private">Private</span>`);
        } else {
          badges.push(`<span class="badge badge-public">Public</span>`);
        }
        if (r.fork) badges.push(`<span class="badge badge-fork">Fork</span>`);
        if (r.status === "scaffold") badges.push(`<span class="badge badge-scaffold">Starter</span>`);
        if (r.license && r.license !== "NOASSERTION") {
          badges.push(`<span class="badge">${esc(r.license)}</span>`);
        }

        const highlightsHtml = (r.highlights || [])
          .slice(0, 3)
          .map((h) => `<li>${esc(h)}</li>`)
          .join("");

        const tagsHtml = (r.tags || [])
          .slice(0, 4)
          .map((t) => `<span class="tag">${esc(t)}</span>`)
          .join("");

        const commitPreview = r.visibility === "Private"
          ? `<div class="commit-preview">
               <span class="commit-preview-text">Private source · commit details hidden</span>
               <span class="muted-mono">Restricted</span>
             </div>`
          : r.last_commit
          ? `<div class="commit-preview">
               <span class="commit-preview-text"><strong class="muted-mono">${esc(r.last_commit.sha)}</strong> · ${esc(r.last_commit.message)}</span>
               <span class="muted-mono">${esc(relativeTime(r.last_commit.date))}</span>
             </div>`
          : `<div class="commit-preview">
               <span class="commit-preview-text">Initialized repository · No commits pushed yet</span>
               <span class="muted-mono">${esc(relativeTime(r.pushed_at))}</span>
             </div>`;

        const title = getRepoTitle(r);

        return `
        <article class="repo-card ${r.featured ? "featured" : ""}" tabindex="0" role="button" data-repo-name="${esc(r.name)}" aria-label="Inspect ${esc(title)}">
          <div class="repo-card-top">
            <div class="repo-head">
              <div class="repo-title-group">
                <div class="repo-category">${esc(r.category || "Repository")}</div>
                <h3 class="repo-name">${esc(title)}</h3>
                <div class="repo-slug">${esc(r.name)}</div>
              </div>
              <div class="badges-row">${badges.join("")}</div>
            </div>

            <p class="repo-summary">${esc(r.whatItDoes)}</p>

            <ul class="highlights-list">${highlightsHtml}</ul>

            <div class="tags-row">${tagsHtml}</div>
          </div>

          <div class="repo-footer">
            <div class="repo-meta-row">
              <span class="lang-tag">
                <span class="lang-dot" style="background:${langColor}"></span>
                ${esc(lang)}
              </span>
              <span class="muted-mono">Updated ${r.visibility === "Private" ? "private" : esc(formatDate(r.pushed_at))}</span>
            </div>
            ${commitPreview}
          </div>
        </article>`;
      })
      .join("");

    el.repoGrid.querySelectorAll(".repo-card").forEach((card) => {
      const open = () => {
        const repo = state.repos.find((r) => r.name === card.dataset.repoName);
        if (repo) openDrawer(repo);
      };
      card.addEventListener("click", open);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
    });
  }

  // Render Organizations & Gists
  function renderOrgsAndGists() {
    const orgs = state.organizations;
    el.orgsBadge.textContent = `${orgs.length} public`;
    if (orgs.length === 0) {
      el.orgsContainer.innerHTML = `
        <div class="info-box">
          <strong>No public organizations listed for @${esc(username)}.</strong><br />
          Any GitHub organization membership set to <em>Public</em> in your GitHub organization settings will appear here automatically on Live Sync.
        </div>`;
    } else {
      el.orgsContainer.innerHTML = `<div class="org-list">${orgs
        .map(
          (o) => `
        <a class="org-card" href="https://github.com/${esc(o.login)}" target="_blank" rel="noopener noreferrer">
          <div class="org-left">
            <img src="${esc(o.avatar_url)}" alt="${esc(o.login)}" />
            <div>
              <div class="gist-title">${esc(o.login)}</div>
              <div class="gist-meta">${esc(o.description || "GitHub Organization")}</div>
            </div>
          </div>
          <span class="muted-mono">View ↗</span>
        </a>`
        )
        .join("")}</div>`;
    }

    const gists = state.gists;
    el.gistsBadge.textContent = `${gists.length} gist${gists.length === 1 ? "" : "s"}`;
    if (gists.length === 0) {
      el.gistsContainer.innerHTML = `<div class="info-box">No public gists found.</div>`;
    } else {
      el.gistsContainer.innerHTML = `<div class="gist-list">${gists
        .map(
          (g) => `
        <a class="gist-card" href="${esc(g.html_url)}" target="_blank" rel="noopener noreferrer">
          <div>
            <div class="gist-title">${esc(g.description || g.files?.[0] || "Untitled Gist")}</div>
            <div class="gist-meta">${esc((g.files || []).join(", "))} · Updated ${esc(formatDate(g.updated_at))}</div>
          </div>
          <span class="muted-mono">Open ↗</span>
        </a>`
        )
        .join("")}</div>`;
    }
  }

  // Slide-Over Inspector Drawer
  function openDrawer(repo) {
    state.selectedRepo = repo;
    const lang = getLangLabel(repo);
    const badges = [
      `<span class="badge">${esc(repo.category || "Repository")}</span>`,
      repo.featured ? `<span class="badge badge-featured">Flagship</span>` : "",
      repo.visibility === "Private"
        ? `<span class="badge badge-private">Private</span>`
        : `<span class="badge badge-public">Public</span>`,
      repo.fork ? `<span class="badge badge-fork">Fork</span>` : `<span class="badge">Original</span>`,
      repo.license && repo.license !== "NOASSERTION" ? `<span class="badge">${esc(repo.license)}</span>` : "",
    ]
      .filter(Boolean)
      .join("");

    el.drawerBadges.innerHTML = badges;
    el.drawerTitle.textContent = getRepoTitle(repo);

    const highlightsHtml = (repo.highlights || [])
      .map((h) => `<li>${esc(h)}</li>`)
      .join("");

    const filesHtml =
      repo.files && repo.files.length > 0
        ? `<div class="files-wrap">${repo.files
            .map((f) => `<span class="file-chip ${f.endsWith("/") ? "dir" : ""}">${esc(f)}</span>`)
            .join("")}</div>`
        : repo.visibility === "Private"
        ? `<p class="section-sub">Repository file structure is hidden for private repositories.</p>`
        : `<p class="section-sub">No files pushed to the default branch yet.</p>`;

    const commitHtml = repo.visibility === "Private"
      ? `<div class="info-box">The repository is private; commit details and repository telemetry are not shown here.</div>`
      : repo.last_commit
      ? `<div class="commit-card">
           <div class="commit-card-head">
             <a class="sha-chip" href="${esc(repo.last_commit.url)}" target="_blank" rel="noopener noreferrer">${esc(repo.last_commit.sha)}</a>
             <span class="muted-mono">${esc(formatDate(repo.last_commit.date))} (${esc(relativeTime(repo.last_commit.date))})</span>
           </div>
           <p class="commit-card-msg">${esc(repo.last_commit.message)}</p>
           <div class="muted-mono">Author: ${esc(repo.last_commit.author || username)}</div>
         </div>`
      : `<div class="info-box">Repository initialized on ${esc(formatDate(repo.created_at))} with no commits recorded on default branch.</div>`;

    el.drawerBody.innerHTML = `
      <div class="drawer-section">
        <h4>What It Does</h4>
        <p class="repo-summary">${esc(repo.whatItDoes)}</p>
      </div>

      <div class="drawer-section">
        <h4>Key Highlights</h4>
        <ul class="highlights-list">${highlightsHtml}</ul>
      </div>

      <div class="drawer-section">
        <h4>Repository Telemetry</h4>
        <div class="drawer-kv-grid">
          <div class="kv-box">
            <div class="kv-label">Primary Language</div>
            <div class="kv-value">${esc(lang)}</div>
          </div>
          <div class="kv-box">
            <div class="kv-label">Repository Size</div>
            <div class="kv-value">${repo.visibility === "Private" ? "Private" : esc(formatSize(repo.size))}</div>
          </div>
          <div class="kv-box">
            <div class="kv-label">Created</div>
            <div class="kv-value">${repo.visibility === "Private" ? "Private" : esc(formatDate(repo.created_at))}</div>
          </div>
          <div class="kv-box">
            <div class="kv-label">Last Pushed</div>
            <div class="kv-value">${repo.visibility === "Private" ? "Private" : esc(formatDate(repo.pushed_at))}</div>
          </div>
          <div class="kv-box">
            <div class="kv-label">Default Branch</div>
            <div class="kv-value">${esc(repo.default_branch || "main")}</div>
          </div>
          <div class="kv-box">
            <div class="kv-label">Stars / Forks</div>
            <div class="kv-value">${repo.visibility === "Private" ? "Private" : `${repo.stargazers_count || 0} ★ · ${repo.forks_count || 0} ⑂`}</div>
          </div>
        </div>
      </div>

      <div class="drawer-section">
        <h4>Last Active Interaction</h4>
        ${commitHtml}
      </div>

      <div class="drawer-section">
        <h4>Root Workspace Structure</h4>
        ${filesHtml}
      </div>
    `;

    el.drawerFooter.innerHTML = `
      <button class="btn btn-ghost btn-sm" id="copyCloneBtn" type="button">Copy git clone</button>
      <a class="btn btn-primary btn-sm" href="${esc(repo.html_url)}" target="_blank" rel="noopener noreferrer">Open on GitHub ↗</a>
    `;

    document.getElementById("copyCloneBtn").addEventListener("click", async () => {
      const cmd = `git clone ${repo.clone_url || repo.html_url + ".git"}`;
      try {
        await navigator.clipboard.writeText(cmd);
        showToast("Copied git clone command");
      } catch {
        showToast(cmd);
      }
    });

    el.drawerBackdrop.classList.remove("hidden");
    el.repoDrawer.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    el.closeDrawerBtn.focus();
  }

  function closeDrawer() {
    state.selectedRepo = null;
    el.drawerBackdrop.classList.add("hidden");
    el.repoDrawer.classList.add("hidden");
    document.body.style.overflow = "";
  }

  // Live GitHub API Sync (merges fresh stats, new repos, orgs, gists & events)
  async function syncLiveFromGitHub(manual = false) {
    el.syncDot.className = "status-pulse syncing";
    el.syncText.textContent = "Syncing GitHub...";
    el.syncBtn.classList.add("is-loading");

    try {
      const headers = { Accept: "application/vnd.github+json" };
      const [profileRes, reposRes, orgsRes, eventsRes, gistsRes] = await Promise.all([
        fetch(`https://api.github.com/users/${username}`, { headers }),
        fetch(`https://api.github.com/users/${username}/repos?per_page=100&sort=pushed`, { headers }),
        fetch(`https://api.github.com/users/${username}/orgs`, { headers }),
        fetch(`https://api.github.com/users/${username}/events/public?per_page=15`, { headers }),
        fetch(`https://api.github.com/users/${username}/gists`, { headers }),
      ]);

      if (!profileRes.ok || !reposRes.ok) {
        throw new Error(`GitHub API HTTP ${profileRes.status}`);
      }

      const [profile, liveRepos, orgs, events, gists] = await Promise.all([
        profileRes.json(),
        reposRes.json(),
        orgsRes.ok ? orgsRes.json() : [],
        eventsRes.ok ? eventsRes.json() : [],
        gistsRes.ok ? gistsRes.json() : [],
      ]);

      state.profile = { ...state.profile, ...profile };
      if (Array.isArray(orgs)) state.organizations = orgs;
      if (Array.isArray(events)) state.events = events;
      if (Array.isArray(gists)) {
        state.gists = gists.map((g) => ({
          id: g.id,
          description: g.description,
          files: Object.keys(g.files || {}),
          updated_at: g.updated_at,
          html_url: g.html_url,
        }));
      }

      // Merge live repos with curated metadata by repo name
      const curatedMap = new Map(window.BASELINE_DATA.repos.map((r) => [r.name.toLowerCase(), r]));
      const liveRepoNames = new Set(liveRepos.map((repo) => repo.name.toLowerCase()));
      state.repos = liveRepos.map((live) => {
        const curated = curatedMap.get(live.name.toLowerCase());
        if (curated) {
          return {
            ...curated,
            html_url: live.html_url,
            clone_url: live.clone_url,
            fork: live.fork,
            language: live.language,
            size: live.size,
            stargazers_count: live.stargazers_count,
            forks_count: live.forks_count,
            open_issues_count: live.open_issues_count,
            default_branch: live.default_branch,
            created_at: live.created_at,
            updated_at: live.updated_at,
            pushed_at: live.pushed_at,
            license: live.license?.spdx_id || curated.license,
            visibility: live.private ? "Private" : "Public",
          };
        }
        // Automatically support newly created GitHub repos
        return {
          name: live.name,
          full_name: live.full_name,
          html_url: live.html_url,
          clone_url: live.clone_url,
          fork: live.fork,
          featured: false,
          status: live.size > 0 ? "code" : "scaffold",
          category: live.fork ? "Forked Repository" : live.language || "New Repository",
          language: live.language,
          license: live.license?.spdx_id || null,
          size: live.size,
          stargazers_count: live.stargazers_count,
          forks_count: live.forks_count,
          open_issues_count: live.open_issues_count,
          default_branch: live.default_branch,
          created_at: live.created_at,
          updated_at: live.updated_at,
          pushed_at: live.pushed_at,
          visibility: live.private ? "Private" : "Public",
          whatItDoes: live.description || "Public repository synced live from GitHub.",
          highlights: [
            live.language ? `Primary language: ${live.language}` : "Newly created or documentation repository",
            `Last pushed ${formatDate(live.pushed_at)}`,
          ],
          tags: [live.language, live.fork ? "Fork" : "Original", ...(live.topics || [])].filter(Boolean),
          files: [],
          last_commit: null,
        };
      });
      state.repos.push(
        ...window.BASELINE_DATA.repos.filter(
          (repo) => repo.visibility === "Private" && !liveRepoNames.has(repo.name.toLowerCase())
        )
      );

      const nowStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      el.syncDot.className = "status-pulse";
      el.syncText.textContent = `Live synced · ${nowStr}`;
      renderAll();
      if (manual) showToast("Synced live data from GitHub");
    } catch (err) {
      el.syncDot.className = "status-pulse offline";
      el.syncText.textContent = "Snapshot mode";
      if (manual) showToast("GitHub API unavailable — showing verified snapshot");
    } finally {
      el.syncBtn.classList.remove("is-loading");
    }
  }

  function renderAll() {
    renderProfileAndSpotlight();
    renderMetrics();
    renderActivityRail();
    renderActiveFiltersBar();
    renderRepoGrid();
    renderOrgsAndGists();
  }

  // Event Listeners
  function bindEvents() {
    el.themeToggle.addEventListener("click", toggleTheme);
    el.syncBtn.addEventListener("click", () => syncLiveFromGitHub(true));

    el.clearLangFilter.addEventListener("click", () => {
      state.filters.language = null;
      renderAll();
    });

    el.clearYearFilter.addEventListener("click", () => {
      state.filters.year = null;
      renderAll();
    });

    el.toggleActivityBtn.addEventListener("click", () => {
      state.activityCollapsed = !state.activityCollapsed;
      renderActivityRail();
    });

    el.searchInput.addEventListener("input", (e) => {
      state.filters.search = e.target.value;
      renderActiveFiltersBar();
      renderRepoGrid();
    });

    el.typeChips.querySelectorAll(".chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        el.typeChips.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        state.filters.type = chip.dataset.filter;
        renderRepoGrid();
      });
    });

    el.sortSelect.addEventListener("change", (e) => {
      state.filters.sort = e.target.value;
      renderRepoGrid();
    });

    el.gridViewBtn.addEventListener("click", () => {
      state.filters.view = "grid";
      el.gridViewBtn.classList.add("active");
      el.listViewBtn.classList.remove("active");
      renderRepoGrid();
    });

    el.listViewBtn.addEventListener("click", () => {
      state.filters.view = "list";
      el.listViewBtn.classList.add("active");
      el.gridViewBtn.classList.remove("active");
      renderRepoGrid();
    });

    el.resetAllFiltersBtn.addEventListener("click", () => {
      state.filters.search = "";
      state.filters.type = "all";
      state.filters.language = null;
      state.filters.year = null;
      el.searchInput.value = "";
      el.typeChips.querySelectorAll(".chip").forEach((c) => {
        c.classList.toggle("active", c.dataset.filter === "all");
      });
      renderAll();
    });

    el.closeDrawerBtn.addEventListener("click", closeDrawer);
    el.drawerBackdrop.addEventListener("click", closeDrawer);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (state.selectedRepo) closeDrawer();
        else if (document.activeElement === el.searchInput && el.searchInput.value) {
          el.searchInput.value = "";
          state.filters.search = "";
          renderActiveFiltersBar();
          renderRepoGrid();
        }
      }
      if (e.key === "/" && document.activeElement.tagName !== "INPUT" && document.activeElement.tagName !== "TEXTAREA") {
        e.preventDefault();
        el.searchInput.focus();
      }
    });
  }

  // Bootstrap
  initTheme();
  bindEvents();
  renderAll();
  // Silently refresh from live GitHub API when online
  syncLiveFromGitHub(false);
})();
