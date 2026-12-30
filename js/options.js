import { parseTicketUrl, validateProjectKey } from "./ticket.js";

const OPTIONS_NEED_URL = "OPTIONS_NEED_URL";
const OPTIONS_NEED_HTTP = "OPTIONS_NEED_HTTP";
const OPTIONS_NEED_KEY = "OPTIONS_NEED_KEY";
const OPTIONS_NEED_UNDERSCORE = "OPTIONS_NEED_UNDERSCORE";
const MAX_JIRA_CONFIGS = 5;
const PROJECT_SLOTS = [
  {
    index: 1,
    urlKey: "useURL",
    projectKey: "useDefaultProject",
    urlInput: "inputURL",
    projectInput: "inputDefaultProject",
    previewId: "ticketPreview",
    errorId: "badOptions",
  },
  {
    index: 2,
    urlKey: "useSecondaryURL",
    projectKey: "useSecondaryProject",
    urlInput: "inputSecondaryURL",
    projectInput: "inputSecondaryProject",
    previewId: "ticketSecondaryPreview",
    errorId: "badSecondaryOptions",
  },
  {
    index: 3,
    urlKey: "useURL3",
    projectKey: "useProject3",
    urlInput: "inputURL3",
    projectInput: "inputProject3",
    previewId: "ticketPreview3",
    errorId: "badOptions3",
    sectionId: "extraConfig3",
  },
  {
    index: 4,
    urlKey: "useURL4",
    projectKey: "useProject4",
    urlInput: "inputURL4",
    projectInput: "inputProject4",
    previewId: "ticketPreview4",
    errorId: "badOptions4",
    sectionId: "extraConfig4",
  },
  {
    index: 5,
    urlKey: "useURL5",
    projectKey: "useProject5",
    urlInput: "inputURL5",
    projectInput: "inputProject5",
    previewId: "ticketPreview5",
    errorId: "badOptions5",
    sectionId: "extraConfig5",
  },
];
const RANKS = [
  "Explorer",
  "JIRA Opener",
  "Agile Apprentice",
  "Scrum Scout",
  "Fastest JIRA Finder",
  "Agile Adept",
  "Keyboard Pro",
  "Sprint Strategist",
  "Agile Master",
  "Supreme Agile Chief Keyboard Pro",
  "Supreme Agile Chief Scrum Master Keyboard Pro",
  "Workflow Whisperer",
  "Backlog Baron",
  "Epic Executor",
  "JIRA Juggernaut",
  "Velocity Virtuoso",
  "Sprint Sorcerer",
  "Kanban Commander",
  "JIRA Overlord",
  "Chief Ticket Alchemist",
  "Legendary Agile Archmage",
];

function getProjectSlot(project_tracker_id) {
  return PROJECT_SLOTS[project_tracker_id - 1];
}

function showErrorText(string, project_tracker_id) {
  removeError();

  var displayStatus = document.getElementById("status");
  var slot = getProjectSlot(project_tracker_id);

  var newContent = document.createElement("div");
  var newDiv = displayStatus.appendChild(newContent);
  newDiv.setAttribute("id", "error");

  if (string === OPTIONS_NEED_URL) {
    newDiv.textContent = chrome.i18n.getMessage("errorOptionsUrl");
    document.getElementById(slot.urlInput).classList.add("error");
  } else if (string === OPTIONS_NEED_HTTP) {
    newDiv.textContent = chrome.i18n.getMessage("errorOptionsHttp");
    document.getElementById(slot.urlInput).classList.add("error");
  } else if (string === OPTIONS_NEED_KEY) {
    newDiv.textContent = chrome.i18n.getMessage("errorOptionsKey");
    document.getElementById(slot.projectInput).classList.add("error");
  } else if (string === OPTIONS_NEED_UNDERSCORE) {
    newDiv.textContent = chrome.i18n.getMessage("errorOptionsUnderscore");
    document.getElementById(slot.projectInput).classList.add("error");
  }

  displayStatus.style.color = "red";
  setPreviewError(slot.errorId, slot.previewId);

  setTimeout(function () {
    newDiv.remove();
  }, 3000);
  throw "invalid";
}

function showSuccessText() {
  removeSuccess();
  // Need to generate a new div within status for the localization to work
  var displayStatus = document.getElementById("status");
  var newContent = document.createElement("div");
  var newDiv = displayStatus.appendChild(newContent);
  newDiv.style.color = "#33cc33";
  newDiv.textContent = chrome.i18n.getMessage("optionsSuccess");
  setTimeout(function () {
    newDiv.remove();
  }, 3000);
}

