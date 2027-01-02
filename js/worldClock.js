// Shared world clock helpers. No chrome APIs here, so the specs can import it directly.

const MAX_WORLD_CLOCKS = 6;
const DEFAULT_WORK_HOURS = { start: "09:00", end: "17:00" };

const DEFAULT_WORLD_CLOCK_LOCATIONS = [
  {
    id: "LA",
    timezone: "America/Los_Angeles",
    label: "Los Angeles",
    flag: "🇺🇸",
  },
  {
    id: "NY",
    timezone: "America/New_York",
    label: "New York",
    flag: "🇺🇸",
  },
  {
    id: "UTC",
    timezone: "America/Danmarkshavn",
    label: "UTC",
    flag: "🇬🇱",
  },
  {
    id: "India",
    timezone: "Asia/Calcutta",
    label: "India",
    flag: "🇮🇳",
  },
  {
    id: "Singapore",
    timezone: "Asia/Singapore",
    label: "Singapore",
    flag: "🇸🇬",
  },
  {
    id: "Sydney",
    timezone: "Australia/Sydney",
    label: "Sydney",
    flag: "🇦🇺",
  },
];

// Compact IANA timezone to ISO country map for flag display.
const TIMEZONE_COUNTRY = {
  "Africa/Abidjan": "CI",
  "Africa/Accra": "GH",
  "Africa/Addis_Ababa": "ET",
  "Africa/Algiers": "DZ",
  "Africa/Cairo": "EG",
  "Africa/Casablanca": "MA",
  "Africa/Johannesburg": "ZA",
  "Africa/Lagos": "NG",
  "Africa/Nairobi": "KE",
  "America/Anchorage": "US",
  "America/Argentina/Buenos_Aires": "AR",
  "America/Bogota": "CO",
  "America/Caracas": "VE",
  "America/Chicago": "US",
  "America/Danmarkshavn": "GL",
  "America/Denver": "US",
  "America/Edmonton": "CA",
  "America/Halifax": "CA",
  "America/Lima": "PE",
  "America/Los_Angeles": "US",
  "America/Mexico_City": "MX",
  "America/New_York": "US",
  "America/Phoenix": "US",
  "America/Santiago": "CL",
  "America/Sao_Paulo": "BR",
  "America/St_Johns": "CA",
  "America/Toronto": "CA",
  "America/Vancouver": "CA",
  "America/Winnipeg": "CA",
  "Asia/Bangkok": "TH",
  "Asia/Calcutta": "IN",
  "Asia/Colombo": "LK",
  "Asia/Dhaka": "BD",
  "Asia/Dubai": "AE",
  "Asia/Hong_Kong": "HK",
  "Asia/Jakarta": "ID",
  "Asia/Jerusalem": "IL",
  "Asia/Karachi": "PK",
  "Asia/Kathmandu": "NP",
  "Asia/Kolkata": "IN",
  "Asia/Kuala_Lumpur": "MY",
  "Asia/Manila": "PH",
  "Asia/Riyadh": "SA",
  "Asia/Seoul": "KR",
  "Asia/Shanghai": "CN",
  "Asia/Singapore": "SG",
  "Asia/Taipei": "TW",
  "Asia/Tokyo": "JP",
  "Atlantic/Reykjavik": "IS",
  "Australia/Adelaide": "AU",
  "Australia/Brisbane": "AU",
  "Australia/Darwin": "AU",
  "Australia/Hobart": "AU",
  "Australia/Melbourne": "AU",
  "Australia/Perth": "AU",
  "Australia/Sydney": "AU",
  "Europe/Amsterdam": "NL",
  "Europe/Athens": "GR",
  "Europe/Berlin": "DE",
  "Europe/Brussels": "BE",
  "Europe/Bucharest": "RO",
  "Europe/Budapest": "HU",
  "Europe/Copenhagen": "DK",
  "Europe/Dublin": "IE",
  "Europe/Helsinki": "FI",
  "Europe/Istanbul": "TR",
  "Europe/Kyiv": "UA",
  "Europe/Lisbon": "PT",
  "Europe/London": "GB",
  "Europe/Madrid": "ES",
  "Europe/Moscow": "RU",
  "Europe/Oslo": "NO",
  "Europe/Paris": "FR",
  "Europe/Prague": "CZ",
  "Europe/Rome": "IT",
  "Europe/Stockholm": "SE",
  "Europe/Vienna": "AT",
  "Europe/Warsaw": "PL",
  "Europe/Zurich": "CH",
  "Pacific/Auckland": "NZ",
  "Pacific/Fiji": "FJ",
  "Pacific/Guam": "GU",
  "Pacific/Honolulu": "US",
  "Pacific/Port_Moresby": "PG",
  UTC: "UN",
  "Etc/UTC": "UN",
  "Etc/GMT": "UN",
};

