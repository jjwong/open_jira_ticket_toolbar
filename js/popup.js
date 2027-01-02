import {
  getProjectSlotConfig,
  getConfiguredProjectSlots,
  getNextConfiguredProjectSlot,
  historyEntries,
  historyHref,
  previewTicket,
  submitTicket,
} from "./main.js";
import {
  escapeHtml,
  normalizeWorldClockLocations,
} from "./worldClock.js";
import {
  formatQuarterStatus,
  formatQuarterTitle,
  getQuarterProgress,
} from "./fiscalQuarter.js";

/*eslint-env es6*/
const form = document.getElementById("ticket-form");
const inputTicket = document.getElementById("ticket");
const statusMessage = document.getElementById("status");
const ticketPreview = document.getElementById("ticket-preview");
const ERROR_INVALID = "INVALID";
const ERROR_NO_DEFAULT_SET = "NO_DEFAULT";
const ERROR_MISSING = "MISSING";

async function handleFormSubmit(event) {
  event.preventDefault();
  const result = await submitTicket(inputTicket.value, "popup");
  showPreview(result);
  if (result.status === "ok") {
    clearHistory();
    retrieveHistory();
    maybeShowReviewPrompt();
  }
}

function showPreview(result) {
  if (!ticketPreview) {
    return;
  }
  if (!result || result.status === "empty" || (!inputTicket.value.trim() && result.status !== "setup")) {
    ticketPreview.hidden = true;
    ticketPreview.textContent = "";
    return;
  }
  ticketPreview.hidden = false;
  ticketPreview.textContent = result.message;
  ticketPreview.className =
    result.status === "ok" ? "ticket-preview" : "ticket-preview error";
}

async function updatePreview() {
  const result = await previewTicket(inputTicket.value, "popup");
  showPreview(result);
}

function displayError(error_type) {
  if (error_type === ERROR_INVALID) {
    showStatusMessage(chrome.i18n.getMessage("errorInvalid"));
  } else if (error_type === ERROR_MISSING) {
    showStatusMessage(chrome.i18n.getMessage("errorMissingTicket"));
  } else if (error_type === ERROR_NO_DEFAULT_SET) {
    showStatusMessage(chrome.i18n.getMessage("errorMissingDefault"));
  } else {
    showStatusMessage(chrome.i18n.getMessage("errorUnknown"));
  }

  // Prevent from searching invalid tickets
  throw "invalid";
}

function displayProjectTicket(tracker) {
  chrome.storage.sync.get(function (items) {
    let display = document.getElementById("toggleProject");
    const configuredSlots = getConfiguredProjectSlots(items);
    let selectedTracker = Number(tracker) || 1;
    let slotConfig = getProjectSlotConfig(items, selectedTracker);

    if (display === null) {
      console.log("ERROR: Unable to find display ticket.");
      displayError(ERROR_MISSING);
    }

    display.disabled = configuredSlots.length < 2;

    if (isEmpty(slotConfig.url) || isEmpty(slotConfig.project)) {
      selectedTracker = configuredSlots[0] || 1;
      slotConfig = getProjectSlotConfig(items, selectedTracker);
      chrome.storage.sync.set({ useProjectTracker: selectedTracker }, function () {});
    }

    if (isEmpty(slotConfig.project)) {
      updatePreview();
    } else {
      display.innerText = slotConfig.project;
      display.className =
        selectedTracker === 1
          ? "glow-on-hover primary-project"
          : "glow-on-hover secondary-project";
      loadButtonColors();
      let inputBox = document.getElementById("ticket");
      inputBox.placeholder = chrome.i18n.getMessage("enterTicketID");
    }
  }); //end sync
} //end displayProjectTicket

async function retrieveHistory() {
  // Set default useHistory if undefined
  chrome.storage.sync.get(
    {
      userHistory: [],
      useURL: "default",
      useDefaultProject: "",
      useSecondaryURL: "",
      useSecondaryProject: "",
      useURL3: "",
      useProject3: "",
      useURL4: "",
      useProject4: "",
      useURL5: "",
      useProject5: "",
      favoritesList: [],
      useProjectTracker: 1,
    },
    function (items) {
      let slotConfig = getProjectSlotConfig(items, items.useProjectTracker);
      let userHostURL = isEmpty(slotConfig.url) ? items.useURL : slotConfig.url;

      buildHistoryList(userHostURL, historyEntries(items.userHistory));
    }
  ); //end get sync
} //end retrieveHistory

function showStatusMessage(str) {
  setStatusMessage(str);
  setTimeout(function () {
    clearStatusMessage();
  }, 5000);
}

function setStatusMessage(str) {
  statusMessage.textContent = str;
  statusMessage.hidden = false;
}

function clearStatusMessage() {
  statusMessage.hidden = true;
  statusMessage.textContent = "";
}

