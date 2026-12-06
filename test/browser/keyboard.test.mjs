import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { A11Y_CONTRACTS } from "../../src/a11y/contracts.ts";
import { buildPage, launch } from "./harness.mjs";

/**
 * Keyboard behaviour in a real Chromium: real focus, real Tab order, the real stylesheet. The
 * jsdom suite (`src/a11y/contracts.spec.tsx`) presses every key a contract lists; this one
 * repeats the five families where a layout engine and a focus engine decide the outcome:
 * menus, dialogs, tabs, tables and selection.
 */

const PALETTE = { theme: "facet", mode: "light" };

let built;
let browser;
let page;

before(async () => {
  built = await buildPage();
  browser = await launch();
  page = await browser.newPage({ viewport: { width: 1000, height: 800 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.errors = errors;
});

after(async () => {
  await browser?.close();
  await built?.cleanup();
});

/**
 * A fresh page per scenario: after a reload nothing is left of the last one, neither state nor
 * the point where Chromium resumes sequential focus navigation.
 */
const show = async (name) => {
  await page.goto(built.url);
  await page.evaluate(
    ([scenario, palette]) => window.show("scenario", scenario, palette),
    [name, PALETTE],
  );
};

/** What holds the focus: the accessible-ish name of the element, or its text. */
const focused = () =>
  page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return "body";
    return el.getAttribute("aria-label") ?? el.textContent.trim().replace(/\s+/g, " ");
  });

const press = (...keys) =>
  keys.reduce((p, key) => p.then(() => page.keyboard.press(key)), Promise.resolve());

/** A focus indicator the eye can see: an outline, or a ring drawn as a shadow or border. */
const hasFocusRing = () =>
  page.evaluate(() => {
    const el = document.activeElement;
    const style = getComputedStyle(el);
    const outline = style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0;
    const shadow = style.boxShadow !== "none";
    return { outline, shadow, matches: el.matches(":focus-visible") };
  });

async function assertFocusRing(label) {
  const ring = await hasFocusRing();
  assert.ok(ring.matches, `${label}: keyboard focus matches :focus-visible`);
  assert.ok(ring.outline || ring.shadow, `${label}: the focused element draws a focus indicator`);
}

/** Every `<component>#<id>` a test claims to repeat must be a real contract entry. */
function covers(...ids) {
  for (const id of ids) {
    const [key, interaction] = id.split("#");
    assert.ok(
      A11Y_CONTRACTS[key]?.keyboard.some((k) => k.id === interaction),
      `${id} is not in the accessibility contract`,
    );
  }
}

describe("menus", () => {
  it("opens on an item, walks the items, wraps, and gives the focus back on Escape", async () => {
    covers("root:Menu#arrows", "root:Menu#ends", "root:Menu#escape", "root:Menu#activate");
    await show("menu");
    await press("Tab");
    assert.equal(await focused(), "Actions");
    await assertFocusRing("menu trigger");
    await press("ArrowDown");
    assert.equal(await focused(), "Open");
    await assertFocusRing("menu item");
    await press("ArrowDown");
    assert.equal(await focused(), "Rename");
    await press("End");
    assert.equal(await focused(), "Delete");
    await press("ArrowDown");
    assert.equal(await focused(), "Open");
    await press("ArrowUp");
    assert.equal(await focused(), "Delete");
    await press("Home");
    assert.equal(await focused(), "Open");
    await press("Escape");
    assert.equal(await page.locator('[role="menu"]').count(), 0);
    assert.equal(await focused(), "Actions");
  });

  it("opens on the last item with ArrowUp and activates an item with Enter", async () => {
    await show("menu");
    await press("Tab", "ArrowUp");
    assert.equal(await focused(), "Delete");
    await press("ArrowUp", "Enter");
    assert.equal(await page.locator("[data-testid=picked]").textContent(), "Rename");
    assert.equal(await page.locator('[role="menu"]').count(), 0);
    assert.equal(await focused(), "Actions");
  });

  it("opens with Enter on an item and with a click on no item", async () => {
    await show("menu");
    await press("Tab", "Enter");
    assert.equal(await focused(), "Open");
    await press("Escape");
    await page.getByRole("button", { name: "Actions" }).click();
    assert.equal(await page.locator('[role="menu"]').count(), 1);
    assert.equal(await focused(), "Actions");
  });

  it("opens a menu button, picks a role, and leaves the menu with Tab", async () => {
    covers(
      "root:MenuButton#open",
      "root:MenuButton#pick",
      "root:MenuButton#escape",
      "root:MenuButton#tab",
    );
    await show("menu-button");
    await press("Tab");
    assert.equal(await focused(), "Developer");
    await assertFocusRing("menu button");
    await press("ArrowDown");
    assert.equal(await focused(), "Developer");
    assert.equal(await page.locator('[role="menuitemradio"][aria-checked="true"]').count(), 1);
    await press("ArrowDown", "Enter");
    assert.equal(await page.locator('[role="menu"]').count(), 0);
    assert.equal(await focused(), "Lead");
    await press("Enter", "Escape");
    assert.equal(await page.locator('[role="menu"]').count(), 0);
    assert.equal(await focused(), "Lead");
    await press("ArrowUp");
    assert.equal(await focused(), "Support");
    await press("Tab");
    assert.equal(await page.locator('[role="menu"]').count(), 0);
    assert.equal(await focused(), "After");
  });

  it("closes a menu button opened by a click with Escape and with Tab", async () => {
    await show("menu-button");
    const trigger = page.getByRole("button", { name: "Developer" });
    await trigger.click();
    assert.equal(await page.locator('[role="menu"]').count(), 1);
    await press("Escape");
    assert.equal(await page.locator('[role="menu"]').count(), 0);
    assert.equal(await focused(), "Developer");
    await trigger.click();
    await press("Tab");
    assert.equal(await page.locator('[role="menu"]').count(), 0);
    assert.equal(await focused(), "After");
  });

  it("opens the breadcrumb siblings on the search field and closes them with Escape", async () => {
    covers("root:Breadcrumbs#open-siblings", "root:Breadcrumbs#escape");
    await show("breadcrumbs");
    await press("Tab", "Tab", "Enter");
    assert.equal(await focused(), "Find a sibling");
    await press("Escape");
    assert.equal(await page.locator('[role="menu"]').count(), 0);
    assert.equal(await focused(), "Show siblings");
  });
});

describe("dialogs and sheets", () => {
  for (const [name, opener, title, key] of [
    ["dialog", "Open dialog", "Rename", "root:Dialog"],
    ["sheet", "Open sheet", "Details", "root:Sheet"],
    ["more", "Open more", "More", "root:MoreSheet"],
  ]) {
    it(`${name}: takes the focus, keeps Tab inside, returns the focus on Escape`, async () => {
      covers(`${key}#escape`, `${key}#trap`);
      await show(name);
      await press("Tab");
      assert.equal(await focused(), opener);
      await press("Enter");
      const dialog = page.getByRole("dialog", { name: title });
      await dialog.waitFor();
      assert.ok(
        await dialog.evaluate((el) => el.contains(document.activeElement)),
        "focus is inside",
      );
      for (let i = 0; i < 9; i++) {
        await press("Tab");
        assert.ok(
          await dialog.evaluate((el) => el.contains(document.activeElement)),
          `Tab ${i + 1} stays inside`,
        );
      }
      for (let i = 0; i < 9; i++) {
        await press("Shift+Tab");
        assert.ok(
          await dialog.evaluate((el) => el.contains(document.activeElement)),
          `Shift+Tab ${i + 1} stays inside`,
        );
      }
      await assertFocusRing(`${name} control`);
      await press("Escape");
      assert.equal(await page.getByRole("dialog").count(), 0);
      assert.equal(await focused(), opener);
    });
  }

  it("dialog: puts the first focus on the marked field and saves with the keyboard", async () => {
    await show("dialog");
    await press("Tab", "Enter");
    assert.equal(await page.evaluate(() => document.activeElement.tagName), "INPUT");
    await page.keyboard.type("Orders");
    await press("Tab", "Tab", "Enter");
    assert.equal(await page.locator("[data-testid=saved]").textContent(), "saved");
    assert.equal(await focused(), "Open dialog");
  });

  it("more: moves the exclusive choice with the arrows", async () => {
    covers("root:MoreSheet#choice");
    await show("more");
    await press("Tab", "Enter");
    await page.getByRole("radio", { name: "Reader" }).focus();
    await press("ArrowRight");
    assert.equal(await focused(), "Editor");
    assert.equal(await page.locator("[data-testid=role]").textContent(), "editor");
  });
});

describe("tooltip", () => {
  it("places the close button's tooltip inside the window once the sheet has slid in", async () => {
    // Motion on: the sheet's entrance moves the close button after its tooltip has appeared.
    const moving = await browser.newPage({ viewport: { width: 1000, height: 800 } });
    try {
      await moving.goto(built.url);
      await moving.evaluate(
        ([scenario, palette]) => window.show("scenario", scenario, palette),
        ["sheet-tooltip", PALETTE],
      );
      await moving.keyboard.press("Tab");
      await moving.keyboard.press("Enter");
      const sheet = moving.getByRole("dialog", { name: "Details" });
      await sheet.waitFor();
      const close = sheet.getByRole("button", { name: "Close" });
      // The sheet moves the focus in; Tab walks to the close button if it went elsewhere.
      for (let i = 0; i < 4 && !(await close.evaluate((el) => el === document.activeElement)); i++)
        await moving.keyboard.press("Tab");
      const tip = moving.locator('[role="tooltip"][data-ready="yes"]');
      await tip.waitFor();
      assert.equal(await tip.textContent(), "Close");
      // Wait for the sheet's entrance to end, then read where everything is.
      await sheet.evaluate((el) =>
        Promise.all(el.getAnimations().map((animation) => animation.finished)),
      );
      await moving.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
      );
      const geometry = await moving.evaluate(() => {
        const tipEl = document.querySelector('[role="tooltip"]');
        const button = document.activeElement.getBoundingClientRect();
        const box = tipEl.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(tipEl);
        return {
          view: window.innerWidth,
          tip: { left: box.left, right: box.right, top: box.top, bottom: box.bottom },
          button: {
            centre: button.left + button.width / 2,
            top: button.top,
            bottom: button.bottom,
          },
          arrow: box.left + parseFloat(tipEl.style.getPropertyValue("--t-tip-arrow")),
          lines: range.getClientRects().length,
        };
      });
      assert.ok(geometry.tip.left >= 0 && geometry.tip.right <= geometry.view, "inside the window");
      assert.equal(geometry.lines, 1, "one line, not one letter per line");
      assert.ok(
        geometry.tip.bottom <= geometry.button.top || geometry.tip.top >= geometry.button.bottom,
        "beside the button, not over it",
      );
      // The arrow points at the button where the sheet left it, not where the sheet started.
      assert.ok(
        Math.abs(geometry.arrow - geometry.button.centre) <= 1,
        `arrow at ${geometry.arrow}, button centre at ${geometry.button.centre}`,
      );
    } finally {
      await moving.close();
    }
  });
});

