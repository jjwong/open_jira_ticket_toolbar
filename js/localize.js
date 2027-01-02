const localize = () => {
  document.querySelectorAll("[data-locale]").forEach((elem) => {
    const message = chrome.i18n.getMessage(elem.dataset.locale);
    if (message) {
      elem.innerText = message;
    }
  });
};

document.addEventListener("DOMContentLoaded", localize);