function buildHistoryList(userHostURL, entries) {
  let historyList = document.getElementById("historyList");
  let r = 1;

  let rows = entries.map((entry) => {
    let ticketURL = historyHref(entry, userHostURL);
    let li = document.createElement("li");
    let a = document.createElement("a");
    a.setAttribute("href", ticketURL);
    a.target = "_blank";
    a.textContent = entry.ticket;
    li.appendChild(a);
    li.setAttribute("tabindex", r);
    r++;
    return li;
  });

  historyList.append(...rows);
}

function clearHistory() {
  let historyList = document.getElementById("historyList");

  while (historyList.firstChild) {
    historyList.removeChild(historyList.lastChild);
  }
}

window.addEventListener("load", function () {
  window.addEventListener("submit", handleFormSubmit);
  inputTicket.addEventListener("input", updatePreview);
  initDisplayProject();
  toggleProject();
  retrieveHistory();
  checkWorldClock();
  checkWorkHours();
  checkFiscalQuarter();
  checkHistoryPreference();
  checkOptionsLinkPreference();
  initOptionsLink();
  loadButtonColors();
  updatePreview();
  maybeShowReviewPrompt();
  initReviewPrompt();
}); //load eventlistener end

function storeReviewUrl() {
  const isEdge = navigator.userAgent.includes("Edg");
  const isOpera =
    navigator.userAgent.includes("OPR") || navigator.userAgent.includes("Opera");
  if (isEdge) {
    return "https://microsoftedge.microsoft.com/addons/detail/open-jira-ticket/mcgalgcbedknfbohhhnngnbofngoifkm";
  }
  if (isOpera) {
    return "https://addons.opera.com/en/extensions/details/open-jira-ticket/";
  }
  return "https://chromewebstore.google.com/detail/open-jira-ticket/blblhnpjhhjdbgbcgmmldohpalmbedci/reviews";
}

function maybeShowReviewPrompt() {
  const prompt = document.getElementById("review-prompt");
  if (!prompt) {
    return;
  }
  chrome.storage.sync.get(
    { userUsage: 0, reviewPromptDismissed: false },
    function (items) {
      const shouldShow =
        Number(items.userUsage) >= 25 && items.reviewPromptDismissed !== true;
      prompt.hidden = !shouldShow;
    }
  );
}

function initReviewPrompt() {
  const link = document.getElementById("review-link");
  const dismiss = document.getElementById("review-dismiss");
  if (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      chrome.tabs.create({ url: storeReviewUrl() });
    });
  }
  if (dismiss) {
    dismiss.addEventListener("click", function () {
      chrome.storage.sync.set({ reviewPromptDismissed: true }, function () {
        document.getElementById("review-prompt").hidden = true;
      });
    });
  }
}

// Add keyboard arrow support
var ul = document.getElementById("historyList");
var liSelected;
var index = -1;
var next;

document.addEventListener(
  "keydown",
  function (event) {
    var len = ul.getElementsByTagName("li").length - 1;

    //down key
    if (event.which === 40) {
      index++;

      if (liSelected) {
        removeClass(liSelected, "selected");
        next = ul.getElementsByTagName("li")[index];

        if (typeof next !== undefined && index <= len) {
          liSelected = next;
        } else {
          index = 0;
          liSelected = ul.getElementsByTagName("li")[0];
        }
        addClass(liSelected, "selected");
      } else {
        index = 0;

        liSelected = ul.getElementsByTagName("li")[0];
        addClass(liSelected, "selected");
      }
      //up key
    } else if (event.which === 38) {
      if (liSelected) {
        removeClass(liSelected, "selected");
        index--;
        next = ul.getElementsByTagName("li")[index];
        if (typeof next !== undefined && index >= 0) {
          liSelected = next;
        } else {
          index = len;
          liSelected = ul.getElementsByTagName("li")[len];
        }
        addClass(liSelected, "selected");
      } else {
        index = 0;
        liSelected = ul.getElementsByTagName("li")[len];
        addClass(liSelected, "selected");
      }
      // tabbing doubles the focus, removing selected since tab works natively okay.
    } else if (event.keyCode == 9 || (event.shiftKey && event.keyCode == 9)) {
      if (document.querySelector(".selected") !== null) {
        removeClass(liSelected, "selected");
        index = 0;
      }
    }
  },
  false
);

function removeClass(el, className) {
  if (el.classList) {
    el.classList.remove(className);
  } else {
    el.className = el.className.replace(
      new RegExp("(^|\\b)" + className.split(" ").join("|") + "(\\b|$)", "gi"),
      " "
    );
  }
}

function addClass(el, className) {
  if (el.classList) {
    el.classList.add(className);
  } else {
    el.className += " " + className;
  }
  document.querySelector(".selected > a").focus();
}

