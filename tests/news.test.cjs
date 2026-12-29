const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const script = fs.readFileSync(path.join(root, "script.js"), "utf8");
const css = fs.readFileSync(path.join(root, "style.css"), "utf8");

function setup(t, desktop = false) {
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://example.test/" });
  t.after(() => dom.window.close());
  const { window } = dom;
  const listeners = [];
  const media = {
    matches: desktop,
    addEventListener(event, listener) {
      assert.equal(event, "change");
      listeners.push(listener);
    },
  };
  window.matchMedia = query => {
    assert.equal(query, "(min-width: 62rem)");
    return media;
  };
  window.eval(script);
  const document = window.document;
  const get = selector => document.querySelector(selector);
  const press = (key, shiftKey = false) => document.activeElement.dispatchEvent(
    new window.KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true }),
  );
  return {
    document, get, press,
    resize(matches) {
      media.matches = matches;
      listeners.forEach(listener => listener({ matches }));
    },
  };
}

test("semantic structure, heading order, local assets and accessible names", t => {
  const { document, get } = setup(t, true);
  assert.equal(document.documentElement.lang, "en");
  assert.equal(document.querySelectorAll("main").length, 1);
  assert.equal(document.querySelectorAll("h1").length, 1);
  assert.deepEqual([...document.querySelectorAll("h1, h2, h3")].map(el => el.tagName),
    ["H1", "H2", "H3", "H3", "H3", "H2", "H3", "H3", "H3"]);
  assert.equal(get("nav").getAttribute("aria-label"), "Main navigation");
  assert.equal(get(".skip-link").hash, "#main-content");
  assert.equal(get(".menu-toggle").getAttribute("aria-controls"), get(".nav-panel").id);
  assert.equal(get(".menu-toggle").tagName, "BUTTON");
  assert.equal(get(".menu-close").tagName, "BUTTON");
  assert.match(get(".read-more").getAttribute("aria-label"), /^Read more about/);
  assert.equal(document.querySelectorAll(".featured-list li").length, 3);
  for (const image of document.images) {
    assert.ok(image.hasAttribute("alt"));
    assert.ok(fs.existsSync(path.resolve(root, image.getAttribute("src"))), image.src);
  }
  assert.ok(fs.existsSync(path.resolve(root, get("picture source").getAttribute("srcset"))));
  assert.match(css, /@font-face[\s\S]*?url\("\.\/fonts\/inter-variable\.ttf"\)/);
  assert.ok(fs.existsSync(path.join(root, "fonts/inter-variable.ttf")));
  assert.doesNotMatch(css, /@import/);
});

test("mobile menu starts closed and opening focuses its close button", t => {
  const { document, get } = setup(t);
  const trigger = get(".menu-toggle");
  assert.equal(trigger.hidden, false);
  assert.equal(trigger.getAttribute("aria-expanded"), "false");
  assert.equal(get(".nav-panel").hidden, true);
  assert.equal(get(".menu-backdrop").hidden, true);
  trigger.click();
  assert.equal(trigger.getAttribute("aria-expanded"), "true");
  assert.equal(get(".nav-panel").hidden, false);
  assert.equal(get(".nav-panel").getAttribute("role"), "dialog");
  assert.equal(get(".nav-panel").getAttribute("aria-modal"), "true");
  assert.equal(document.activeElement, get(".menu-close"));
  assert.equal(get(".menu-backdrop").hidden, false);
  assert.ok(document.body.classList.contains("menu-open"));
  for (const selector of ["main", "footer", ".logo", ".skip-link", ".menu-toggle"]) {
    assert.ok(get(selector).hasAttribute("inert"), selector);
  }
});

test("Tab wraps in both directions and Escape restores focus", t => {
  const { document, get, press } = setup(t);
  const trigger = get(".menu-toggle");
  trigger.click();
  const last = get(".nav-links li:last-child a");
  assert.equal(press("Tab", true), false);
  assert.equal(document.activeElement, last);
  assert.equal(press("Tab"), false);
  assert.equal(document.activeElement, get(".menu-close"));
  assert.equal(press("Escape"), false);
  assert.equal(document.activeElement, trigger);
  assert.equal(trigger.getAttribute("aria-expanded"), "false");
  assert.equal(get(".nav-panel").hidden, true);
  assert.equal(get(".menu-backdrop").hidden, true);
  assert.equal(document.querySelectorAll("[inert]").length, 0);
  assert.ok(!document.body.classList.contains("menu-open"));
});

test("mobile menu supports arrow keys and Home/End without changing Tab behavior", t => {
  const { document, get, press } = setup(t);
  const trigger = get(".menu-toggle");
  const links = [...document.querySelectorAll(".nav-links a")];
  trigger.focus();
  assert.equal(press("ArrowDown"), false);
  assert.equal(document.activeElement, links[0]);
  assert.equal(press("ArrowDown"), false);
  assert.equal(document.activeElement, links[1]);
  assert.equal(press("End"), false);
  assert.equal(document.activeElement, links.at(-1));
  assert.equal(press("ArrowDown"), false);
  assert.equal(document.activeElement, links[0]);
  assert.equal(press("ArrowUp"), false);
  assert.equal(document.activeElement, links.at(-1));
  assert.equal(press("Home"), false);
  assert.equal(document.activeElement, links[0]);
  assert.equal(press("Tab"), true);
  assert.equal(press("Escape"), false);
  assert.equal(document.activeElement, trigger);
  assert.equal(press("ArrowUp"), false);
  assert.equal(document.activeElement, links.at(-1));
  get(".menu-close").focus();
  assert.equal(press("ArrowDown"), false);
  assert.equal(document.activeElement, links[0]);
});

