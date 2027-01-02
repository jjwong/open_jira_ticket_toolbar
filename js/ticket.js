// Pure ticket logic shared by the popup and the address bar.
// No chrome APIs here, so the specs can import it directly.

const INVALID_MESSAGE = "Invalid ticket entered.";
const SETUP_MESSAGE = "Set up your Jira site first.";

function isBlank(value) {
  return value == null || (typeof value === "string" && value.trim().length === 0);
}

function normalizeDashes(text) {
  return String(text ?? "").replace(/[\u2013\u2014\u2212]/g, "-");
}

function extractBrowseKey(text) {
  const match = String(text).match(/\/browse\/([A-Za-z0-9_]+-\d+)/i);
  return match ? match[1] : null;
}

function displayHost(url) {
  try {
    return new URL(url).host;
  } catch (error) {
    return String(url || "")
      .replace(/^https?:\/\//i, "")
      .replace(/\/.*$/, "");
  }
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function numberOnly(text) {
  const match = text.match(/^[+\-]*(\d+)$/);
  return match ? match[1] : null;
}

function splitTrailingDigits(token) {
  const match = token.match(/^([A-Z][A-Z0-9_]*[^\d])(\d+)$/);
  if (!match) {
    return null;
  }
  return { project: match[1], number: match[2] };
}

function parseWithoutUnderscores(raw) {
  let text = normalizeDashes(raw).trim();
  const browse = extractBrowseKey(text);
  if (browse) {
    text = browse;
  }
  text = text.replace(/_/g, " ").replace(/\s+/g, " ").trim().toUpperCase();
  if (!text) {
    return null;
  }

  const onlyNumber = numberOnly(text);
  if (onlyNumber) {
    return { kind: "number", number: onlyNumber };
  }

  const dash = text.match(/([A-Z][A-Z0-9]*)\s*-\s*(\d+)/);
  if (dash) {
    return { kind: "key", project: dash[1], number: dash[2] };
  }

  const space = text.match(/([A-Z][A-Z0-9]*)\s+(\d+)/);
  if (space) {
    return { kind: "key", project: space[1], number: space[2] };
  }

  const tokens = text.split(" ").filter(Boolean);
  for (let index = tokens.length - 1; index >= 0; index -= 1) {
    const split = splitTrailingDigits(tokens[index]);
    if (split && !split.project.endsWith("_")) {
      return { kind: "key", project: split.project, number: split.number };
    }
  }

  const leading = text.match(/^(\d+)/);
  if (leading) {
    return { kind: "number", number: leading[1] };
  }

  return null;
}

function findConfiguredTicket(text, projects) {
  const names = [...new Set(projects.map((project) => project.project))].sort(
    (left, right) => right.length - left.length
  );

  for (const project of names) {
    const escaped = escapeRegExp(project);
    const boundary = `(?:^|[^A-Z0-9])${escaped}`;
    const patterns = [
      new RegExp(`${boundary}\\s*-\\s*(\\d+)`, "i"),
      new RegExp(`${boundary}\\s+(\\d+)`, "i"),
      new RegExp(`${boundary}_(\\d+)(?=$|[^0-9A-Z-])`, "i"),
      new RegExp(`${boundary}(\\d+)(?=$|[^0-9])`, "i"),
    ];
    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        return { kind: "key", project, number: match[1] };
      }
    }
  }

  return null;
}

function parseLiteralUnderscoreKey(text) {
  const dash = text.match(/([A-Z][A-Z0-9_]*)\s*-\s*(\d+)/);
  if (dash) {
    if (dash[1].endsWith("_")) {
      return null;
    }
    return { kind: "key", project: dash[1], number: dash[2] };
  }

  const space = text.match(/([A-Z][A-Z0-9_]*)\s+(\d+)/);
  if (space) {
    if (space[1].endsWith("_")) {
      return null;
    }
    return { kind: "key", project: space[1], number: space[2] };
  }

  const tokens = text.split(" ").filter(Boolean);
  for (let index = tokens.length - 1; index >= 0; index -= 1) {
    const split = splitTrailingDigits(tokens[index]);
    if (!split) {
      continue;
    }
    if (split.project.endsWith("_")) {
      return null;
    }
    return { kind: "key", project: split.project, number: split.number };
  }

  const leading = text.match(/^(\d+)/);
  if (leading) {
    return { kind: "number", number: leading[1] };
  }

  return null;
}

function parseWithUnderscores(raw, projects) {
  let text = normalizeDashes(raw).trim();
  const browse = extractBrowseKey(text);
  if (browse) {
    text = browse;
  }
  text = text.replace(/\s+/g, " ").trim().toUpperCase();
  if (!text) {
    return null;
  }

  const onlyNumber = numberOnly(text);
  if (onlyNumber) {
    return { kind: "number", number: onlyNumber };
  }

  const configured = findConfiguredTicket(text, projects);
  if (configured) {
    return configured;
  }

  return parseLiteralUnderscoreKey(text);
}