function removeError() {
  if (document.getElementById("error")) {
    document.getElementById("error").remove();
  }
}

function removeSuccess() {
  if (document.getElementById("success")) {
    document.getElementById("success").remove();
  }
}

function setPreviewError(error_display_id, preview_id) {
  var badOptionsText = document.getElementById(error_display_id);
  badOptionsText.classList.remove("hidden");
  setTicketPreview("N/A", "red", preview_id);

  var previewElement = document.getElementById(preview_id);
  if (previewElement) {
    previewElement.closest(".preview-section").classList.add("error");
  }
}

function setTicketPreview(string, color, element_id) {
  var ticketPreview = document.getElementById(element_id);
  ticketPreview.style.color = color;
  ticketPreview.innerText = string;

  // Clear error messages and styling when preview is valid
  if (color === "green") {
    var slot = PROJECT_SLOTS.find(function (projectSlot) {
      return projectSlot.previewId === element_id;
    });
    if (slot) {
      document.getElementById(slot.errorId).classList.add("hidden");
      ticketPreview.closest(".preview-section").classList.remove("error");
    }
  }
}

function sanitizeURL(element_id, project_tracker_id) {
  // We are only removing the trailing slash for now.
  var input_url = document.getElementById(element_id).value;

  // rule set 1 - unchanged, requirements are needed for default project
  if (project_tracker_id == 1) {
    if (isBlank(input_url)) {
      showErrorText(OPTIONS_NEED_URL, project_tracker_id);
    } else if (!checkHttp(input_url)) {
      showErrorText(OPTIONS_NEED_HTTP, project_tracker_id);
    }
  }

  // optional slots 2-5
  if (project_tracker_id >= 2) {
    if (!isBlank(input_url) && !checkHttp(input_url)) {
      showErrorText(OPTIONS_NEED_HTTP, project_tracker_id);
    }
  }

  var trailing_regex = new RegExp("/+$", "ig");
  var sanitized_url = input_url.replace(trailing_regex, "");
  return sanitized_url;
}

function checkHttp(string) {
  var http_regex = new RegExp("^https?://.*$", "i");
  if (string.match(http_regex)) {
    return true;
  } else {
    return false;
  }
}

function sanitizeProject(element_id, project_tracker_id) {
  var input_default_project = document.getElementById(element_id).value;
  var allow_underscores = document.getElementById("allowUnderscores").checked;

  if (project_tracker_id >= 2 && isBlank(input_default_project)) {
    return null;
  }

  var checked = validateProjectKey(input_default_project, allow_underscores);
  if (!checked.ok) {
    showErrorText(
      checked.reason === "underscore" ? OPTIONS_NEED_UNDERSCORE : OPTIONS_NEED_KEY,
      project_tracker_id
    );
  }

  return checked.key;
}

function isBlank(string) {
  var trimString = string.trim();
  return !trimString || 0 === trimString.length;
}

