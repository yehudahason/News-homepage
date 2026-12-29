const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");
const axe = require("axe-core");

let browser;
const url = pathToFileURL(join(__dirname, "../../index.html")).href;
before(async () => { browser = await chromium.launch(); });
after(async () => { if (browser) await browser.close(); });

async function open(t, options = {}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1024 },
    ...options,
  });
  t.after(() => context.close());
  const page = await context.newPage();
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  return page;
}
const focused = (page, selector) => page.locator(selector).evaluate(el => el === document.activeElement);
function near(actual, expected, tolerance = 4) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `expected ${expected}px ±${tolerance}px, got ${actual}px`);
}

test("desktop reference geometry: 1440px design", async t => {
  const page = await open(t);
  for (const [selector, x, y, width, height] of [
    [".navbar", 165, 88, 1110, 40],
    [".hero-image", 165, 184, 730, 300],
    [".hero-title", 165, 516, 350],
    [".hero-description", 545, 516, 350],
    [".read-more", 545, 647, 185, 48],
    [".sidebar", 925, 184, 350, 511],
    [".featured", 165, 767, 1110],
    [".item img", 165, 767, 100, 127],
  ]) {
    const box = await page.locator(selector).first().boundingBox();
    for (const [actual, expected] of [[box.x, x], [box.y, y], [box.width, width], [box.height, height]]) {
      if (expected !== undefined) near(actual, expected);
    }
  }
  assert.ok(await page.evaluate(() => document.fonts.check("800 56px Inter")));
});

test("mobile reference geometry and art direction", async t => {
  const page = await open(t, { viewport: { width: 375, height: 1872 } });
  for (const [selector, x, y, width, height] of [
    [".hero-image", 16, 88, 343, 300],
    [".hero-title", 16, 412, 343, 120],
    [".read-more", 16, 676, 185, 48],
    [".sidebar", 16, 788, 343, 489],
    [".featured", 16, 1341, 343],
  ]) {
    const box = await page.locator(selector).boundingBox();
    for (const [actual, expected] of [[box.x, x], [box.y, y], [box.width, width], [box.height, height]]) {
      if (expected !== undefined) near(actual, expected, 6);
    }
  }
  assert.match(await page.locator(".hero-image img").evaluate(img => img.currentSrc), /image-web-3-mobile\.jpg$/);
});

test("no horizontal overflow, responsive navigation, and images load across widths", async t => {
  const page = await open(t);
  for (const width of [320, 375, 768, 991, 992, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForFunction(width => {
      const mobile = width < 992;
      return document.querySelector(".menu-toggle").hidden !== mobile;
    }, width);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `width ${width}`);
    assert.equal(await page.locator(".menu-toggle").isVisible(), width < 992, `width ${width}`);
    assert.ok(await page.evaluate(() => [...document.images].filter(img => img.getClientRects().length).every(img => img.complete && img.naturalWidth > 0)));
  }
});

test("skip link and all desktop story links are keyboard accessible", async t => {
  const page = await open(t);
  await page.keyboard.press("Tab");
  assert.ok(await focused(page, ".skip-link"));
  await page.keyboard.press("Enter");
  assert.ok(await focused(page, "#main-content"));
  await page.keyboard.press("Tab");
  assert.ok(await focused(page, ".read-more"));
  for (const selector of [".article-snippet:first-of-type h3 a", ".article-snippet:nth-of-type(2) h3 a", ".article-snippet:nth-of-type(3) h3 a", ".item:first-child h3 a", ".item:nth-child(2) h3 a", ".item:nth-child(3) h3 a", ".attribution a"]) {
    await page.keyboard.press("Tab");
    assert.ok(await focused(page, selector), selector);
  }
});

test("mobile drawer exposes its name, traps focus, restores focus and protects background", async t => {
  const page = await open(t, { viewport: { width: 375, height: 669 } });
  // Playwright's role locators do not exclude inert elements. Inspect Chromium's
  // native accessibility tree instead, which is what assistive technology uses.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Accessibility.enable");
  const hasExposedRole = async (role, name) => {
    const { nodes } = await cdp.send("Accessibility.getFullAXTree");
    return nodes.some(node => !node.ignored && node.role?.value === role &&
      (name === undefined || node.name?.value === name));
  };
  assert.ok(await hasExposedRole("main"), "main is initially exposed");

  const openButton = page.getByRole("button", { name: "Open navigation menu" });
  await openButton.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Navigation menu" });
  assert.ok(await dialog.isVisible());
  assert.match(await dialog.ariaSnapshot(), /navigation "Main navigation"/);
  assert.equal(await page.locator(".menu-toggle").getAttribute("aria-expanded"), "true");
  assert.ok(await focused(page, ".menu-close"));
  assert.ok(await page.locator("main").evaluate(el => el.inert));
  assert.ok(await hasExposedRole("dialog", "Navigation menu"), "dialog is exposed to assistive technology");
  assert.equal(await hasExposedRole("main"), false, "inert main is excluded from Chromium's accessibility tree");
  await page.locator(".read-more").evaluate(el => el.focus());
  assert.ok(await focused(page, ".menu-close"), "inert background cannot receive focus");
  await page.keyboard.press("Shift+Tab");
  assert.ok(await focused(page, ".nav-links li:last-child a"));
  await page.keyboard.press("Tab");
  assert.ok(await focused(page, ".menu-close"));
  await page.keyboard.press("Tab");
  assert.ok(await focused(page, ".nav-links li:first-child a"));
  const box = await dialog.boundingBox();
  near(box.x, 119); near(box.width, 256);
  await page.keyboard.press("Escape");
  assert.ok(await dialog.isHidden());
  assert.ok(await focused(page, ".menu-toggle"));
  assert.equal(await page.locator(".menu-toggle").getAttribute("aria-expanded"), "false");
  assert.ok(await hasExposedRole("main"), "main is exposed again after closing");
  assert.equal(await hasExposedRole("dialog", "Navigation menu"), false);
});