describe("tabs", () => {
  for (const [name, list, key] of [
    ["tabs", "Sections", "root:Tabs"],
    ["area-tabs", "Area", "root:AreaBar"],
  ]) {
    it(`${name}: one tab stop, arrows and Home/End select and move`, async () => {
      covers(`${key}#arrows`, `${key}#ends`);
      await show(name);
      await press("Tab");
      assert.equal(await focused(), "One");
      await assertFocusRing("tab");
      await press("ArrowRight");
      assert.equal(await focused(), "Two");
      assert.equal(
        await page.getByRole("tab", { name: "Two" }).getAttribute("aria-selected"),
        "true",
      );
      assert.match(await page.getByRole("tabpanel").textContent(), /Panel two/);
      await press("End");
      assert.equal(await focused(), "Three");
      await press("ArrowRight");
      assert.equal(await focused(), "One");
      await press("ArrowLeft");
      assert.equal(await focused(), "Three");
      await press("Home");
      assert.equal(await focused(), "One");
      await press("Tab");
      assert.equal(
        await page.evaluate(() => !!document.activeElement.closest('[role="tablist"]')),
        false,
      );
      assert.equal(await page.getByRole("tablist", { name: list }).count(), 1);
    });
  }
});

describe("tables", () => {
  it("sorts by the header button and walks the rows with one tab stop", async () => {
    covers(
      "root:DataTable#sort",
      "root:DataTable#rows",
      "root:DataTable#row-ends",
      "root:DataTable#row-activate",
    );
    await show("table");
    const sizeHeader = page.getByRole("columnheader", { name: /Size/ });
    await page.getByRole("button", { name: /Size/ }).focus();
    await press("Enter");
    assert.equal(await sizeHeader.getAttribute("aria-sort"), "ascending");
    await press(" ");
    assert.equal(await sizeHeader.getAttribute("aria-sort"), "descending");
    assert.equal(
      await page.getByRole("columnheader", { name: /Name/ }).getAttribute("aria-sort"),
      "none",
    );
    await page.getByRole("button", { name: /Name/ }).focus();
    await press("Enter");
    // The next Tab stops are the other header button and exactly one row.
    await press("Tab");
    assert.match(await focused(), /^Size/);
    await press("Tab");
    const first = await focused();
    assert.match(first, /^Alpha/);
    await assertFocusRing("table row");
    await press("ArrowDown");
    assert.match(await focused(), /^Beta/);
    await press("End");
    assert.match(await focused(), /^Gamma/);
    await press("Home");
    assert.match(await focused(), /^Alpha/);
    await press("ArrowDown", "Enter");
    assert.equal(await page.locator("[data-testid=opened]").textContent(), "b");
    await press("Tab");
    assert.equal(await page.evaluate(() => !!document.activeElement.closest("tbody")), false);
  });
});