// Saves options to chrome.storage.sync.
function save_options() {
  let input_url = sanitizeURL("inputURL", 1);
  let input_default_project = sanitizeProject("inputDefaultProject", 1);
  let input_secondary_url = sanitizeURL("inputSecondaryURL", 2);
  let input_secondary_project = sanitizeProject("inputSecondaryProject", 2);
  let extra_slot_values = {};
  for (let slotIndex = 3; slotIndex <= MAX_JIRA_CONFIGS; slotIndex++) {
    extra_slot_values[slotIndex] = getOptionalSlotValues(slotIndex);
  }
  // var input_language = document.getElementById("inputLanguageOptions").value;
  let input_world_clock = document.getElementById("worldClock").checked;
  let input_work_hours = document.getElementById("workHours").checked;
  let input_fiscal_quarter = document.getElementById("fiscalQuarter").checked;
  let input_history_preference =
    document.getElementById("historyPreference").checked;
  let input_allow_underscores =
    document.getElementById("allowUnderscores").checked;
  let input_options_link = document.getElementById("optionsLink").checked;
  let input_primary_project_color = document.getElementById(
    "primaryProjectColor"
  ).value;
  let input_secondary_project_color = document.getElementById(
    "secondaryProjectColor"
  ).value;
  let input_primary_project_text_color = document.getElementById(
    "primaryProjectTextColor"
  ).value;
  let input_secondary_project_text_color = document.getElementById(
    "secondaryProjectTextColor"
  ).value;

  let saved_slot_values = {
    1: { url: input_url, project: input_default_project },
    2: { url: input_secondary_url, project: input_secondary_project },
    3: extra_slot_values[3],
    4: extra_slot_values[4],
    5: extra_slot_values[5],
  };

  // Get work hours settings
  let work_hours_settings = {
    LA: {
      start: document.getElementById("workHoursLAStart").value,
      end: document.getElementById("workHoursLAEnd").value
    },
    NY: {
      start: document.getElementById("workHoursNYStart").value,
      end: document.getElementById("workHoursNYEnd").value
    },
    UTC: {
      start: document.getElementById("workHoursUTCStart").value,
      end: document.getElementById("workHoursUTCEnd").value
    },
    India: {
      start: document.getElementById("workHoursIndiaStart").value,
      end: document.getElementById("workHoursIndiaEnd").value
    },
    Singapore: {
      start: document.getElementById("workHoursSingaporeStart").value,
      end: document.getElementById("workHoursSingaporeEnd").value
    },
    Sydney: {
      start: document.getElementById("workHoursSydneyStart").value,
      end: document.getElementById("workHoursSydneyEnd").value
    }
  };

  // Get working days settings
  let working_days = {
    monday: document.getElementById("workDayMonday").checked,
    tuesday: document.getElementById("workDayTuesday").checked,
    wednesday: document.getElementById("workDayWednesday").checked,
    thursday: document.getElementById("workDayThursday").checked,
    friday: document.getElementById("workDayFriday").checked,
    saturday: document.getElementById("workDaySaturday").checked,
    sunday: document.getElementById("workDaySunday").checked
  };

  // set all the options
  chrome.storage.sync.set(
    {
      useURL: input_url,
      useDefaultProject: input_default_project,
      useSecondaryURL: input_secondary_url,
      useSecondaryProject: input_secondary_project,
      useURL3: extra_slot_values[3].url,
      useProject3: extra_slot_values[3].project,
      useURL4: extra_slot_values[4].url,
      useProject4: extra_slot_values[4].project,
      useURL5: extra_slot_values[5].url,
      useProject5: extra_slot_values[5].project,
      useWorldClock: input_world_clock,
      useWorkHours: input_work_hours,
      workHoursSettings: work_hours_settings,
      workingDays: working_days,
      useFiscalQuarter: input_fiscal_quarter,
      useHistoryPreference: input_history_preference,
      useAllowUnderscores: input_allow_underscores,
      useOptionsLink: input_options_link,
      usePrimaryProjectColor: input_primary_project_color,
      useSecondaryProjectColor: input_secondary_project_color,
      usePrimaryProjectTextColor: input_primary_project_text_color,
      useSecondaryProjectTextColor: input_secondary_project_text_color,
      // useLanguage: input_language,
    },
    function () {
      chrome.storage.sync.get({ useProjectTracker: 1 }, function (items) {
        let currentTracker = Number(items.useProjectTracker) || 1;
        let currentSlot = saved_slot_values[currentTracker];
        if (
          currentTracker !== 1 &&
          (!currentSlot ||
            isBlank(currentSlot.url || "") ||
            currentSlot.project == null)
        ) {
          chrome.storage.sync.set({ useProjectTracker: 1 }, function () {});
        }
      });
      // Update status to let user know options were saved.
      showSuccessText();
      restore_options();
    }
  );
}