function cloneDefaultLocations() {
  return DEFAULT_WORLD_CLOCK_LOCATIONS.map(function (location) {
    return { ...location };
  });
}

function getSupportedTimezones() {
  if (typeof Intl !== "undefined" && typeof Intl.supportedValuesOf === "function") {
    return Intl.supportedValuesOf("timeZone");
  }
  return DEFAULT_WORLD_CLOCK_LOCATIONS.map(function (location) {
    return location.timezone;
  });
}

function isSupportedTimezone(timezone) {
  if (!timezone || typeof timezone !== "string") {
    return false;
  }
  return getSupportedTimezones().indexOf(timezone) !== -1;
}

function cityFromTimezone(timezone) {
  const parts = String(timezone || "").split("/");
  const city = parts[parts.length - 1] || String(timezone || "");
  return city.replace(/_/g, " ");
}

function labelFromTimezone(timezone) {
  const defaultMatch = DEFAULT_WORLD_CLOCK_LOCATIONS.find(function (location) {
    return location.timezone === timezone;
  });
  if (defaultMatch) {
    return defaultMatch.label;
  }
  return cityFromTimezone(timezone);
}

function displayTimezone(timezone) {
  return cityFromTimezone(timezone) + " / " + timezone;
}

function countryCodeFromTimezone(timezone) {
  const defaultMatch = DEFAULT_WORLD_CLOCK_LOCATIONS.find(function (location) {
    return location.timezone === timezone;
  });
  if (defaultMatch && defaultMatch.id === "UTC") {
    return "";
  }
  return TIMEZONE_COUNTRY[timezone] || "";
}

function countryNameFromTimezone(timezone) {
  const code = countryCodeFromTimezone(timezone);
  if (!code || code === "UN") {
    return "";
  }

  try {
    const displayNames = new Intl.DisplayNames(["en"], { type: "region" });
    return displayNames.of(code) || "";
  } catch (error) {
    return "";
  }
}

function timezoneSelectLabel(timezone) {
  const flag = flagFromTimezone(timezone);
  const country = countryNameFromTimezone(timezone);
  let label = displayTimezone(timezone);
  if (country) {
    label += " (" + country + ")";
  }
  return flag ? flag + " " + label : label;
}

function timezoneFieldLabel(timezone) {
  const country = countryNameFromTimezone(timezone);
  let label = labelFromTimezone(timezone);
  if (country && country.toLowerCase() !== label.toLowerCase()) {
    label += " (" + country + ")";
  }
  return label;
}

function regionFromTimezone(timezone) {
  const slash = String(timezone || "").indexOf("/");
  if (slash === -1) {
    return "Other";
  }
  return timezone.slice(0, slash);
}

