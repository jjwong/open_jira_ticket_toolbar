import {
  DEFAULT_WORLD_CLOCK_LOCATIONS,
  MAX_WORLD_CLOCKS,
  canAddWorldClock,
  canRemoveWorldClock,
  cloneDefaultLocations,
  displayTimezone,
  filterTimezones,
  groupedTimezonesForSelect,
  labelFromTimezone,
  timezoneMatchesQuery,
  timezoneFieldLabel,
  timezoneSelectLabel,
  migrateWorkHoursSettings,
  nextAvailableTimezone,
  normalizeWorldClockLocations,
  parseTimezoneInput,
} from "../../worldClock.js";

describe("world clock locations", function () {
  it("keeps the original six clocks as the default list", function () {
    const locations = cloneDefaultLocations();
    expect(locations.length).toBe(6);
    expect(locations.map(function (location) {
      return location.id;
    })).toEqual(["LA", "NY", "UTC", "India", "Singapore", "Sydney"]);
    expect(locations[0].timezone).toBe("America/Los_Angeles");
    expect(locations[2].label).toBe("UTC");
    expect(locations[3].label).toBe("India");
  });

  it("uses the default clocks when nothing is saved", function () {
    expect(normalizeWorldClockLocations(undefined)).toEqual(
      DEFAULT_WORLD_CLOCK_LOCATIONS
    );
    expect(normalizeWorldClockLocations([])).toEqual(
      DEFAULT_WORLD_CLOCK_LOCATIONS
    );
  });

  it("caps a saved list at 6 clocks", function () {
    const saved = [];
    for (let index = 0; index < 8; index += 1) {
      saved.push({
        id: "clock-" + index,
        timezone: "America/Chicago",
        label: "Chicago",
      });
    }

    const locations = normalizeWorldClockLocations(saved);
    expect(locations.length).toBe(MAX_WORLD_CLOCKS);
    expect(canAddWorldClock(locations)).toBe(false);
    expect(canRemoveWorldClock(locations)).toBe(true);
  });

  it("allows removing down to one clock", function () {
    expect(canRemoveWorldClock(cloneDefaultLocations())).toBe(true);
    expect(
      canRemoveWorldClock([{ id: "LA", timezone: "America/Los_Angeles" }])
    ).toBe(false);
    expect(canAddWorldClock([{ id: "LA", timezone: "America/Los_Angeles" }])).toBe(
      true
    );
  });

  it("derives a city label from a timezone", function () {
    expect(labelFromTimezone("America/Chicago")).toBe("Chicago");
    expect(labelFromTimezone("America/Argentina/Buenos_Aires")).toBe(
      "Buenos Aires"
    );
    expect(labelFromTimezone("America/Los_Angeles")).toBe("Los Angeles");
    expect(displayTimezone("America/Chicago")).toBe(
      "Chicago / America/Chicago"
    );
  });

  it("builds dropdown labels with timezone and country", function () {
    expect(timezoneSelectLabel("America/Chicago")).toContain(
      "Chicago / America/Chicago"
    );
    expect(timezoneSelectLabel("America/Chicago")).toContain("United States");
    expect(timezoneFieldLabel("America/New_York")).toBe("New York (United States)");
    expect(timezoneFieldLabel("America/Danmarkshavn")).toBe("UTC");
  });

  it("groups dropdown timezones by region and keeps the current clock", function () {
    const groups = groupedTimezonesForSelect("America/Danmarkshavn");
    const america = groups.find(function (group) {
      return group.region === "America";
    });
    expect(america).toBeDefined();
    expect(america.timezones).toContain("America/Danmarkshavn");
    expect(america.timezones).toContain("America/Chicago");
  });

  it("reads a timezone from the searchable display value", function () {
    expect(parseTimezoneInput("Chicago / America/Chicago")).toBe(
      "America/Chicago"
    );
    expect(parseTimezoneInput("America/Chicago")).toBe("America/Chicago");
    expect(
      parseTimezoneInput("🇺🇸 New York / America/New_York (United States)")
    ).toBe("America/New_York");
  });

  it("finds New York and EST from timezone search", function () {
    expect(timezoneMatchesQuery("America/New_York", "New York")).toBe(true);
    expect(timezoneMatchesQuery("America/New_York", "EST")).toBe(true);
    expect(filterTimezones("EST")[0]).toBe("America/New_York");
    expect(filterTimezones("EST")).not.toContain("Europe/Budapest");
    expect(timezoneMatchesQuery("Europe/Budapest", "EST")).toBe(false);
    expect(parseTimezoneInput("EST")).toBe("America/New_York");
    expect(parseTimezoneInput("New York")).toBe("America/New_York");
    expect(
      parseTimezoneInput("UTC / America/Danmarkshavn")
    ).toBe("America/Danmarkshavn");
  });

  it("keeps old work hour keys for the default clocks", function () {
    const settings = migrateWorkHoursSettings(
      {
        LA: { start: "08:00", end: "16:00" },
        NY: { start: "10:00", end: "18:00" },
        UTC: { start: "09:00", end: "17:00" },
        India: { start: "09:30", end: "18:30" },
        Singapore: { start: "09:00", end: "17:00" },
        Sydney: { start: "09:00", end: "17:00" },
      },
      cloneDefaultLocations()
    );

    expect(settings.LA).toEqual({ start: "08:00", end: "16:00" });
    expect(settings.NY).toEqual({ start: "10:00", end: "18:00" });
    expect(settings.India).toEqual({ start: "09:30", end: "18:30" });
  });

  it("picks a common unused timezone when adding a clock", function () {
    const timezone = nextAvailableTimezone(cloneDefaultLocations());
    expect(timezone).not.toBe("Africa/Abidjan");
    expect(
      cloneDefaultLocations().some(function (location) {
        return location.timezone === timezone;
      })
    ).toBe(false);
  });

  it("gives a new clock the default work hours", function () {
    const locations = cloneDefaultLocations().slice(0, 1);
    locations.push({
      id: "clock-chicago",
      timezone: "America/Chicago",
      label: "Chicago",
    });

    const settings = migrateWorkHoursSettings(
      { LA: { start: "08:00", end: "16:00" } },
      locations
    );

    expect(settings.LA).toEqual({ start: "08:00", end: "16:00" });
    expect(settings["clock-chicago"]).toEqual({
      start: "09:00",
      end: "17:00",
    });
  });
});