// Restores select box and checkbox state using the preferences
// stored in chrome.storage.
// Defined values are defaults.
function restore_options() {
  PROJECT_SLOTS.forEach(function (slot) {
    var badOptionsText = document.getElementById(slot.errorId);
    if (badOptionsText) {
      badOptionsText.classList.add("hidden");
    }
  });

  // Clear error styling from preview sections
  document.querySelectorAll(".preview-section").forEach((section) => {
    section.classList.remove("error");
  });

  // Clear error highlighting from input fields
  const inputFields = getAllProjectInputIds();

  inputFields.forEach((fieldId) => {
    const field = document.getElementById(fieldId);
    if (field) {
      field.classList.remove("error");
    }
  });
  chrome.storage.sync.get(
    {
      useURL: "",
      useDefaultProject: "",
      useLanguage: "en",
      useWorldClock: false,
      useWorkHours: false,
      workHoursSettings: {
        LA: { start: "09:00", end: "17:00" },
        NY: { start: "09:00", end: "17:00" },
        UTC: { start: "09:00", end: "17:00" },
        India: { start: "09:00", end: "17:00" },
        Singapore: { start: "09:00", end: "17:00" },
        Sydney: { start: "09:00", end: "17:00" }
      },
      workingDays: {
        monday: true,
        tuesday: true,
        wednesday: true,
        thursday: true,
        friday: true,
        saturday: false,
        sunday: false
      },
      useFiscalQuarter: false,
      useHistoryPreference: true,
      useAllowUnderscores: false,
      useOptionsLink: true,
      usePrimaryProjectColor: "#ffffff",
      useSecondaryProjectColor: "#2c3e50",
      usePrimaryProjectTextColor: "#000000",
      useSecondaryProjectTextColor: "#ffffff",
      useSecondaryURL: "",
      useSecondaryProject: "",
      useURL3: "",
      useProject3: "",
      useURL4: "",
      useProject4: "",
      useURL5: "",
      useProject5: "",
      useProjectTracker: 1,
    },
    function (items) {
      document.getElementById("inputURL").value = items.useURL;
      document.getElementById("inputDefaultProject").value =
        items.useDefaultProject;
      document.getElementById("inputSecondaryURL").value =
        items.useSecondaryURL;
      document.getElementById("inputSecondaryProject").value =
        items.useSecondaryProject;
      restoreExtraJiraConfigs(items);
      document.getElementById("worldClock").checked = items.useWorldClock;
      document.getElementById("workHours").checked = items.useWorkHours;
      document.getElementById("fiscalQuarter").checked = items.useFiscalQuarter;
      document.getElementById("historyPreference").checked =
        items.useHistoryPreference;
      document.getElementById("allowUnderscores").checked =
        items.useAllowUnderscores;
      document.getElementById("optionsLink").checked = items.useOptionsLink;
      document.getElementById("primaryProjectColor").value =
        items.usePrimaryProjectColor;
      document.getElementById("secondaryProjectColor").value =
        items.useSecondaryProjectColor;
      document.getElementById("primaryProjectTextColor").value =
        items.usePrimaryProjectTextColor;
      document.getElementById("secondaryProjectTextColor").value =
        items.useSecondaryProjectTextColor;

      if (!isBlank(items.useURL || "") && !isBlank(items.useDefaultProject || "")) {
        setTicketPreview(
          items.useURL + "/browse/" + items.useDefaultProject,
          "green",
          "ticketPreview"
        );
      } else {
        setTicketPreview("", "green", "ticketPreview");
      }

      // don't display preview if secondary is not set.
      if (
        !isBlank(items.useSecondaryURL || "") &&
        !isBlank(items.useSecondaryProject || "")
      ) {
        //secondary project preview
        setTicketPreview(
          items.useSecondaryURL + "/browse/" + items.useSecondaryProject,
          "green",
          "ticketSecondaryPreview"
        );
      } else {
        setTicketPreview("", "green", "ticketSecondaryPreview");
      }

      restoreExtraJiraPreviews(items);

      // Restore work hours settings
      if (items.workHoursSettings) {
        document.getElementById("workHoursLAStart").value = items.workHoursSettings.LA.start;
        document.getElementById("workHoursLAEnd").value = items.workHoursSettings.LA.end;
        document.getElementById("workHoursNYStart").value = items.workHoursSettings.NY.start;
        document.getElementById("workHoursNYEnd").value = items.workHoursSettings.NY.end;
        document.getElementById("workHoursUTCStart").value = items.workHoursSettings.UTC.start;
        document.getElementById("workHoursUTCEnd").value = items.workHoursSettings.UTC.end;
        document.getElementById("workHoursIndiaStart").value = items.workHoursSettings.India.start;
        document.getElementById("workHoursIndiaEnd").value = items.workHoursSettings.India.end;
        document.getElementById("workHoursSingaporeStart").value = items.workHoursSettings.Singapore.start;
        document.getElementById("workHoursSingaporeEnd").value = items.workHoursSettings.Singapore.end;
        document.getElementById("workHoursSydneyStart").value = items.workHoursSettings.Sydney.start;
        document.getElementById("workHoursSydneyEnd").value = items.workHoursSettings.Sydney.end;
      }

      // Restore working days settings
      if (items.workingDays) {
        document.getElementById("workDayMonday").checked = items.workingDays.monday;
        document.getElementById("workDayTuesday").checked = items.workingDays.tuesday;
        document.getElementById("workDayWednesday").checked = items.workingDays.wednesday;
        document.getElementById("workDayThursday").checked = items.workingDays.thursday;
        document.getElementById("workDayFriday").checked = items.workingDays.friday;
        document.getElementById("workDaySaturday").checked = items.workingDays.saturday;
        document.getElementById("workDaySunday").checked = items.workingDays.sunday;
      }

      // Handle work hours dependency on world clock
      updateWorkHoursVisibility(items.useWorldClock);
    }
  );
  retrieveUsageOptionDisplay();
}

