import {
  contextFromStorage,
  formTicketURL,
  historyEntries,
  historyHref,
  normalizeJiraSiteInput,
  parseTicketUrl,
  rememberTicket,
  resolveForAddressBar,
  resolveForPopup,
  resolveTicket,
  validateProjectKey,
} from "../../ticket.js";

const SITE_A = "https://a.atlassian.net";
const SITE_B = "https://b.atlassian.net";

function baseItems(overrides) {
  return {
    useURL: SITE_A,
    useDefaultProject: "STACK",
    useSecondaryURL: SITE_B,
    useSecondaryProject: "OPS",
    useProjectTracker: 1,
    useAllowUnderscores: false,
    ...overrides,
  };
}

function expectSame(text, items, expected) {
  const context = contextFromStorage(items);
  const popup = resolveForPopup(text, context);
  const addressBar = resolveForAddressBar(text, context);

  expect(addressBar).toEqual(popup);

  if (expected.status && expected.status !== "ok") {
    expect(popup.status).toBe(expected.status);
    expect(popup.message).toBe(expected.message);
    expect(popup.ticket).toBeNull();
    return;
  }

  expect(popup.status).toBe("ok");
  expect(popup.ticket).toBe(expected.ticket);
  expect(popup.url).toBe(expected.url);
  expect(popup.message).toBe(`Open ${expected.ticket} on ${new URL(expected.url).host}`);
  expect(formTicketURL(popup.url, popup.ticket)).toBe(
    `${expected.url}/browse/${expected.ticket}`
  );
}