describe("selection", () => {
  it("segment: the arrows move and choose, disabled options are skipped, Home and End jump", async () => {
    covers("root:Segment#arrows", "root:Segment#ends");
    await show("selection");
    await press("Tab");
    assert.equal(await focused(), "List");
    await assertFocusRing("segment option");
    await press("ArrowRight");
    assert.equal(await focused(), "Grid");
    await press("ArrowRight");
    assert.equal(await focused(), "Board");
    await press("ArrowRight");
    assert.equal(await focused(), "List");
    await press("End");
    assert.equal(
      await page.getByRole("radio", { name: "Board" }).getAttribute("aria-checked"),
      "true",
    );
    await press("Home");
    assert.equal(
      await page.getByRole("radio", { name: "List" }).getAttribute("aria-checked"),
      "true",
    );
  });

  it("switch: Space and Enter move it", async () => {
    covers("root:Switch#toggle");
    await show("selection");
    const toggle = page.getByRole("switch", { name: "Notifications" });
    await toggle.focus();
    await press(" ");
    assert.equal(await toggle.getAttribute("aria-checked"), "true");
    await press("Enter");
    assert.equal(await toggle.getAttribute("aria-checked"), "false");
  });

  it("swatches: the arrows move the focus, Space chooses", async () => {
    covers("root:ColorSwatches#arrows", "root:ColorSwatches#choose");
    await show("selection");
    await page.getByRole("radio", { name: "Amber" }).focus();
    await press("ArrowRight");
    assert.equal(await focused(), "Blue");
    await press(" ");
    assert.equal(
      await page.getByRole("radio", { name: "Blue" }).getAttribute("aria-checked"),
      "true",
    );
  });

  it("chip: Space toggles the pressed state", async () => {
    await show("selection");
    const chip = page.getByRole("button", { name: "Mine only" });
    await chip.focus();
    await press(" ");
    assert.equal(await chip.getAttribute("aria-pressed"), "true");
  });

  it("toolbar: the arrows walk the tools", async () => {
    covers("root:Toolbar#arrows", "root:Toolbar#ends");
    await show("toolbar");
    await press("Tab");
    assert.equal(await focused(), "Find");
    await press("ArrowRight");
    assert.equal(await focused(), "Sort");
    await press("End");
    assert.equal(await focused(), "Delete");
    await press("Home");
    assert.equal(await focused(), "Find");
  });
});