const TIMEZONE_ABBREVIATIONS = {
  EST: ["America/New_York", "America/Detroit", "America/Toronto", "America/Indiana/Indianapolis"],
  EDT: ["America/New_York", "America/Detroit", "America/Toronto", "America/Indiana/Indianapolis"],
  ET: ["America/New_York", "America/Detroit", "America/Toronto"],
  CST: ["America/Chicago", "America/Mexico_City", "Asia/Shanghai", "Asia/Taipei"],
  CDT: ["America/Chicago", "America/Mexico_City"],
  CT: ["America/Chicago"],
  MST: ["America/Denver", "America/Phoenix", "America/Edmonton"],
  MDT: ["America/Denver", "America/Edmonton"],
  MT: ["America/Denver", "America/Phoenix"],
  PST: ["America/Los_Angeles", "America/Vancouver"],
  PDT: ["America/Los_Angeles", "America/Vancouver"],
  PT: ["America/Los_Angeles", "America/Vancouver"],
  AKST: ["America/Anchorage"],
  AKDT: ["America/Anchorage"],
  HST: ["Pacific/Honolulu"],
  AST: ["America/Halifax", "America/Puerto_Rico"],
  ADT: ["America/Halifax"],
  NST: ["America/St_Johns"],
  GMT: ["Europe/London", "UTC", "Etc/UTC", "Etc/GMT", "America/Danmarkshavn"],
  UTC: ["UTC", "Etc/UTC", "Etc/GMT", "America/Danmarkshavn"],
  BST: ["Europe/London"],
  IST: ["Asia/Kolkata", "Asia/Calcutta", "Europe/Dublin"],
  JST: ["Asia/Tokyo"],
  KST: ["Asia/Seoul"],
  HKT: ["Asia/Hong_Kong"],
  SGT: ["Asia/Singapore"],
  AEST: ["Australia/Sydney", "Australia/Melbourne", "Australia/Brisbane"],
  AEDT: ["Australia/Sydney", "Australia/Melbourne"],
  AWST: ["Australia/Perth"],
  NZST: ["Pacific/Auckland"],
  NZDT: ["Pacific/Auckland"],
  CET: ["Europe/Paris", "Europe/Berlin", "Europe/Rome", "Europe/Madrid"],
  CEST: ["Europe/Paris", "Europe/Berlin", "Europe/Rome", "Europe/Madrid"],
  EET: ["Europe/Athens", "Europe/Bucharest", "Europe/Helsinki"],
  MSK: ["Europe/Moscow"],
};

const PRIMARY_ABBREVIATION_ZONES = {
  EST: "America/New_York",
  EDT: "America/New_York",
  ET: "America/New_York",
  CST: "America/Chicago",
  CDT: "America/Chicago",
  CT: "America/Chicago",
  MST: "America/Denver",
  MDT: "America/Denver",
  MT: "America/Denver",
  PST: "America/Los_Angeles",
  PDT: "America/Los_Angeles",
  PT: "America/Los_Angeles",
  GMT: "Europe/London",
  UTC: "UTC",
  IST: "Asia/Kolkata",
  JST: "Asia/Tokyo",
  AEST: "Australia/Sydney",
  CET: "Europe/Paris",
};

function currentTimeZoneName(timezone, style) {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      timeZoneName: style,
    }).formatToParts(new Date());
    const match = parts.find(function (part) {
      return part.type === "timeZoneName";
    });
    return match ? match.value : "";
  } catch (error) {
    return "";
  }
}

function abbreviationsForTimezone(timezone) {
  const aliases = [];
  Object.keys(TIMEZONE_ABBREVIATIONS).forEach(function (abbreviation) {
    if (TIMEZONE_ABBREVIATIONS[abbreviation].indexOf(timezone) !== -1) {
      aliases.push(abbreviation);
    }
  });
  return aliases;
}

function timezoneSearchHaystack(timezone) {
  return [
    timezone,
    String(timezone || "").replace(/[/_]/g, " "),
    cityFromTimezone(timezone),
    labelFromTimezone(timezone),
    displayTimezone(timezone),
    timezoneSelectLabel(timezone),
    countryNameFromTimezone(timezone),
    countryCodeFromTimezone(timezone),
    currentTimeZoneName(timezone, "short"),
    currentTimeZoneName(timezone, "long"),
    abbreviationsForTimezone(timezone).join(" "),
  ]
    .join(" ")
    .toLowerCase();
}

function timezoneMatchesQuery(timezone, query) {
  const raw = String(query || "").trim();
  const tokens = raw
    .toLowerCase()
    .split(/[\s,]+/)
    .filter(Boolean);
  if (tokens.length === 0) {
    return true;
  }

  const abbreviation = abbreviationKey(raw);
  if (
    tokens.length === 1 &&
    raw.length <= 4 &&
    TIMEZONE_ABBREVIATIONS[abbreviation]
  ) {
    const aliases = abbreviationsForTimezone(timezone);
    const shortName = currentTimeZoneName(timezone, "short").toUpperCase();
    return (
      aliases.indexOf(abbreviation) !== -1 ||
      shortName === abbreviation ||
      shortName.split(/[^A-Z]+/).indexOf(abbreviation) !== -1
    );
  }

  const haystack = timezoneSearchHaystack(timezone);
  return tokens.every(function (token) {
    return haystack.indexOf(token) !== -1;
  });
}