function retrieveUsageOptionDisplay() {
  chrome.storage.sync.get({ userUsage: 0 }, function (items) {
    let userUsage = items.userUsage;
    let optionsUsage = document.getElementById("usageNumber");

    optionsUsage.textContent = userUsage;
    setRankDisplay(userUsage);
  }); //end get sync
} //end retrieveUsageOptionDisplay

function setRankDisplay(usage) {
  const rankElement = document.getElementById("rank");
  let rankName;
  let rankNumber;

  if (usage < 50) {
    rankName = RANKS[0];
  } else if (usage < 100) {
    rankName = RANKS[1];
  } else if (usage < 200) {
    rankName = RANKS[2];
  } else if (usage < 500) {
    rankName = RANKS[3];
  } else if (usage < 1000) {
    rankName = RANKS[4];
  } else if (usage < 2000) {
    rankName = RANKS[5];
  } else if (usage < 5000) {
    rankName = RANKS[6];
  } else if (usage < 10000) {
    rankName = RANKS[7];
  } else if (usage < 20000) {
    rankName = RANKS[8];
  } else if (usage < 30000) {
    rankName = RANKS[9];
  } else if (usage < 50000) {
    rankName = RANKS[10];
  } else if (usage < 75000) {
    rankName = RANKS[11];
  } else if (usage < 100000) {
    rankName = RANKS[12];
  } else if (usage < 150000) {
    rankName = RANKS[13];
  } else if (usage < 200000) {
    rankName = RANKS[14];
  } else if (usage < 300000) {
    rankName = RANKS[15];
  } else if (usage < 500000) {
    rankName = RANKS[16];
  } else if (usage < 750000) {
    rankName = RANKS[17];
  } else if (usage < 1000000) {
    rankName = RANKS[18];
  } else if (usage < 2000000) {
    rankName = RANKS[19];
  } else if (usage >= 2000000) {
    rankName = RANKS[20];
  }

  rankNumber = RANKS.indexOf(rankName);
  rankElement.textContent = rankNumber + " - " + rankName;
}