function renderWorldClocks(locations) {
  const container = document.getElementById("clock-container");
  if (!container) {
    return;
  }

  container.innerHTML = "";
  locations.forEach(function (location) {
    const clock = document.createElement("div");
    clock.className = "clock";
    clock.setAttribute("data-timezone", location.timezone);
    clock.setAttribute("data-location", location.id);
    const flagPrefix = location.flag ? escapeHtml(location.flag) + " " : "";
    clock.innerHTML =
      flagPrefix +
      escapeHtml(location.label) +
      ' - <span></span><span class="work-indicator" style="display: none;">🏢</span><span class="off-hours-indicator" style="display: none;">😴</span>';
    container.appendChild(clock);
  });
}

function searchClocks() {
  document.querySelectorAll(".clock").forEach((item) => {
    const timezone = {
      locale: item.getAttribute("data-timezone"),
    };

    item.querySelector("span").innerHTML = calculateTime(timezone.locale);
  });
  
  // Update work hours indicators after updating times
  chrome.storage.sync.get(function (items) {
    if (items.useWorkHours && items.useWorldClock) {
      updateWorkHoursIndicators(items.workHoursSettings, items.workingDays);
    }
  });
}

function checkWorldClock() {
  chrome.storage.sync.get(function (items) {
    const WORLD_CLOCK = items.useWorldClock;

    if (WORLD_CLOCK) {
      renderWorldClocks(normalizeWorldClockLocations(items.worldClockLocations));
      searchClocks();
      document.getElementById("clock-container").hidden = false;
    }

    // showTimezonesInConsole();
  }); //end get sync
} //end checkWorldClock

function checkWorkHours() {
  chrome.storage.sync.get(function (items) {
    const WORK_HOURS = items.useWorkHours;
    const WORLD_CLOCK = items.useWorldClock;

    if (WORK_HOURS && WORLD_CLOCK) {
      updateWorkHoursIndicators(items.workHoursSettings, items.workingDays);
    }
  }); //end get sync
} //end checkWorkHours

function getSupportedTimezones() {
  return Intl.supportedValuesOf("timeZone");
}

// get timing based on supported timezones
function calculateTime(timezone) {
  let date = new Date();
  let localizedTime = date.toLocaleString("en-US", {
    timeZone: `${timezone}`,
    hour: "2-digit",
    minute: "2-digit",
  });
  // console.log(localizedTime);
  return localizedTime;
}

// Check if current time is within work hours for a given timezone
function isWithinWorkHours(timezone, workHoursSettings, location, workingDays) {
  if (!workHoursSettings || !workHoursSettings[location]) {
    return false;
  }

  const now = new Date();
  const timeInTimezone = new Date(now.toLocaleString("en-US", { timeZone: timezone }));
  
  // Check if it's a working day
  if (workingDays) {
    const dayOfWeek = timeInTimezone.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const currentDay = dayNames[dayOfWeek];
    
    if (!workingDays[currentDay]) {
      return false; // Not a working day
    }
  }
  
  // Convert work hours to minutes for easier comparison
  const startTime = workHoursSettings[location].start;
  const endTime = workHoursSettings[location].end;
  
  const startMinutes = parseInt(startTime.split(':')[0]) * 60 + parseInt(startTime.split(':')[1]);
  const endMinutes = parseInt(endTime.split(':')[0]) * 60 + parseInt(endTime.split(':')[1]);
  const currentMinutes = timeInTimezone.getHours() * 60 + timeInTimezone.getMinutes();
  
  // Handle overnight shifts (e.g., 22:00 to 06:00)
  if (startMinutes > endMinutes) {
    return currentMinutes >= startMinutes || currentMinutes <= endMinutes;
  } else {
    return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
  }
}

// Update work hours indicators for all clocks
function updateWorkHoursIndicators(workHoursSettings, workingDays) {
  document.querySelectorAll(".clock").forEach((clockElement) => {
    const timezone = clockElement.getAttribute("data-timezone");
    const location = clockElement.getAttribute("data-location");
    const workIndicator = clockElement.querySelector(".work-indicator");
    const offHoursIndicator = clockElement.querySelector(".off-hours-indicator");
    
    const isWorking = isWithinWorkHours(timezone, workHoursSettings, location, workingDays);
    
    if (workIndicator) {
      workIndicator.style.display = isWorking ? "inline" : "none";
    }
    
    if (offHoursIndicator) {
      offHoursIndicator.style.display = isWorking ? "none" : "inline";
    }
  });
}

// Reference function to get all support time zones
function showTimezonesInConsole() {
  const timezonesArray = getSupportedTimezones();

  let date = new Date();
  timezonesArray.forEach((timeZone) => {
    let strTime = date.toLocaleString("en-US", { timeZone: `${timeZone}` });
    console.log(timeZone, strTime);
  });
}