describe("select and checkbox", () => {
  const colour = () => page.getByRole("combobox", { name: "Colour" });
  const active = () =>
    page.evaluate(() => {
      const trigger = document.querySelector('[role="combobox"]');
      const id = trigger.getAttribute("aria-activedescendant");
      return id
        ? document.getElementById(id).firstElementChild.firstElementChild.textContent
        : null;
    });
  const value = () => page.locator("[data-testid=colour]").textContent();
  const onTrigger = () =>
    page.evaluate(() => document.activeElement?.getAttribute("role") === "combobox");

  it("opens on the chosen option, walks and jumps, and chooses with Enter", async () => {
    covers(
      "root:Select#open",
      "root:Select#arrows",
      "root:Select#ends",
      "root:Select#choose",
      "root:Select#escape",
    );
    await show("select");
    await press("Tab");
    assert.ok(await onTrigger());
    await assertFocusRing("select");
    await press("ArrowDown");
    assert.equal(await colour().getAttribute("aria-expanded"), "true");
    assert.equal(await active(), "Drift");
    // The focus stays on the trigger; the ring moves to the active option.
    assert.ok(await onTrigger());
    const ring = await page.evaluate(() => ({
      trigger: getComputedStyle(document.activeElement).outlineStyle,
      option: getComputedStyle(document.querySelector('[data-keyboard="true"]')).outlineStyle,
    }));
    assert.deepEqual(ring, { trigger: "none", option: "solid" });
    await press("ArrowDown", "ArrowDown");
    assert.equal(await active(), "Authors");
    await press("Home");
    assert.equal(await active(), "Tests");
    await press("ArrowDown");
    assert.equal(await active(), "Drift", "the disabled option is skipped");
    await press("End", "Escape");
    assert.equal(await colour().getAttribute("aria-expanded"), "false");
    assert.equal(await value(), "drift");
    await press("Enter", "ArrowUp", "Enter");
    assert.equal(await value(), "tests");
    assert.ok(await onTrigger());
  });

  it("finds an option by its first letters and leaves with Tab, choosing it", async () => {
    covers("root:Select#type-ahead", "root:Select#tab");
    await show("select");
    await colour().focus();
    await press("a");
    assert.equal(await active(), "Age");
    await press("u");
    assert.equal(await active(), "Authors");
    await press("Tab");
    assert.equal(await colour().getAttribute("aria-expanded"), "false");
    assert.equal(await value(), "authors");
    assert.ok(
      await page
        .getByRole("checkbox", { name: "Code review" })
        .evaluate((el) => el === document.activeElement),
    );
  });

  it("opens with a click, picks with a click and closes on a press outside", async () => {
    await show("select");
    await colour().click();
    const list = page.getByRole("listbox", { name: "Colour" });
    assert.ok(await list.isVisible());
    // Measured after the list's entrance, which scales it in.
    await list.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    const widths = await page.evaluate(() => ({
      trigger: document.querySelector('[role="combobox"]').getBoundingClientRect().width,
      list: document.querySelector('[role="listbox"]').getBoundingClientRect().width,
    }));
    assert.ok(
      widths.list >= widths.trigger,
      `the list is at least as wide as the trigger: ${JSON.stringify(widths)}`,
    );
    await page.getByRole("option", { name: "Age" }).click();
    assert.equal(await value(), "age");
    assert.ok(await onTrigger());
    await colour().click();
    await page.mouse.click(990, 790);
    assert.equal(await list.isVisible(), false);
    assert.equal(await value(), "age");
  });

  it("opens its list above the trigger near the bottom of the window", async () => {
    await show("select");
    await page.evaluate(() => {
      const box = document.querySelector(".t-selectbox");
      box.parentElement.style.marginBlockStart = `${window.innerHeight - 120}px`;
    });
    await colour().click();
    const place = await page.evaluate(() => ({
      side: document.querySelector(".t-selectbox").dataset.side,
      listBottom: document.querySelector('[role="listbox"]').getBoundingClientRect().bottom,
      triggerTop: document.querySelector('[role="combobox"]').getBoundingClientRect().top,
    }));
    assert.equal(place.side, "top");
    assert.ok(place.listBottom <= place.triggerTop, "the list stands above the trigger");
  });

  it("places its open list again when the window changes size", async () => {
    await show("select");
    const viewport = page.viewportSize();
    await page.evaluate(() => {
      const box = document.querySelector(".t-selectbox");
      box.parentElement.style.marginBlockStart = `${window.innerHeight - 440}px`;
    });
    await colour().click();
    const side = () => page.evaluate(() => document.querySelector(".t-selectbox").dataset.side);
    assert.equal(await side(), "bottom");
    try {
      await page.setViewportSize({ width: viewport.width, height: viewport.height - 320 });
      await page.waitForFunction(
        () => document.querySelector(".t-selectbox").dataset.side === "top",
      );
      assert.equal(await side(), "top");
    } finally {
      await page.setViewportSize(viewport);
    }
  });

  it("a required select in a form takes the focus in the browser's order on an invalid submit", async () => {
    await show("select-form");
    const focused = () =>
      page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? null);
    const sent = () => page.locator("[data-testid=sent]").textContent();
    // The select comes first: it takes the focus, not the empty text field after it.
    await page.getByRole("button", { name: "Save A" }).click();
    assert.equal(await sent(), "none");
    assert.equal(await focused(), "Owner A");
    assert.equal(
      await page.getByRole("combobox", { name: "Owner A" }).getAttribute("aria-invalid"),
      "true",
    );
    // The text field comes first: the browser focuses it, and the select does not take it back.
    await page.getByRole("button", { name: "Save B" }).click();
    assert.equal(await sent(), "none");
    assert.equal(await focused(), "Title B");
    // Choosing a value clears the mark.
    await page.getByRole("combobox", { name: "Owner A" }).click();
    await page.getByRole("option", { name: "Ben" }).click();
    assert.equal(
      await page.getByRole("combobox", { name: "Owner A" }).getAttribute("aria-invalid"),
      null,
    );
    // With both filled the form is sent.
    await page.getByRole("textbox", { name: "Title A" }).fill("Plan");
    await page.getByRole("button", { name: "Save A" }).click();
    assert.equal(await sent(), "A");
    // Two empty selects: the first takes the focus, then the second once the first has a value.
    await page.getByRole("button", { name: "Save C" }).click();
    assert.equal(await focused(), "Owner C");
    await page.getByRole("combobox", { name: "Owner C" }).click();
    await page.getByRole("option", { name: "Ana" }).click();
    await page.getByRole("button", { name: "Save C" }).click();
    assert.equal(await focused(), "Reviewer C");
    assert.equal(await sent(), "A");
    // A silent check focuses and marks nothing.
    await page.getByRole("textbox", { name: "Title B" }).focus();
    await page.evaluate(() => document.querySelectorAll("form")[2].checkValidity());
    assert.equal(await focused(), "Title B");
  });

  it("checkbox: Space and the label tick it", async () => {
    covers("root:Checkbox#toggle");
    await show("select");
    const box = page.getByRole("checkbox", { name: "Code review" });
    await box.focus();
    await assertFocusRing("checkbox");
    // The input is unseen: its box draws the ring, and the input is the 24 px target around it.
    const drawn = await box.evaluate((input) => {
      const face = input.nextElementSibling;
      const r = input.getBoundingClientRect();
      return {
        ring: getComputedStyle(face).outlineStyle,
        target: [Math.round(r.width), Math.round(r.height)],
      };
    });
    assert.deepEqual(drawn, { ring: "solid", target: [24, 24] });
    await press(" ");
    assert.equal(await page.locator("[data-testid=review]").textContent(), "true");
    await page.getByText("Code review").click();
    assert.equal(await page.locator("[data-testid=review]").textContent(), "false");
  });
});

describe("the page", () => {
  it("raised no error while the scenarios ran", () => {
    assert.deepEqual(page.errors, []);
  });
});
