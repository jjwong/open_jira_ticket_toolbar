import {
  contextFromStorage,
  formTicketURL,
  getConfiguredProjectSlots,
  getNextConfiguredProjectSlot,
  getProjectSlotConfig,
  historyEntries,
  historyHref,
  isBlank,
  isProjectSlotConfigured,
  rememberTicket,
  resolveForAddressBar,
  resolveForPopup,
  resolveTicket,
} from "./ticket.js";

const STORAGE_DEFAULTS = {
  useURL: "",
  useDefaultProject: "",
  useSecondaryURL: "",
  useSecondaryProject: "",
  useURL3: "",
  useProject3: "",
  useURL4: "",
  useProject4: "",
  useURL5: "",
  useProject5: "",
  useProjectTracker: 1,
  useAllowUnderscores: false,
  userHistory: [],
  userUsage: 0,
};

function readStorage() {
  return new Promise(function (resolve) {
    chrome.storage.sync.get(STORAGE_DEFAULTS, function (items) {
      resolve(items);
    });
  });
}

function writeStorage(values) {
  return new Promise(function (resolve) {
    chrome.storage.sync.set(values, function () {
      resolve();
    });
  });
}

function localizeResult(result) {
  if (!result || typeof chrome === "undefined" || !chrome.i18n) {
    return result;
  }

  if (result.status === "invalid") {
    const message = chrome.i18n.getMessage("errorInvalid");
    if (message) {
      result.message = message;
    }
  } else if (result.status === "setup") {
    const message = chrome.i18n.getMessage("setupFirst");
    if (message) {
      result.message = message;
    }
  } else if (result.status === "ok") {
    const message = chrome.i18n.getMessage("previewOpen", [result.ticket, result.host]);
    if (message) {
      result.message = message;
    }
  }

  return result;
}

function previewTicketFromItems(text, source, items) {
  const context = contextFromStorage(items);
  const result =
    source === "omnibox"
      ? resolveForAddressBar(text, context)
      : resolveForPopup(text, context);
  return localizeResult(result);
}

async function previewTicket(text, source) {
  const items = await readStorage();
  return previewTicketFromItems(text, source, items);
}

async function submitTicket(text, source) {
  const items = await readStorage();
  const context = contextFromStorage(items);
  const result =
    source === "omnibox"
      ? resolveForAddressBar(text, context)
      : resolveForPopup(text, context);
  localizeResult(result);

  if (result.status === "setup") {
    chrome.runtime.openOptionsPage();
    return result;
  }

  if (result.status !== "ok") {
    return result;
  }

  const nextHistory = rememberTicket(items.userHistory, result.ticket, result.url);
  await writeStorage({
    userHistory: nextHistory,
    userUsage: (Number(items.userUsage) || 0) + 1,
  });
  chrome.tabs.create({ url: formTicketURL(result.url, result.ticket) });
  return result;
}

function escapeOmnibox(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export {
  STORAGE_DEFAULTS,
  contextFromStorage,
  escapeOmnibox,
  formTicketURL,
  getConfiguredProjectSlots,
  getNextConfiguredProjectSlot,
  getProjectSlotConfig,
  historyEntries,
  historyHref,
  isBlank,
  isProjectSlotConfigured,
  previewTicket,
  previewTicketFromItems,
  readStorage,
  rememberTicket,
  resolveTicket,
  submitTicket,
};
