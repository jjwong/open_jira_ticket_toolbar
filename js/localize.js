const localize = () => {
  document.querySelectorAll("[data-locale]").forEach((elem) => {
    const message = chrome.i18n.getMessage(elem.dataset.locale);
    if (message) {
      elem.innerText = message;
    }
  });
  document.querySelectorAll("[data-locale-placeholder]").forEach((elem) => {
    const message = chrome.i18n.getMessage(elem.dataset.localePlaceholder);
    if (message) {
      elem.setAttribute("placeholder", message);
    }
  });
};

document.addEventListener("DOMContentLoaded", localize);