function getProjectSlotConfig(items, tracker) {
  const slot = Number(tracker) || 1;

  if (slot === 2) {
    return { url: items.useSecondaryURL, project: items.useSecondaryProject };
  }
  if (slot === 3) {
    return { url: items.useURL3, project: items.useProject3 };
  }
  if (slot === 4) {
    return { url: items.useURL4, project: items.useProject4 };
  }
  if (slot === 5) {
    return { url: items.useURL5, project: items.useProject5 };
  }

  return { url: items.useURL, project: items.useDefaultProject };
}

function isProjectSlotConfigured(items, tracker) {
  const slotConfig = getProjectSlotConfig(items, tracker);
  return !isBlank(slotConfig.url) && !isBlank(slotConfig.project);
}

function getConfiguredProjectSlots(items) {
  const configuredSlots = [];
  for (let slot = 1; slot <= 5; slot += 1) {
    if (isProjectSlotConfigured(items, slot)) {
      configuredSlots.push(slot);
    }
  }
  return configuredSlots;
}

function getNextConfiguredProjectSlot(items, currentTracker) {
  const configuredSlots = getConfiguredProjectSlots(items);
  if (configuredSlots.length === 0) {
    return 1;
  }

  const currentSlot = Number(currentTracker) || 1;
  const currentIndex = configuredSlots.indexOf(currentSlot);
  if (currentIndex === -1) {
    return configuredSlots[0];
  }

  return configuredSlots[(currentIndex + 1) % configuredSlots.length];
}

function contextFromStorage(items) {
  const source = items || {};
  const projects = [];

  for (let slot = 1; slot <= 5; slot += 1) {
    const config = getProjectSlotConfig(source, slot);
    if (!isBlank(config.url) && !isBlank(config.project)) {
      projects.push({
        slot,
        url: String(config.url).replace(/\/+$/, ""),
        project: String(config.project).trim().toUpperCase(),
      });
    }
  }

  const tracker = Number(source.useProjectTracker) || 1;
  const selected = projects.find((project) => project.slot === tracker) || projects[0] || null;

  return {
    allowUnderscores: source.useAllowUnderscores === true,
    projects,
    selected,
  };
}

function resolveTicket(raw, context) {
  const safeContext = context || { projects: [], selected: null, allowUnderscores: false };

  if (!safeContext.projects || safeContext.projects.length === 0 || !safeContext.selected) {
    return {
      status: "setup",
      ticket: null,
      url: null,
      host: null,
      message: SETUP_MESSAGE,
    };
  }

  if (!String(raw ?? "").trim()) {
    return {
      status: "empty",
      ticket: null,
      url: null,
      host: null,
      message: "",
    };
  }

  const parsed = safeContext.allowUnderscores
    ? parseWithUnderscores(raw, safeContext.projects)
    : parseWithoutUnderscores(raw);

  if (!parsed) {
    return {
      status: "invalid",
      ticket: null,
      url: null,
      host: null,
      message: INVALID_MESSAGE,
    };
  }

  const project =
    parsed.kind === "number" ? safeContext.selected.project : parsed.project;
  const ticket = `${project}-${parsed.number}`;
  const owner = safeContext.projects.find((entry) => entry.project === project);
  const site = owner || safeContext.selected;
  const host = displayHost(site.url);

  return {
    status: "ok",
    ticket,
    url: site.url,
    host,
    project,
    message: `Open ${ticket} on ${host}`,
  };
}

function resolveForPopup(text, context) {
  return resolveTicket(text, context);
}

function resolveForAddressBar(text, context) {
  // Raw omnibox text. Encoding here would turn "STACK 123" into the wrong ticket.
  return resolveTicket(text, context);
}

function formTicketURL(url, ticket) {
  const base = String(url || "").replace(/\/+$/, "");
  return `${base}/browse/${encodeURIComponent(ticket)}`;
}

function historyEntries(raw) {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw
    .map((entry) => {
      if (typeof entry === "string" && entry.trim()) {
        return { ticket: entry, url: null };
      }
      if (entry && typeof entry.ticket === "string" && entry.ticket.trim()) {
        return { ticket: entry.ticket, url: entry.url || null };
      }
      return null;
    })
    .filter(Boolean);
}

function rememberTicket(history, ticket, url) {
  const entries = historyEntries(history).filter((entry) => entry.ticket !== ticket);
  entries.unshift({ ticket, url });
  return entries.slice(0, 10);
}

function historyHref(entry, fallbackUrl) {
  return formTicketURL(entry.url || fallbackUrl, entry.ticket);
}