test("desktop navigation supports arrow keys while other content keeps native keys", t => {
  const { document, get, press } = setup(t, true);
  const links = [...document.querySelectorAll(".nav-links a")];
  links[0].focus();
  assert.equal(press("ArrowRight"), false);
  assert.equal(document.activeElement, links[1]);
  assert.equal(press("ArrowLeft"), false);
  assert.equal(document.activeElement, links[0]);
  assert.equal(press("ArrowLeft"), false);
  assert.equal(document.activeElement, links.at(-1));
  assert.equal(press("Home"), false);
  assert.equal(document.activeElement, links[0]);
  assert.equal(press("End"), false);
  assert.equal(document.activeElement, links.at(-1));
  get(".read-more").focus();
  assert.equal(press("ArrowDown"), true);
  assert.equal(document.activeElement, get(".read-more"));
});

test("button, backdrop, and placeholder navigation all dismiss the mobile menu", t => {
  const { document, get } = setup(t);
  for (const selector of [".menu-close", ".menu-backdrop", ".nav-links [data-placeholder]"]) {
    get(".menu-toggle").click();
    get(selector).click();
    assert.equal(get(".nav-panel").hidden, true, selector);
    assert.equal(document.activeElement, get(".menu-toggle"), selector);
  }
});

test("a real section link closes the menu and moves focus to its destination", t => {
  const { document, get } = setup(t);
  get(".menu-toggle").click();
  get('.nav-links a[href="#new"]').click();
  assert.equal(get(".nav-panel").hidden, true);
  assert.equal(document.activeElement, get("#new"));
  assert.equal(get("#new").hasAttribute("inert"), false);
});

test("switching breakpoints clears modal state and preserves focus", t => {
  const { document, get, resize } = setup(t);
  get(".menu-toggle").click();
  resize(true);
  assert.equal(get(".nav-panel").hidden, false);
  assert.equal(get(".nav-panel").hasAttribute("role"), false);
  assert.equal(get(".nav-panel").hasAttribute("aria-modal"), false);
  assert.equal(get(".menu-toggle").hidden, true);
  assert.equal(get(".menu-close").hidden, true);
  assert.equal(document.querySelectorAll("[inert]").length, 0);
  assert.equal(document.activeElement, get(".nav-links a"));
  resize(false);
  assert.equal(get(".nav-panel").hidden, true);
  assert.equal(document.activeElement, get(".menu-toggle"));
  assert.equal(get(".menu-toggle").getAttribute("aria-expanded"), "false");
});

test("without scripts navigation is available rather than hidden", t => {
  const dom = new JSDOM(html);
  t.after(() => dom.window.close());
  const document = dom.window.document;
  assert.equal(document.querySelector(".nav-panel").hidden, false);
  assert.equal(document.querySelector(".menu-toggle").hidden, true);
  assert.equal(document.querySelector(".menu-close").hidden, true);
});

function luminance(hex) {
  return hex.match(/\w\w/g)
    .map(value => parseInt(value, 16) / 255)
    .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
    .reduce((sum, value, i) => sum + value * [0.2126, 0.7152, 0.0722][i], 0);
}
function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

test("text colors satisfy contrast and interactive selectors use the protected tokens", () => {
  const tokens = Object.fromEntries([...css.matchAll(/--([\w-]+): (#\w{6});/g)].map(m => [m[1], m[2].slice(1)]));
  for (const [fg, bg, minimum] of [
    ["grayish", "off-white", 4.5],
    ["dark-blue", "off-white", 4.5],
    ["accessible-red", "off-white", 4.5],
    ["primary-red", "off-white", 3],
    ["dark-blue", "primary-red", 4.5],
    ["off-white", "dark-blue", 4.5],
    ["light-gray", "dark-blue", 4.5],
    ["gold", "dark-blue", 4.5],
  ]) {
    assert.ok(contrast(tokens[fg], tokens[bg]) >= minimum, fg + " on " + bg);
  }
  assert.match(css, /\.nav-links a:hover[\s\S]*?\.item a:focus-visible\s*\{\s*color: var\(--accessible-red\)/);
  assert.match(css, /\.article-snippet a:hover, \.article-snippet a:focus-visible\s*\{\s*color: var\(--gold\)/);
  assert.match(css, /\.read-more:hover, \.read-more:focus-visible\s*\{\s*background: var\(--dark-blue\);\s*color: var\(--off-white\)/);
  assert.match(css, /\.item \.number\s*\{[^}]*color: var\(--primary-red\)/);
  assert.match(css, /\.article-snippet p\s*\{\s*color: var\(--light-gray\)/);
});