document.addEventListener("DOMContentLoaded", restore_options);
window.onload = function () {
  document.getElementById("save").addEventListener("click", save_options);
  document.getElementById("resetColors").addEventListener("click", resetColors);
  initJiraConfigControls();
  initScrollIndicator();
  initTicketUrlPaste();

  // Add event listeners to clear error highlighting when user starts typing
  const inputFields = getAllProjectInputIds();

  inputFields.forEach((fieldId) => {
    const field = document.getElementById(fieldId);
    if (field) {
      field.addEventListener("input", function () {
        this.classList.remove("error");
      });
      field.addEventListener("focus", function () {
        this.classList.remove("error");
      });
    }
  });

  // Add rating button functionality with browser detection
  const ratingButton = document.getElementById("rateExtension");
  const ratingText = document.querySelector(".rating-section p");
  const ratingTitle = document.querySelector(".rating-section h3");

  if (ratingButton && ratingText && ratingTitle) {
    // Detect browser
    const isEdge = navigator.userAgent.includes("Edg");
    const isOpera = navigator.userAgent.includes("OPR") || navigator.userAgent.includes("Opera");
    const isChrome =
      navigator.userAgent.includes("Chrome") &&
      !navigator.userAgent.includes("Edg") &&
      !navigator.userAgent.includes("OPR") &&
      !navigator.userAgent.includes("Opera");

    if (isEdge) {
      // Edge Add-ons store
      ratingTitle.textContent = "Enjoying the extension?";
      ratingText.textContent =
        "Leave a review on the Microsoft Edge Add-ons store.";
      ratingButton.textContent = "Leave a review";
      ratingButton.addEventListener("click", function (e) {
        e.preventDefault();
        chrome.tabs.create({
          url: "https://microsoftedge.microsoft.com/addons/detail/open-jira-ticket/mcgalgcbedknfbohhhnngnbofngoifkm",
        });
      });
    } else if (isOpera) {
      // Opera Add-ons store
      ratingTitle.textContent = "Enjoying the extension?";
      ratingText.textContent = "Leave a review on the Opera Add-ons store.";
      ratingButton.textContent = "Leave a review";
      ratingButton.addEventListener("click", function (e) {
        e.preventDefault();
        chrome.tabs.create({
          url: "https://addons.opera.com/en/extensions/details/open-jira-ticket/",
        });
      });
    } else if (isChrome) {
      // Chrome Web Store
      ratingTitle.textContent = "Enjoying the extension?";
      ratingText.textContent = "Leave a review on the Chrome Web Store.";
      ratingButton.textContent = "Leave a review";
      ratingButton.addEventListener("click", function (e) {
        e.preventDefault();
        chrome.tabs.create({
          url: "https://chrome.google.com/webstore/detail/open-jira-ticket/blblhnpjhhjdbgbcgmmldohpalmbedci",
        });
      });
    } else {
      // Fallback for other browsers
      ratingTitle.textContent = "Enjoying the extension?";
      ratingText.textContent = "Leave a review on the Chrome Web Store.";
      ratingButton.textContent = "Leave a review";
      ratingButton.addEventListener("click", function (e) {
        e.preventDefault();
        chrome.tabs.create({
          url: "https://chrome.google.com/webstore/detail/open-jira-ticket/blblhnpjhhjdbgbcgmmldohpalmbedci",
        });
      });
    }
  }
};

function applyPastedTicketUrl(urlInputId, projectInputId) {
  var urlInput = document.getElementById(urlInputId);
  var parsed = parseTicketUrl(urlInput.value);
  if (!parsed) {
    return;
  }
  urlInput.value = parsed.url;
  document.getElementById(projectInputId).value = parsed.project;
}

function initTicketUrlPaste() {
  PROJECT_SLOTS.forEach(function (slot) {
    var urlInput = document.getElementById(slot.urlInput);
    if (!urlInput) {
      return;
    }
    urlInput.addEventListener("paste", function () {
      setTimeout(function () {
        applyPastedTicketUrl(slot.urlInput, slot.projectInput);
      }, 0);
    });
    urlInput.addEventListener("blur", function () {
      applyPastedTicketUrl(slot.urlInput, slot.projectInput);
    });
  });
}

function isNumberAtStart(string) {
  // number only regex
  const number_at_start_regex = new RegExp("^\\d+", "i");
  const string_results = string.match(number_at_start_regex);

  if (string_results == null) {
    return false;
  } else {
    return true;
  }
}

function resetColors() {
  // Reset to default colors
  document.getElementById("primaryProjectColor").value = "#ffffff";
  document.getElementById("secondaryProjectColor").value = "#2c3e50";
  document.getElementById("primaryProjectTextColor").value = "#000000";
  document.getElementById("secondaryProjectTextColor").value = "#ffffff";

  // Save the reset colors immediately
  chrome.storage.sync.set(
    {
      usePrimaryProjectColor: "#ffffff",
      useSecondaryProjectColor: "#2c3e50",
      usePrimaryProjectTextColor: "#000000",
      useSecondaryProjectTextColor: "#ffffff",
    },
    function () {
      showSuccessText();
    }
  );
}

