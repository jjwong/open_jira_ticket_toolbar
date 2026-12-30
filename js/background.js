import {
  escapeOmnibox,
  previewTicketFromItems,
  readStorage,
  submitTicket,
} from "./main.js";

chrome.runtime.onInstalled.addListener(function (details) {
  if (details.reason === "install") {
    chrome.runtime.openOptionsPage();
  }
});

let omniboxItems = null;
let omniboxPreviewId = 0;
let suggestionWrite = Promise.resolve();

function refreshOmniboxItems() {
  return readStorage().then(function (items) {
    omniboxItems = items;
    return items;
  });
}

function suggestionDescription(text, items) {
  const result = previewTicketFromItems(text, "omnibox", items);
  return escapeOmnibox(result.message || "Enter a ticket number");
}

function publishSuggestion(previewId, text, suggest, items) {
  suggestionWrite = suggestionWrite
    .catch(function () {})
    .then(function () {
      if (previewId !== omniboxPreviewId) {
        suggest([]);
        return;
      }

      const description = suggestionDescription(text, items);
      // Chrome paints this input event from the suggestion already stored.
      // suggest() has to run after setDefaultSuggestion is stored, or the
      // visible line stays one keystroke behind.
      return Promise.resolve(
        chrome.omnibox.setDefaultSuggestion({ description: description })
      ).then(
        function () {
          suggest([]);
        },
        function () {
          suggest([]);
        }
      );
    });
}

refreshOmniboxItems();

chrome.storage.onChanged.addListener(function () {
  refreshOmniboxItems();
});

chrome.omnibox.onInputStarted.addListener(function () {
  refreshOmniboxItems();
});

chrome.omnibox.onInputChanged.addListener(function (text, suggest) {
  const previewId = ++omniboxPreviewId;

  if (omniboxItems) {
    publishSuggestion(previewId, text, suggest, omniboxItems);
    refreshOmniboxItems();
    return;
  }

  refreshOmniboxItems().then(function (items) {
    publishSuggestion(previewId, text, suggest, items);
  });
});

chrome.omnibox.onInputEntered.addListener(function (text) {
  submitTicket(text, "omnibox");
});