function abbreviationKey(query) {
  return String(query || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
}

function filterTimezones(query, selectedTimezone) {
  const timezones = getSupportedTimezones().slice();
  if (selectedTimezone && timezones.indexOf(selectedTimezone) === -1) {
    timezones.push(selectedTimezone);
  }

  const matches = timezones.filter(function (timezone) {
    return timezoneMatchesQuery(timezone, query);
  });

  const primary = PRIMARY_ABBREVIATION_ZONES[abbreviationKey(query)];
  matches.sort(function (left, right) {
    if (primary) {
      if (left === primary) {
        return -1;
      }
      if (right === primary) {
        return 1;
      }
    }
    return timezoneSelectLabel(left).localeCompare(timezoneSelectLabel(right));
  });

  return matches;
}

function groupedTimezonesForSelect(selectedTimezone) {
  const timezones = getSupportedTimezones().slice();
  if (selectedTimezone && timezones.indexOf(selectedTimezone) === -1) {
    timezones.push(selectedTimezone);
  }

  const groups = [];
  const groupIndex = {};

  timezones.forEach(function (timezone) {
    const region = regionFromTimezone(timezone);
    if (groupIndex[region] == null) {
      groupIndex[region] = groups.length;
      groups.push({ region: region, timezones: [] });
    }
    groups[groupIndex[region]].timezones.push(timezone);
  });

  groups.forEach(function (group) {
    group.timezones.sort();
  });

  return groups;
}

function flagFromCountryCode(code) {
  if (!code || code.length !== 2 || code === "UN") {
    return "";
  }
  const upper = code.toUpperCase();
  return String.fromCodePoint(
    0x1f1e6 + upper.charCodeAt(0) - 65,
    0x1f1e6 + upper.charCodeAt(1) - 65
  );
}

function flagFromTimezone(timezone) {
  const defaultMatch = DEFAULT_WORLD_CLOCK_LOCATIONS.find(function (location) {
    return location.timezone === timezone;
  });
  if (defaultMatch) {
    return defaultMatch.flag;
  }
  return flagFromCountryCode(TIMEZONE_COUNTRY[timezone]);
}

function parseTimezoneInput(value) {
  const text = String(value || "").trim();
  if (!text) {
    return "";
  }
  if (isSupportedTimezone(text)) {
    return text;
  }

  const ianaMatch = text.match(
    /\b(?:Etc\/[A-Za-z0-9_+\-]+|[A-Za-z_]+\/[A-Za-z0-9_+\-]+(?:\/[A-Za-z0-9_+\-]+)?)\b/
  );
  if (ianaMatch && isSupportedTimezone(ianaMatch[0])) {
    return ianaMatch[0];
  }

  const separator = " / ";
  const separatorIndex = text.lastIndexOf(separator);
  if (separatorIndex !== -1) {
    const timezone = text.slice(separatorIndex + separator.length).trim();
    if (isSupportedTimezone(timezone)) {
      return timezone;
    }
  }

  const supported = getSupportedTimezones();
  const cityMatches = supported.filter(function (timezone) {
    return cityFromTimezone(timezone).toLowerCase() === text.toLowerCase();
  });
  if (cityMatches.length === 1) {
    return cityMatches[0];
  }

  const abbreviation = abbreviationKey(text);
  if (PRIMARY_ABBREVIATION_ZONES[abbreviation]) {
    const primary = PRIMARY_ABBREVIATION_ZONES[abbreviation];
    if (isSupportedTimezone(primary) || primary === "UTC") {
      if (isSupportedTimezone(primary)) {
        return primary;
      }
      if (isSupportedTimezone("Etc/UTC")) {
        return "Etc/UTC";
      }
    }
  }

  const queryMatches = filterTimezones(text);
  if (queryMatches.length === 1) {
    return queryMatches[0];
  }

  return "";
}

function createClockId() {
  return "clock-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
}

function locationFromTimezone(timezone, id) {
  return {
    id: id || createClockId(),
    timezone: timezone,
    label: labelFromTimezone(timezone),
    flag: flagFromTimezone(timezone),
  };
}

function normalizeLocation(raw, usedIds) {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const timezone = isSupportedTimezone(raw.timezone)
    ? raw.timezone
    : parseTimezoneInput(raw.timezone);
  if (!timezone) {
    return null;
  }

  let id = typeof raw.id === "string" && raw.id.trim() ? raw.id.trim() : createClockId();
  if (usedIds.has(id)) {
    id = createClockId();
  }
  usedIds.add(id);

  const defaultMatch = DEFAULT_WORLD_CLOCK_LOCATIONS.find(function (location) {
    return location.id === id && location.timezone === timezone;
  });

  return {
    id: id,
    timezone: timezone,
    label:
      defaultMatch && raw.label === defaultMatch.label
        ? defaultMatch.label
        : typeof raw.label === "string" && raw.label.trim()
          ? raw.label.trim()
          : labelFromTimezone(timezone),
    flag:
      typeof raw.flag === "string" && raw.flag
        ? raw.flag
        : defaultMatch
          ? defaultMatch.flag
          : flagFromTimezone(timezone),
  };
}

function normalizeWorldClockLocations(saved) {
  if (!Array.isArray(saved) || saved.length === 0) {
    return cloneDefaultLocations();
  }

  const usedIds = new Set();
  const locations = [];
  saved.forEach(function (raw) {
    if (locations.length >= MAX_WORLD_CLOCKS) {
      return;
    }
    const location = normalizeLocation(raw, usedIds);
    if (location) {
      locations.push(location);
    }
  });

  if (locations.length === 0) {
    return cloneDefaultLocations();
  }

  return locations;
}

function defaultWorkHours() {
  return { start: DEFAULT_WORK_HOURS.start, end: DEFAULT_WORK_HOURS.end };
}

function migrateWorkHoursSettings(savedSettings, locations) {
  const settings = {};
  const source = savedSettings && typeof savedSettings === "object" ? savedSettings : {};

  locations.forEach(function (location) {
    const saved = source[location.id];
    settings[location.id] = {
      start: saved && saved.start ? saved.start : DEFAULT_WORK_HOURS.start,
      end: saved && saved.end ? saved.end : DEFAULT_WORK_HOURS.end,
    };
  });

  return settings;
}

const PREFERRED_ADD_TIMEZONES = [
  "America/Chicago",
  "America/Denver",
  "Europe/London",
  "Europe/Paris",
  "Asia/Tokyo",
  "America/Toronto",
  "Australia/Melbourne",
  "Pacific/Auckland",
];

function nextAvailableTimezone(locations) {
  const used = new Set(
    (locations || []).map(function (location) {
      return location.timezone;
    })
  );

  let localTimezone = "";
  try {
    localTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch (error) {
    localTimezone = "";
  }

  if (localTimezone && isSupportedTimezone(localTimezone) && !used.has(localTimezone)) {
    return localTimezone;
  }

  for (let index = 0; index < PREFERRED_ADD_TIMEZONES.length; index += 1) {
    const timezone = PREFERRED_ADD_TIMEZONES[index];
    if (isSupportedTimezone(timezone) && !used.has(timezone)) {
      return timezone;
    }
  }

  const supported = getSupportedTimezones();
  for (let index = 0; index < supported.length; index += 1) {
    if (!used.has(supported[index])) {
      return supported[index];
    }
  }

  return supported[0] || DEFAULT_WORLD_CLOCK_LOCATIONS[0].timezone;
}

function canAddWorldClock(locations) {
  return Array.isArray(locations) && locations.length < MAX_WORLD_CLOCKS;
}

function canRemoveWorldClock(locations) {
  return Array.isArray(locations) && locations.length > 1;
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export {
  MAX_WORLD_CLOCKS,
  DEFAULT_WORK_HOURS,
  DEFAULT_WORLD_CLOCK_LOCATIONS,
  cloneDefaultLocations,
  getSupportedTimezones,
  isSupportedTimezone,
  cityFromTimezone,
  labelFromTimezone,
  displayTimezone,
  countryCodeFromTimezone,
  countryNameFromTimezone,
  timezoneSelectLabel,
  timezoneFieldLabel,
  groupedTimezonesForSelect,
  timezoneMatchesQuery,
  filterTimezones,
  flagFromTimezone,
  parseTimezoneInput,
  createClockId,
  locationFromTimezone,
  normalizeWorldClockLocations,
  defaultWorkHours,
  migrateWorkHoursSettings,
  nextAvailableTimezone,
  PREFERRED_ADD_TIMEZONES,
  canAddWorldClock,
  canRemoveWorldClock,
  escapeHtml,
};