function initScrollIndicator() {
  const formContainer = document.querySelector(".form-container");
  const scrollIndicator = document.getElementById("scrollIndicator");

  if (!formContainer || !scrollIndicator) return;

  function checkScroll() {
    const { scrollTop, scrollHeight, clientHeight } = formContainer;
    const maxScroll = scrollHeight - clientHeight;

    // Show indicator if there's more content to scroll and we're not at the bottom
    if (scrollHeight > clientHeight && scrollTop < maxScroll - 50) {
      scrollIndicator.classList.add("show");
    } else {
      scrollIndicator.classList.remove("show");
    }
  }

  // Check on load
  checkScroll();

  // Check on scroll
  formContainer.addEventListener("scroll", checkScroll);

  // Check on window resize
  window.addEventListener("resize", checkScroll);

  // Add work hours dependency logic
  const worldClockCheckbox = document.getElementById("worldClock");
  const workHoursCheckbox = document.getElementById("workHours");
  const workHoursSection = document.getElementById("workHoursSection");

  if (worldClockCheckbox && workHoursCheckbox) {
    worldClockCheckbox.addEventListener("change", function() {
      updateWorkHoursVisibility(this.checked);
    });

    workHoursCheckbox.addEventListener("change", function() {
      const workHoursSection = document.getElementById("workHoursSection");
      if (this.checked) {
        workHoursSection.style.display = "block";
      } else {
        workHoursSection.style.display = "none";
      }
    });
  }

  // Add reset timezone buttons functionality
  const resetButtons = document.querySelectorAll(".reset-timezone-btn");
  resetButtons.forEach(button => {
    button.addEventListener("click", function() {
      const timezone = this.getAttribute("data-timezone");
      resetTimezoneHours(timezone);
    });
  });
}

// Function to update work hours visibility based on world clock setting
function updateWorkHoursVisibility(worldClockEnabled) {
  const workHoursCheckbox = document.getElementById("workHours");
  const workHoursSection = document.getElementById("workHoursSection");
  const workHoursLabel = document.getElementById("workHoursLabel");

  if (worldClockEnabled) {
    workHoursCheckbox.disabled = false;
    workHoursLabel.classList.remove("disabled");
    
    if (workHoursCheckbox.checked) {
      workHoursSection.style.display = "block";
    } else {
      workHoursSection.style.display = "none";
    }
  } else {
    workHoursCheckbox.disabled = true;
    workHoursCheckbox.checked = false;
    workHoursLabel.classList.add("disabled");
    workHoursSection.style.display = "none";
  }
}

// Function to reset timezone hours to default (9 AM to 5 PM)
function resetTimezoneHours(timezone) {
  const startInput = document.getElementById(`workHours${timezone}Start`);
  const endInput = document.getElementById(`workHours${timezone}End`);
  
  if (startInput && endInput) {
    startInput.value = "09:00";
    endInput.value = "17:00";
    
    // Add a brief visual feedback
    startInput.style.backgroundColor = "#f0f9ff";
    endInput.style.backgroundColor = "#f0f9ff";
    
    setTimeout(() => {
      startInput.style.backgroundColor = "#ffffff";
      endInput.style.backgroundColor = "#ffffff";
    }, 500);
  }
}

function getAllProjectInputIds() {
  var inputIds = [];
  PROJECT_SLOTS.forEach(function (slot) {
    inputIds.push(slot.urlInput);
    inputIds.push(slot.projectInput);
  });
  return inputIds;
}

function getOptionalSlotValues(slotIndex) {
  var slot = getProjectSlot(slotIndex);
  var section = slot.sectionId
    ? document.getElementById(slot.sectionId)
    : null;

  if (section && section.classList.contains("hidden")) {
    return { url: "", project: null };
  }

  return {
    url: sanitizeURL(slot.urlInput, slotIndex),
    project: sanitizeProject(slot.projectInput, slotIndex),
  };
}

function isExtraConfigVisible(slotIndex) {
  var slot = getProjectSlot(slotIndex);
  var section = document.getElementById(slot.sectionId);
  return section && !section.classList.contains("hidden");
}

function setExtraConfigVisible(slotIndex, isVisible) {
  var slot = getProjectSlot(slotIndex);
  var section = document.getElementById(slot.sectionId);
  if (!section) {
    return;
  }

  if (isVisible) {
    section.classList.remove("hidden");
  } else {
    section.classList.add("hidden");
  }
}

function clearSlotFields(slotIndex) {
  var slot = getProjectSlot(slotIndex);
  document.getElementById(slot.urlInput).value = "";
  document.getElementById(slot.projectInput).value = "";
  document.getElementById(slot.urlInput).classList.remove("error");
  document.getElementById(slot.projectInput).classList.remove("error");
  document.getElementById(slot.errorId).classList.add("hidden");
  setTicketPreview("", "green", slot.previewId);
}