function setFiscalQuarter() {
  const progress = getQuarterProgress(new Date());
  document.getElementById("quarterTitle").textContent =
    formatQuarterTitle(progress);
  document.getElementById("quarterStatus").textContent =
    formatQuarterStatus(progress);
  document.getElementById("quarterProgressFill").style.width =
    progress.percent + "%";
}

function checkFiscalQuarter() {
  chrome.storage.sync.get(function (items) {
    const FISCAL_QUARTER = items.useFiscalQuarter;

    if (FISCAL_QUARTER) {
      setFiscalQuarter();
      document.getElementById("quarter-container").hidden = false;
    }
  }); //end get sync
} //end checkFiscalQuarter

function checkHistoryPreference() {
  chrome.storage.sync.get(function (items) {
    const HISTORY_PREFERENCE = items.useHistoryPreference;
    // console.log(HISTORY_PREFERENCE);

    // For existing users, history will be undefined, and we want it to show up by default.
    // This will go away once they save options. This shouldn't occur for new users.
    if (HISTORY_PREFERENCE == true || HISTORY_PREFERENCE == undefined) {
      document.getElementById("previousSearches").hidden = false;
    } else {
      document.getElementById("previousSearches").hidden = true;
    }
  }); //end get sync
} //end checkHistoryPreference

// support multi projects
function toggleProject() {
  document
    .getElementById("toggleProject")
    .addEventListener("click", handleProject);
}

function handleProject() {
  chrome.storage.sync.get(
    {
      useProjectTracker: 1,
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
    },
    function (result) {
      const configuredSlots = getConfiguredProjectSlots(result);
      const currentTracker = Number(result.useProjectTracker) || 1;
      const currentSlot = getProjectSlotConfig(result, currentTracker);

      if (configuredSlots.length < 2) {
        displayProjectTicket(1);
        clearHistory();
        retrieveHistory();
        console.log("Need at least two configured projects to toggle.");
      } else {
        const nextTracker = getNextConfiguredProjectSlot(
          result,
          currentTracker
        );
        const nextSlot = getProjectSlotConfig(result, nextTracker);

        chrome.storage.sync.set({ useProjectTracker: nextTracker }, function () {});
        displayProjectTicket(nextTracker);

        clearHistory();
        retrieveHistory();
        updatePreview();
      }
    }
  ); //end get sync
}

function initDisplayProject() {
  chrome.storage.sync.get({ useProjectTracker: 1 }, function (result) {
    displayProjectTicket(result.useProjectTracker);
  }); //end get sync
}

function isEmpty(value) {
  return (
    value == null || (typeof value === "string" && value.trim().length === 0)
  );
}

function checkOptionsLinkPreference() {
  chrome.storage.sync.get(function (items) {
    const OPTIONS_LINK_PREFERENCE = items.useOptionsLink;
    // console.log(OPTIONS_LINK_PREFERENCE);

    // For existing users, options link will be undefined, and we want it to show up by default.
    // This will go away once they save options. This shouldn't occur for new users.
    if (OPTIONS_LINK_PREFERENCE == true || OPTIONS_LINK_PREFERENCE == undefined) {
      document.getElementById("options-link-container").hidden = false;
    } else {
      document.getElementById("options-link-container").hidden = true;
    }
  }); //end get sync
} //end checkOptionsLinkPreference

function initOptionsLink() {
  // Add click event listener to open options page
  const optionsLink = document.getElementById("options-link");
  if (optionsLink) {
    optionsLink.addEventListener("click", function(event) {
      event.preventDefault();
      chrome.runtime.openOptionsPage();
    });
  }
}

function loadButtonColors() {
  chrome.storage.sync.get(
    {
      usePrimaryProjectColor: "#ffffff",
      useSecondaryProjectColor: "#2c3e50",
      usePrimaryProjectTextColor: "#000000",
      useSecondaryProjectTextColor: "#ffffff",
    },
    function (items) {
      document.documentElement.style.setProperty('--primary-project-color', items.usePrimaryProjectColor);
      document.documentElement.style.setProperty('--secondary-project-color', items.useSecondaryProjectColor);
      document.documentElement.style.setProperty('--primary-project-text-color', items.usePrimaryProjectTextColor);
      document.documentElement.style.setProperty('--secondary-project-text-color', items.useSecondaryProjectTextColor);
      
      // Debug logging
      console.log('Loaded button colors:', {
        primaryColor: items.usePrimaryProjectColor,
        secondaryColor: items.useSecondaryProjectColor,
        primaryTextColor: items.usePrimaryProjectTextColor,
        secondaryTextColor: items.useSecondaryProjectTextColor
      });
    }
  );
}