describe("ticket resolution", function () {
  describe("must change", function () {
    const items = baseItems();

    it("opens STACK 123 from both entry points", function () {
      expectSame("STACK 123", items, { ticket: "STACK-123", url: SITE_A });
    });

    it("treats an en dash as a hyphen", function () {
      expectSame("GTB\u2013123", items, { ticket: "GTB-123", url: SITE_A });
    });

    it("treats an em dash as a hyphen", function () {
      expectSame("GTB\u2014123", items, { ticket: "GTB-123", url: SITE_A });
    });

    it("keeps digits that belong to the project key", function () {
      expectSame("ABC123-45", items, { ticket: "ABC123-45", url: SITE_A });
      expectSame("CORE222-31", items, { ticket: "CORE222-31", url: SITE_A });
    });

    it("keeps the project when a space separates the number", function () {
      expectSame("core12  34", items, { ticket: "CORE12-34", url: SITE_A });
    });

    it("allows spaces around a dash", function () {
      expectSame("core -12", items, { ticket: "CORE-12", url: SITE_A });
      expectSame("core- 1", items, { ticket: "CORE-1", url: SITE_A });
    });

    it("opens a configured project on its own site", function () {
      expectSame("OPS-45", items, { ticket: "OPS-45", url: SITE_B });
      expectSame("ops45", items, { ticket: "OPS-45", url: SITE_B });
    });

    it("opens a pasted ticket URL on the matching site", function () {
      expectSame("https://b.atlassian.net/browse/OPS-45", items, {
        ticket: "OPS-45",
        url: SITE_B,
      });
    });

    it("opens STACK-123 on site A even when OPS is selected", function () {
      expectSame("STACK-123", baseItems({ useProjectTracker: 2 }), {
        ticket: "STACK-123",
        url: SITE_A,
      });
    });

    it("keeps STACK123 as STACK-123 whether underscores are on or off", function () {
      expectSame("STACK123", items, { ticket: "STACK-123", url: SITE_A });
      expectSame("STACK123", baseItems({ useAllowUnderscores: true }), {
        ticket: "STACK-123",
        url: SITE_A,
      });
    });

    it("rejects hello with the same message in both places", function () {
      expectSame("hello", items, {
        status: "invalid",
        message: "Invalid ticket entered.",
      });
    });

    it("asks for setup before any site is configured", function () {
      expectSame("123", {}, {
        status: "setup",
        message: "Set up your Jira site first.",
      });
      expectSame("STACK-123", {}, {
        status: "setup",
        message: "Set up your Jira site first.",
      });
    });
  });

  describe("underscore setting off", function () {
    const items = baseItems();

    it("treats an underscore as a word break", function () {
      const cases = [
        "feature_STACK-123",
        "feature_STACK-123_fix_login",
        "STACK-123_fix_login",
        "STACK_123",
        "feature_GTB-123",
      ];
      const expected = {
        "feature_STACK-123": "STACK-123",
        "feature_STACK-123_fix_login": "STACK-123",
        "STACK-123_fix_login": "STACK-123",
        STACK_123: "STACK-123",
        "feature_GTB-123": "GTB-123",
      };
      cases.forEach(function (text) {
        expectSame(text, items, { ticket: expected[text], url: SITE_A });
      });
    });

    it("reads underscore project text as separate words", function () {
      expectSame("A8SIT2_IRM-33", items, { ticket: "IRM-33", url: SITE_A });
      expectSame("A8SIT2_IRM 33", items, { ticket: "IRM-33", url: SITE_A });
      expectSame("A8SIT2_IRM33", items, { ticket: "IRM-33", url: SITE_A });
      expectSame("MY_EXAMPLE_PROJECT-182", items, {
        ticket: "PROJECT-182",
        url: SITE_A,
      });
      expectSame("MY_EXAMPLE_PROJECT182", items, {
        ticket: "PROJECT-182",
        url: SITE_A,
      });
      expectSame("my_example_project 182", items, {
        ticket: "PROJECT-182",
        url: SITE_A,
      });
      expectSame("R2_D2_D3-5", items, { ticket: "D3-5", url: SITE_A });
      expectSame("PRODUCT_2013", items, { ticket: "PRODUCT-2013", url: SITE_A });
      expectSame("PRODUCT_2013-2024", items, {
        ticket: "PRODUCT-2013",
        url: SITE_A,
      });
      expectSame("PRODUCT_2013 2024", items, {
        ticket: "PRODUCT-2013",
        url: SITE_A,
      });
    });

    it("refuses to save an underscore project key", function () {
      ["A8SIT2_IRM", "MY_EXAMPLE_PROJECT", "PRODUCT_2013", "R2_D2_D3"].forEach(
        function (key) {
          const result = validateProjectKey(key, false);
          expect(result.ok).toBe(false);
          expect(result.reason).toBe("underscore");
        }
      );
    });
  });

  describe("underscore setting on", function () {
    const withIrm = baseItems({
      useAllowUnderscores: true,
      useSecondaryURL: SITE_B,
      useSecondaryProject: "A8SIT2_IRM",
    });
    const withoutIrm = baseItems({ useAllowUnderscores: true });

    it("saves the full project key", function () {
      ["A8SIT2_IRM", "MY_EXAMPLE_PROJECT", "PRODUCT_2013", "R2_D2_D3"].forEach(
        function (key) {
          expect(validateProjectKey(key, true)).toEqual({ ok: true, key });
        }
      );
    });

    it("opens a number on an underscore project", function () {
      expectSame(
        "33",
        baseItems({
          useAllowUnderscores: true,
          useDefaultProject: "A8SIT2_IRM",
        }),
        { ticket: "A8SIT2_IRM-33", url: SITE_A }
      );
      expectSame("33", { ...withIrm, useProjectTracker: 2 }, {
        ticket: "A8SIT2_IRM-33",
        url: SITE_B,
      });
    });

    it("opens a configured underscore key on its own site", function () {
      expectSame("A8SIT2_IRM-33", withIrm, {
        ticket: "A8SIT2_IRM-33",
        url: SITE_B,
      });
      expectSame("A8SIT2_IRM 33", withIrm, {
        ticket: "A8SIT2_IRM-33",
        url: SITE_B,
      });
      expectSame("A8SIT2_IRM33", withIrm, {
        ticket: "A8SIT2_IRM-33",
        url: SITE_B,
      });
      expectSame("A8SIT2_IRM\u201333", withIrm, {
        ticket: "A8SIT2_IRM-33",
        url: SITE_B,
      });
    });

    it("keeps an unconfigured underscore key as typed", function () {
      expectSame("MY_EXAMPLE_PROJECT-182", withoutIrm, {
        ticket: "MY_EXAMPLE_PROJECT-182",
        url: SITE_A,
      });
      expectSame("my_example_project 182", withoutIrm, {
        ticket: "MY_EXAMPLE_PROJECT-182",
        url: SITE_A,
      });
      expectSame("MY_EXAMPLE_PROJECT182", withoutIrm, {
        ticket: "MY_EXAMPLE_PROJECT-182",
        url: SITE_A,
      });
      expectSame("PRODUCT_2013-2024", withoutIrm, {
        ticket: "PRODUCT_2013-2024",
        url: SITE_A,
      });
      expectSame("PRODUCT_2013 2024", withoutIrm, {
        ticket: "PRODUCT_2013-2024",
        url: SITE_A,
      });
      expectSame("R2_D2_D3-5", withoutIrm, {
        ticket: "R2_D2_D3-5",
        url: SITE_A,
      });
      expectSame("PRODUCT_2013", withoutIrm, {
        status: "invalid",
        message: "Invalid ticket entered.",
      });
    });

    it("pulls a configured key out of messy text", function () {
      expectSame("feature_STACK-123", withIrm, {
        ticket: "STACK-123",
        url: SITE_A,
      });
      expectSame("feature_STACK-123_fix_login", withIrm, {
        ticket: "STACK-123",
        url: SITE_A,
      });
      expectSame("STACK-123_fix_login", withIrm, {
        ticket: "STACK-123",
        url: SITE_A,
      });
      expectSame("STACK_123", withIrm, { ticket: "STACK-123", url: SITE_A });
      expectSame("see STACK-123 please", withIrm, {
        ticket: "STACK-123",
        url: SITE_A,
      });
      expectSame("fix_A8SIT2_IRM-33", withIrm, {
        ticket: "A8SIT2_IRM-33",
        url: SITE_B,
      });
      expectSame("feature_GTB-123", withIrm, {
        ticket: "FEATURE_GTB-123",
        url: SITE_A,
      });
    });
  });

  describe("must stay the same", function () {
    [false, true].forEach(function (allowUnderscores) {
      const label = allowUnderscores ? "on" : "off";
      const items = baseItems({ useAllowUnderscores: allowUnderscores });

      it("keeps the documented results with underscores " + label, function () {
        expectSame("123", items, { ticket: "STACK-123", url: SITE_A });
        expectSame("45", baseItems({
          useAllowUnderscores: allowUnderscores,
          useProjectTracker: 2,
        }), { ticket: "OPS-45", url: SITE_B });
        expectSame("STACK-123", items, { ticket: "STACK-123", url: SITE_A });
        expectSame("stack123", items, { ticket: "STACK-123", url: SITE_A });
        expectSame("K4OPS-123", items, { ticket: "K4OPS-123", url: SITE_A });
        expectSame("CORE245", items, { ticket: "CORE-245", url: SITE_A });
      });
    });
  });

  describe("earlier reported cases", function () {
    const items = baseItems();

    it("keeps project keys that contain numbers", function () {
      expectSame("R2D2-33", items, { ticket: "R2D2-33", url: SITE_A });
      expectSame("CORE2-31", items, { ticket: "CORE2-31", url: SITE_A });
      expectSame("CORE22-31", items, { ticket: "CORE22-31", url: SITE_A });
      expectSame("DEV00US-321", items, { ticket: "DEV00US-321", url: SITE_A });
      expectSame("K4OPS-22", items, { ticket: "K4OPS-22", url: SITE_A });
      expectSame("DEV00 EU-31", items, { ticket: "EU-31", url: SITE_A });
    });

    it("still reads a leading number as the selected project", function () {
      expectSame("2013PROJECT", items, { ticket: "STACK-2013", url: SITE_A });
      expectSame("-12", items, { ticket: "STACK-12", url: SITE_A });
      expectSame("+88", items, { ticket: "STACK-88", url: SITE_A });
      expectSame("0123", items, { ticket: "STACK-0123", url: SITE_A });
    });

    it("reads a ticket key out of a link", function () {
      expectSame("http://qunitjs.com/intro/core-123", items, {
        ticket: "CORE-123",
        url: SITE_A,
      });
      expectSame("http://qunitjs.com/intro/core222-123", items, {
        ticket: "CORE222-123",
        url: SITE_A,
      });
    });
  });

  describe("history and setup helpers", function () {
    it("keeps old string history and new entries with a site", function () {
      const entries = historyEntries([
        "STACK-1",
        { ticket: "OPS-45", url: SITE_B },
      ]);
      expect(historyHref(entries[0], SITE_A)).toBe(SITE_A + "/browse/STACK-1");
      expect(historyHref(entries[1], SITE_A)).toBe(SITE_B + "/browse/OPS-45");
    });

    it("moves a repeated ticket to the top and keeps ten", function () {
      let history = [];
      for (let index = 1; index <= 11; index += 1) {
        history = rememberTicket(history, "STACK-" + index, SITE_A);
      }
      history = rememberTicket(history, "STACK-2", SITE_A);
      expect(history.length).toBe(10);
      expect(history[0]).toEqual({ ticket: "STACK-2", url: SITE_A });
      expect(history.some(function (entry) {
        return entry.ticket === "STACK-1";
      })).toBe(false);
    });

    it("splits a pasted ticket URL into site and project", function () {
      expect(parseTicketUrl("https://b.atlassian.net/browse/OPS-45")).toEqual({
        url: SITE_B,
        project: "OPS",
      });
    });

    it("fills the site and project from common Jira links", function () {
      expect(normalizeJiraSiteInput("b.atlassian.net")).toEqual({
        url: SITE_B,
        project: null,
      });
      expect(
        normalizeJiraSiteInput(
          "https://b.atlassian.net/jira/software/projects/OPS/boards/12"
        )
      ).toEqual({
        url: SITE_B,
        project: "OPS",
      });
      expect(
        normalizeJiraSiteInput("https://b.atlassian.net/issues/OPS-45?src=conf")
      ).toEqual({
        url: SITE_B,
        project: "OPS",
      });
      expect(
        normalizeJiraSiteInput(
          "https://jira.example.com/jira/browse/OPS-45"
        )
      ).toEqual({
        url: "https://jira.example.com/jira",
        project: "OPS",
      });
      expect(normalizeJiraSiteInput("https://jira.example.com/jira")).toEqual({
        url: "https://jira.example.com/jira",
        project: null,
      });
      expect(
        parseTicketUrl("https://jira.example.com/jira/browse/OPS-45")
      ).toEqual({
        url: "https://jira.example.com/jira",
        project: "OPS",
      });
    });

    it("does not treat an address-bar space as encoded text", function () {
      const context = contextFromStorage(baseItems());
      const raw = resolveTicket("STACK 123", context);
      const encoded = resolveTicket(encodeURIComponent("STACK 123"), context);
      expect(raw.ticket).toBe("STACK-123");
      expect(encoded.ticket).not.toBe("STACK-123");
    });
  });
});