function updateSlotPreview(slotIndex) {
  var slot = getProjectSlot(slotIndex);
  var urlValue = document.getElementById(slot.urlInput).value;
  var projectValue = document.getElementById(slot.projectInput).value;

  if (!isBlank(urlValue) && !isBlank(projectValue)) {
    setTicketPreview(urlValue + "/browse/" + projectValue, "green", slot.previewId);
  } else {
    setTicketPreview("", "green", slot.previewId);
  }
}

function getVisibleExtraSlots() {
  var visibleSlots = [];
  for (let slotIndex = 3; slotIndex <= MAX_JIRA_CONFIGS; slotIndex++) {
    if (isExtraConfigVisible(slotIndex)) {
      visibleSlots.push(slotIndex);
    }
  }
  return visibleSlots;
}

function updateAddJiraConfigVisibility() {
  var addSection = document.getElementById("addJiraConfigSection");
  if (!addSection) {
    return;
  }

  if (getVisibleExtraSlots().length >= 3) {
    addSection.classList.add("hidden");
  } else {
    addSection.classList.remove("hidden");
  }
}

function addJiraConfig() {
  for (let slotIndex = 3; slotIndex <= MAX_JIRA_CONFIGS; slotIndex++) {
    if (!isExtraConfigVisible(slotIndex)) {
      setExtraConfigVisible(slotIndex, true);
      break;
    }
  }
  updateAddJiraConfigVisibility();
}

function removeJiraConfig(removedSlot) {
  var remainingValues = [];

  for (let slotIndex = 3; slotIndex <= MAX_JIRA_CONFIGS; slotIndex++) {
    if (isExtraConfigVisible(slotIndex) && slotIndex !== removedSlot) {
      remainingValues.push({
        url: document.getElementById(getProjectSlot(slotIndex).urlInput).value,
        project: document.getElementById(getProjectSlot(slotIndex).projectInput)
          .value,
      });
    }
  }

  for (let slotIndex = 3; slotIndex <= MAX_JIRA_CONFIGS; slotIndex++) {
    clearSlotFields(slotIndex);
    setExtraConfigVisible(slotIndex, false);
  }

  remainingValues.forEach(function (slotValues, index) {
    var slotIndex = index + 3;
    var slot = getProjectSlot(slotIndex);
    setExtraConfigVisible(slotIndex, true);
    document.getElementById(slot.urlInput).value = slotValues.url;
    document.getElementById(slot.projectInput).value = slotValues.project;
    updateSlotPreview(slotIndex);
  });

  updateAddJiraConfigVisibility();
}

function restoreExtraJiraConfigs(items) {
  var highestFilledSlot = 2;

  for (let slotIndex = 3; slotIndex <= MAX_JIRA_CONFIGS; slotIndex++) {
    var slot = getProjectSlot(slotIndex);
    var urlValue = items[slot.urlKey] || "";
    var projectValue = items[slot.projectKey] || "";
    document.getElementById(slot.urlInput).value = urlValue;
    document.getElementById(slot.projectInput).value = projectValue;

    if (!isBlank(urlValue) || !isBlank(projectValue)) {
      highestFilledSlot = slotIndex;
    }
  }

  for (let slotIndex = 3; slotIndex <= MAX_JIRA_CONFIGS; slotIndex++) {
    if (slotIndex <= highestFilledSlot) {
      setExtraConfigVisible(slotIndex, true);
    } else {
      clearSlotFields(slotIndex);
      setExtraConfigVisible(slotIndex, false);
    }
  }

  updateAddJiraConfigVisibility();
}

function restoreExtraJiraPreviews(items) {
  for (let slotIndex = 3; slotIndex <= MAX_JIRA_CONFIGS; slotIndex++) {
    var slot = getProjectSlot(slotIndex);
    var urlValue = items[slot.urlKey] || "";
    var projectValue = items[slot.projectKey] || "";

    if (!isBlank(urlValue) && !isBlank(projectValue)) {
      setTicketPreview(
        urlValue + "/browse/" + projectValue,
        "green",
        slot.previewId
      );
    } else {
      setTicketPreview("", "green", slot.previewId);
    }
  }
}

function initJiraConfigControls() {
  var addButton = document.getElementById("addJiraConfig");
  if (addButton) {
    addButton.addEventListener("click", addJiraConfig);
  }

  document.querySelectorAll(".remove-config-button").forEach(function (button) {
    button.addEventListener("click", function () {
      removeJiraConfig(Number(this.getAttribute("data-slot")));
    });
  });

  updateAddJiraConfigVisibility();
}