function validateProjectKey(raw, allowUnderscores) {
  const key = String(raw || "").trim().toUpperCase();
  if (!key) {
    return { ok: false, reason: "blank", key: "" };
  }
  if (/^\d/.test(key)) {
    return { ok: false, reason: "invalid", key };
  }
  if (key.includes("_") && !allowUnderscores) {
    return { ok: false, reason: "underscore", key };
  }
  const pattern = allowUnderscores ? /^[A-Z][A-Z0-9_]*[A-Z0-9]$/ : /^[A-Z][A-Z0-9]*$/;
  if (key.length === 1 && /^[A-Z]$/.test(key)) {
    return { ok: true, key };
  }
  if (!pattern.test(key)) {
    return { ok: false, reason: "invalid", key };
  }
  return { ok: true, key };
}

const CLOUD_JIRA_HOST = /(^|\.)(atlassian\.net|atlassian\.com|jira\.com)$/i;

const JIRA_APP_PATH_MARKERS = [
  "/browse/",
  "/projects/",
  "/issues/",
  "/secure/",
  "/plugins/",
  "/servicedesk/",
  "/rest/",
  "/login.jsp",
  "/default.jsp",
  "/jira/software",
  "/jira/core",
  "/jira/your-work",
  "/jira/people",
  "/jira/settings",
  "/jira/dashboards",
  "/jira/plans",
  "/jira/polaris",
  "/jira/servicedesk",
];

function withJiraScheme(text) {
  if (/^https?:\/\//i.test(text)) {
    return text;
  }
  if (/^\/\//.test(text)) {
    return "https:" + text;
  }
  if (
    /^[a-z0-9.-]+(?::\d+)?(?:[/?#].*)?$/i.test(text) &&
    (text.includes(".") || /^localhost(?::\d+)?(?:[/?#].*)?$/i.test(text))
  ) {
    return "https://" + text;
  }
  return null;
}

function jiraAppPathIndex(pathname, hostname) {
  const path = pathname.toLowerCase();
  let index = -1;

  JIRA_APP_PATH_MARKERS.forEach(function (marker) {
    const found = path.indexOf(marker);
    if (found !== -1 && (index === -1 || found < index)) {
      index = found;
    }
  });

  if (CLOUD_JIRA_HOST.test(hostname)) {
    const cloudApp = path.search(/\/jira(?:\/|$)/);
    if (cloudApp !== -1 && (index === -1 || cloudApp < index)) {
      index = cloudApp;
    }
  }

  return index;
}

function projectFromJiraLocation(pathname, search) {
  const path = String(pathname || "");
  const patterns = [
    /\/browse\/([A-Za-z][A-Za-z0-9_]*)-\d+/i,
    /\/issues\/([A-Za-z][A-Za-z0-9_]*)-\d+/i,
    /\/projects\/([A-Za-z][A-Za-z0-9_]*)(?:\/|$)/i,
    /\/servicedesk\/projects\/([A-Za-z][A-Za-z0-9_]*)(?:\/|$)/i,
  ];

  for (let i = 0; i < patterns.length; i++) {
    const match = path.match(patterns[i]);
    if (match) {
      return match[1].toUpperCase();
    }
  }

  const selected = String(search || "").match(
    /[?&]selectedIssue=([A-Za-z][A-Za-z0-9_]*)-\d+/i
  );
  return selected ? selected[1].toUpperCase() : null;
}

function normalizeJiraSiteInput(raw) {
  const text = String(raw || "").trim();
  if (!text) {
    return null;
  }

  const withScheme = withJiraScheme(text);
  if (!withScheme) {
    return null;
  }

  let parsed;
  try {
    parsed = new URL(withScheme);
  } catch (error) {
    return null;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return null;
  }
  if (!parsed.hostname) {
    return null;
  }

  const markerIndex = jiraAppPathIndex(parsed.pathname, parsed.hostname);
  let basePath =
    markerIndex === -1 ? parsed.pathname : parsed.pathname.slice(0, markerIndex);
  basePath = basePath.replace(/\/+$/, "");
  if (basePath === "/") {
    basePath = "";
  }

  return {
    url: parsed.origin + basePath,
    project: projectFromJiraLocation(parsed.pathname, parsed.search),
  };
}

function parseTicketUrl(raw) {
  const parsed = normalizeJiraSiteInput(raw);
  if (!parsed || !parsed.project) {
    return null;
  }
  return parsed;
}

export {
  INVALID_MESSAGE,
  SETUP_MESSAGE,
  isBlank,
  displayHost,
  getProjectSlotConfig,
  isProjectSlotConfigured,
  getConfiguredProjectSlots,
  getNextConfiguredProjectSlot,
  contextFromStorage,
  resolveTicket,
  resolveForPopup,
  resolveForAddressBar,
  formTicketURL,
  historyEntries,
  rememberTicket,
  historyHref,
  validateProjectKey,
  normalizeJiraSiteInput,
  parseTicketUrl,
};