test("keyboard shortcuts navigate desktop links", async t => {
  const page = await open(t);
  await page.locator(".nav-links li:first-child a").focus();
  for (const [key, selector] of [
    ["ArrowRight", ".nav-links li:nth-child(2) a"],
    ["ArrowLeft", ".nav-links li:first-child a"],
    ["ArrowLeft", ".nav-links li:last-child a"],
    ["Home", ".nav-links li:first-child a"],
    ["End", ".nav-links li:last-child a"],
    ["Tab", ".read-more"],
  ]) {
    await page.keyboard.press(key);
    assert.ok(await focused(page, selector), key);
  }
});

test("keyboard shortcuts open, navigate, and close the mobile drawer", async t => {
  const page = await open(t, { viewport: { width: 375, height: 669 } });
  await page.locator(".menu-toggle").focus();
  for (const [key, selector] of [
    ["ArrowDown", ".nav-links li:first-child a"],
    ["ArrowDown", ".nav-links li:nth-child(2) a"],
    ["End", ".nav-links li:last-child a"],
    ["ArrowDown", ".nav-links li:first-child a"],
    ["ArrowUp", ".nav-links li:last-child a"],
    ["Home", ".nav-links li:first-child a"],
    ["Escape", ".menu-toggle"],
    ["ArrowUp", ".nav-links li:last-child a"],
    ["Escape", ".menu-toggle"],
    ["Space", ".menu-close"],
    ["ArrowDown", ".nav-links li:first-child a"],
    ["ArrowDown", ".nav-links li:nth-child(2) a"],
    ["Enter", "#new"],
  ]) {
    await page.keyboard.press(key);
    assert.ok(await focused(page, selector), key);
  }
  assert.ok(await page.locator(".nav-panel").isHidden());
});

test("mobile drawer closes on outside click, navigation, and resizing", async t => {
  const page = await open(t, { viewport: { width: 375, height: 669 } });
  const dialog = page.getByRole("dialog", { name: "Navigation menu" });
  const trigger = page.getByRole("button", { name: "Open navigation menu" });
  await trigger.click();
  await page.locator(".menu-backdrop").click({ position: { x: 30, y: 60 } });
  assert.ok(await dialog.isHidden());
  await trigger.click();
  await dialog.getByRole("link", { name: "New", exact: true }).click();
  assert.ok(await focused(page, "#new"));
  assert.ok(await dialog.isHidden());
  await page.evaluate(() => scrollTo(0, 0));
  await trigger.click();
  await page.setViewportSize({ width: 1440, height: 1024 });
  await page.waitForFunction(() => !document.querySelector(".nav-panel").hasAttribute("role"));
  assert.ok(await page.getByRole("navigation", { name: "Main navigation" }).isVisible());
  assert.ok(await focused(page, ".nav-links li:first-child a"));
  assert.equal(await page.locator("[inert]").count(), 0);
});

test("axe WCAG A/AA checks on desktop, mobile and modal", async t => {
  const page = await open(t);
  await page.evaluate(axe.source);
  async function audit(label) {
    const result = await page.evaluate(() => axe.run({ runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } }));
    assert.deepEqual(result.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })), [], label);
  }
  await audit("desktop");
  await page.setViewportSize({ width: 375, height: 669 });
  await page.getByRole("button", { name: "Open navigation menu" }).waitFor();
  await audit("mobile");
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  await audit("mobile drawer open");
});

test("rendered hover colors and forced-colors keyboard focus", async t => {
  const page = await open(t);
  const color = selector => page.locator(selector).first().evaluate(el => getComputedStyle(el).color);
  for (const selector of [".nav-links a", ".item h3 a"]) {
    await page.locator(selector).first().hover();
    assert.equal(await color(selector), "rgb(188, 56, 44)");
  }
  await page.locator(".article-snippet h3 a").first().hover();
  assert.equal(await color(".article-snippet h3 a"), "rgb(233, 170, 82)");
  await page.locator(".read-more").hover();
  assert.equal(await page.locator(".read-more").evaluate(el => getComputedStyle(el).backgroundColor), "rgb(0, 0, 26)");
  await page.emulateMedia({ forcedColors: "active" });
  await page.keyboard.press("Tab");
  assert.ok(await focused(page, ".skip-link"));
  assert.notEqual(await page.locator(".skip-link").evaluate(el => getComputedStyle(el).outlineStyle), "none");
});

test("navigation remains available without JavaScript", async t => {
  const page = await open(t, { viewport: { width: 375, height: 669 }, javaScriptEnabled: false });
  assert.ok(await page.getByRole("navigation", { name: "Main navigation" }).isVisible());
  assert.ok(await page.locator(".menu-toggle").isHidden());
});
