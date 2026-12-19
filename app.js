const SERVICE_CLASS = {
  "Prime Video": "badge-prime",
  "Fandango at Home": "badge-fandango",
};

const state = {
  data: null,
  query: "",
  filter: "all",
  mustWatchOnly: false,
  sort: "title",
  rtAsc: false,
};

function imdbUrl(item) {
  if (item.imdbId && /^tt\d+$/.test(item.imdbId)) {
    return `https://www.imdb.com/title/${item.imdbId}/`;
  }
  return `https://www.imdb.com/find/?q=${encodeURIComponent(item.title)}`;
}

function seasonText(item) {
  return (item.services || [])
    .map((service) => service.seasons)
    .filter(Boolean)
    .join(" · ");
}

function searchableText(item) {
  const services = (item.services || [])
    .map((service) => `${service.name} ${service.seasons || ""}`)
    .join(" ");
  return [
    item.title,
    item.year,
    item.kind,
    item.note,
    item.edition,
    services,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function matchesFilter(item) {
  if (state.mustWatchOnly && !item.mustWatch) return false;
  if (state.filter === "all") return true;
  if (state.filter === "movie" || state.filter === "tv") {
    return item.kind === state.filter;
  }
  return (item.services || []).some((service) => service.name === state.filter);
}

function scoreNumber(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function compareTitles(a, b) {
  if (state.sort === "title") {
    return a.title.localeCompare(b.title);
  }

  const key = state.sort === "audience" ? "audienceScore" : "tomatometer";
  const aScore = scoreNumber(a[key]);
  const bScore = scoreNumber(b[key]);
  if (aScore === null && bScore === null) return a.title.localeCompare(b.title);
  if (aScore === null) return 1;
  if (bScore === null) return -1;

  const direction = state.sort === "rt" && state.rtAsc ? 1 : -1;
  if (aScore !== bScore) return (aScore - bScore) * direction;
  return a.title.localeCompare(b.title);
}

function visibleTitles() {
  const query = state.query.trim().toLowerCase();
  return state.data.titles.filter((item) => {
    if (!matchesFilter(item)) return false;
    if (!query) return true;
    return searchableText(item).includes(query);
  });
}

function rtUrl(item) {
  if (item.rtUrl && /^https:\/\/www\.rottentomatoes\.com\//.test(item.rtUrl)) {
    return item.rtUrl;
  }
  return "";
}

function scoreLabel(value) {
  const score = scoreNumber(value);
  return score === null ? "n/a" : `${score}%`;
}

function renderScoreBadge(item, kind) {
  const isCritics = kind === "critics";
  const value = isCritics ? item.tomatometer : item.audienceScore;
  const missing = scoreNumber(value) === null;
  const label = isCritics ? `RT ${scoreLabel(value)}` : `Audience ${scoreLabel(value)}`;
  const href = rtUrl(item);
  const badge = document.createElement(href ? "a" : "span");
  badge.className = `badge ${isCritics ? "badge-rt" : "badge-audience"}${missing ? " is-missing" : ""}`;
  badge.textContent = label;
  if (href) {
    badge.href = href;
    badge.target = "_blank";
    badge.rel = "noopener noreferrer";
    badge.setAttribute(
      "aria-label",
      `${item.title} on Rotten Tomatoes: ${label}`
    );
  }
  return badge;
}

function renderCard(item) {
  const li = document.createElement("li");
  li.className = "title-card";

  if (item.mustWatch) {
    const flag = document.createElement("p");
    flag.className = "must-watch-flag";
    const icon = document.createElement("span");
    icon.className = "must-watch-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "!";
    flag.append(icon, "Must-Watch");
    li.appendChild(flag);
  }

  const link = document.createElement("a");
  link.href = imdbUrl(item);
  link.target = "_blank";
  link.rel = "noopener noreferrer";

  const heading = document.createElement("h3");
  heading.textContent = item.title;
  link.appendChild(heading);

  const meta = document.createElement("p");
  meta.className = "meta";
  const bits = [item.year, item.kind === "tv" ? "TV" : "Movie"];
  const seasons = seasonText(item);
  if (seasons) bits.push(seasons);
  meta.textContent = bits.filter(Boolean).join(" · ");

  li.appendChild(link);
  li.appendChild(meta);

  if (item.note) {
    const note = document.createElement("p");
    note.className = "note";
    note.textContent = item.note;
    li.appendChild(note);
  }

  const badges = document.createElement("div");
  badges.className = "badges";

  (item.services || []).forEach((service) => {
    const badge = document.createElement("span");
    badge.className = `badge ${SERVICE_CLASS[service.name] || ""}`.trim();
    badge.textContent = service.seasons
      ? `${service.name} · ${service.seasons}`
      : service.name;
    badges.appendChild(badge);
  });

  if (item.edition) {
    const edition = document.createElement("span");
    edition.className = "badge badge-edition";
    edition.textContent = item.edition;
    badges.appendChild(edition);
  }

  badges.appendChild(renderScoreBadge(item, "critics"));
  badges.appendChild(renderScoreBadge(item, "audience"));

  li.appendChild(badges);

  const imdb = document.createElement("a");
  imdb.className = "imdb-link";
  imdb.href = imdbUrl(item);
  imdb.target = "_blank";
  imdb.rel = "noopener noreferrer";
  imdb.textContent = "View on IMDb";
  li.appendChild(imdb);

  return li;
}

function renderLists() {
  const moviesList = document.getElementById("movies-list");
  const tvList = document.getElementById("tv-list");
  const moviesSection = document.getElementById("movies-section");
  const tvSection = document.getElementById("tv-section");
  const emptyState = document.getElementById("empty-state");
  const movies = visibleTitles()
    .filter((item) => item.kind === "movie")
    .sort(compareTitles);
  const shows = visibleTitles()
    .filter((item) => item.kind === "tv")
    .sort(compareTitles);

  moviesList.replaceChildren(...movies.map(renderCard));
  tvList.replaceChildren(...shows.map(renderCard));

  moviesSection.hidden = movies.length === 0;
  tvSection.hidden = shows.length === 0;
  emptyState.hidden = movies.length + shows.length > 0;

  document.getElementById("movies-count").textContent =
    `${movies.length} title${movies.length === 1 ? "" : "s"}`;
  document.getElementById("tv-count").textContent =
    `${shows.length} title${shows.length === 1 ? "" : "s"}`;
  document.getElementById("result-count").textContent =
    `${movies.length + shows.length} showing`;
}

function renderInterests() {
  const list = document.getElementById("interest-list");
  list.replaceChildren(
    ...state.data.interests.map((interest) => {
      const item = document.createElement("li");
      item.textContent = interest;
      return item;
    })
  );

  const lead = document.getElementById("suggestions-lead");
  if (state.data.interests.length) {
    const last = state.data.interests[state.data.interests.length - 1];
    const head = state.data.interests.slice(0, -1).join(", ");
    const joined = head ? `${head}, or ${last}` : last;
    lead.textContent = `Recommend a movie or series, especially ${joined}.`;
  }
}

function loadProfilePhoto() {
  const slot = document.getElementById("avatar-slot");
  const image = document.getElementById("profile-photo");
  const caption = document.getElementById("avatar-caption");
  const photo = state.data.profilePhoto;

  if (caption && state.data.profileCaption) {
    caption.textContent = state.data.profileCaption;
  }

  if (!photo) {
    slot.hidden = true;
    image.removeAttribute("src");
    return;
  }

  const probe = new Image();
  probe.onload = () => {
    image.src = photo;
    slot.hidden = false;
  };
  probe.onerror = () => {
    slot.hidden = true;
    image.removeAttribute("src");
  };
  probe.src = photo;
}

function githubIssueUrl(title, body) {
  const comments = state.data.comments || {};
  const owner = comments.githubOwner;
  const repo = comments.githubRepo;
  if (!comments.githubRepoReady || !owner || !repo) return "";
  const params = new URLSearchParams({
    title: title || "What should I watch next?",
    body: body || "",
  });
  return `https://github.com/${owner}/${repo}/issues/new?${params.toString()}`;
}

function renderFallbackComments() {
  const root = document.getElementById("comments-root");
  const form = document.createElement("form");
  form.className = "suggestion-form";
  form.innerHTML = `
    <label for="suggestion-title">Title or idea</label>
    <input id="suggestion-title" name="title" maxlength="120" placeholder="e.g. an Australian crime series" />
    <label for="suggestion-body">Why I might like it</label>
    <textarea id="suggestion-body" name="body" maxlength="2000" placeholder="A short recommendation is perfect."></textarea>
    <div class="form-actions">
      <button type="submit">Send suggestion</button>
      <button type="button" id="copy-suggestion">Copy suggestion</button>
    </div>
    <p class="form-status" id="form-status" role="status"></p>
  `;

  const nodes = [form];
  const issueUrl = githubIssueUrl(
    "What should I watch next?",
    "I'd recommend:\n\nWhy I might like it:\n"
  );
  if (issueUrl) {
    const fallback = document.createElement("p");
    fallback.className = "github-fallback";
    const issueLink = document.createElement("a");
    issueLink.href = issueUrl;
    issueLink.target = "_blank";
    issueLink.rel = "noopener noreferrer";
    issueLink.textContent = "Open a GitHub suggestion";
    fallback.append("Prefer GitHub? ", issueLink, ".");
    nodes.push(fallback);
  }

  const status = () => document.getElementById("form-status");
  const readForm = () => {
    const title = form.title.value.trim();
    const body = form.body.value.trim();
    return { title, body };
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const { title, body } = readForm();
    if (!title && !body) {
      status().textContent = "Add a title or a short note first.";
      return;
    }
    const issueTitle = title
      ? `Suggestion: ${title}`
      : "What should I watch next?";
    const issueBody = [
      title ? `Title: ${title}` : "",
      body ? `Why Simon might like it:\n${body}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
    const url = githubIssueUrl(issueTitle, issueBody);
    if (url) {
      window.open(url, "_blank", "noopener,noreferrer");
      status().textContent =
        "A GitHub issue draft opened in a new tab. Submit it there to send the suggestion.";
      return;
    }
    const text = [title, body].filter(Boolean).join("\n\n");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => {
          status().textContent =
            "Thanks — your suggestion is copied and ready to share.";
        },
        () => {
          status().textContent =
            "Thanks — copy the suggestion if you want to keep the text.";
        }
      );
    } else {
      status().textContent =
        "Thanks — copy the suggestion if you want to keep the text.";
    }
  });

  form.querySelector("#copy-suggestion").addEventListener("click", async () => {
    const { title, body } = readForm();
    const text = [title, body].filter(Boolean).join("\n\n");
    if (!text) {
      status().textContent = "Add a title or a short note first.";
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      status().textContent = "Suggestion copied.";
    } catch (error) {
      status().textContent = "Copy failed. You can still select the text and copy it yourself.";
    }
  });

  root.replaceChildren(...nodes);
}

function loadGiscus(config) {
  const root = document.getElementById("comments-root");
  const script = document.createElement("script");
  script.src = "https://giscus.app/client.js";
  script.async = true;
  script.crossOrigin = "anonymous";
  script.setAttribute("data-repo", config.repo);
  script.setAttribute("data-repo-id", config.repoId);
  script.setAttribute("data-category", config.category || "Suggestions");
  script.setAttribute("data-category-id", config.categoryId);
  script.setAttribute("data-mapping", "specific");
  script.setAttribute("data-term", "What should I watch next?");
  script.setAttribute("data-strict", "0");
  script.setAttribute("data-reactions-enabled", "1");
  script.setAttribute("data-emit-metadata", "0");
  script.setAttribute("data-input-position", "top");
  script.setAttribute("data-theme", "light");
  script.setAttribute("data-lang", "en");
  root.replaceChildren(script);
}

function loadUtterances(config) {
  const root = document.getElementById("comments-root");
  const script = document.createElement("script");
  script.src = "https://utteranc.es/client.js";
  script.async = true;
  script.crossOrigin = "anonymous";
  script.setAttribute("repo", config.repo);
  script.setAttribute("issue-term", config.issueTerm || "What should I watch next?");
  script.setAttribute("label", "suggestion");
  script.setAttribute("theme", "github-light");
  root.replaceChildren(script);
}

function renderComments() {
  const comments = state.data.comments || {};
  const giscus = comments.giscus || {};
  const utterances = comments.utterances || {};

  if (giscus.enabled && giscus.repo && giscus.repoId && giscus.categoryId) {
    loadGiscus(giscus);
    return;
  }
  if (utterances.enabled && utterances.repo) {
    loadUtterances(utterances);
    return;
  }
  renderFallbackComments();
}

function bindControls() {
  document.getElementById("search").addEventListener("input", (event) => {
    state.query = event.target.value;
    renderLists();
  });

  document.querySelectorAll(".chip[data-filter]").forEach((chip) => {
    chip.addEventListener("click", () => {
      state.filter = chip.dataset.filter;
      document.querySelectorAll(".chip[data-filter]").forEach((other) => {
        other.classList.toggle("is-active", other === chip);
      });
      renderLists();
    });
  });

  const mustWatchChip = document.getElementById("must-watch-filter");
  mustWatchChip.addEventListener("click", () => {
    state.mustWatchOnly = !state.mustWatchOnly;
    mustWatchChip.classList.toggle("is-active", state.mustWatchOnly);
    mustWatchChip.setAttribute("aria-pressed", state.mustWatchOnly ? "true" : "false");
    renderLists();
  });

  document.querySelectorAll(".sort-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const next = chip.dataset.sort;
      if (next === "rt" && state.sort === "rt") {
        state.rtAsc = !state.rtAsc;
      } else {
        state.sort = next;
        if (next === "rt") state.rtAsc = false;
      }
      document.querySelectorAll(".sort-chip").forEach((other) => {
        other.classList.toggle("is-active", other.dataset.sort === state.sort);
      });
      const rtChip = document.querySelector('.sort-chip[data-sort="rt"]');
      rtChip.textContent = state.sort === "rt" && state.rtAsc
        ? "Rotten Tomatoes (low→high)"
        : "Rotten Tomatoes (high→low)";
      renderLists();
    });
  });
}

async function init() {
  const response = await fetch("library.json");
  if (!response.ok) {
    document.getElementById("empty-state").hidden = false;
    document.getElementById("empty-state").textContent =
      "The library file could not be loaded.";
    return;
  }

  state.data = await response.json();
  document.title = "Simon's Library";
  if (state.data.tagline) {
    document.getElementById("tagline").textContent = state.data.tagline;
  }

  bindControls();
  renderLists();
  renderInterests();
  renderComments();
  loadProfilePhoto();
}

init();
