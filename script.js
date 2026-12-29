const menuToggle = document.querySelector(".menu-toggle");
const menuClose = document.querySelector(".menu-close");
const panel = document.querySelector(".nav-panel");
const nav = panel.querySelector("nav");
const navLinks = [...nav.querySelectorAll("a[href]")];
const backdrop = document.querySelector(".menu-backdrop");
const desktop = window.matchMedia("(min-width: 62rem)");
const background = [
  document.querySelector(".skip-link"),
  document.querySelector(".logo"),
  menuToggle,
  document.querySelector("main"),
  document.querySelector("footer"),
];

let isOpen = false;

function setBackgroundInert(inert) {
  for (const element of background) {
    element.toggleAttribute("inert", inert);
  }
}

function openMenu() {
  if (desktop.matches || isOpen) return;

  isOpen = true;
  panel.hidden = false;
  backdrop.hidden = false;
  menuToggle.setAttribute("aria-expanded", "true");
  document.body.classList.add("menu-open");
  // Move focus before making the trigger and the rest of the page inert.
  menuClose.focus();
  setBackgroundInert(true);
}

function closeMenu({ restoreFocus = true } = {}) {
  if (!isOpen) return;

  isOpen = false;
  setBackgroundInert(false);
  menuToggle.setAttribute("aria-expanded", "false");
  document.body.classList.remove("menu-open");
  backdrop.hidden = true;
  if (restoreFocus && !desktop.matches) menuToggle.focus();
  panel.hidden = !desktop.matches;
}

function syncLayout() {
  const focused = document.activeElement;

  if (desktop.matches) {
    closeMenu({ restoreFocus: false });
    panel.hidden = false;
    panel.classList.remove("drawer");
    panel.removeAttribute("role");
    panel.removeAttribute("aria-modal");
    panel.removeAttribute("aria-label");
    if (focused === menuClose || focused === menuToggle) {
      nav.querySelector("a").focus();
    }
    menuToggle.hidden = true;
    menuClose.hidden = true;
  } else {
    panel.classList.add("drawer");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", "Navigation menu");
    menuToggle.hidden = false;
    menuClose.hidden = false;
    if (!isOpen && panel.contains(focused)) menuToggle.focus();
    panel.hidden = !isOpen;
  }
}

menuToggle.addEventListener("click", openMenu);
menuClose.addEventListener("click", () => closeMenu());
backdrop.addEventListener("click", () => closeMenu());

// Arrow keys supplement native Tab and Shift+Tab navigation; the links
// remain standard site-navigation links, not ARIA menu items.
function hasModifiers(event) {
  return event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
}

menuToggle.addEventListener("keydown", (event) => {
  if (desktop.matches || isOpen || hasModifiers(event)) return;
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;

  event.preventDefault();
  openMenu();
  navLinks[event.key === "ArrowDown" ? 0 : navLinks.length - 1].focus();
});

panel.addEventListener("keydown", (event) => {
  if (hasModifiers(event)) return;
  const index = navLinks.indexOf(event.target);
  const onCloseButton = isOpen && event.target === menuClose;
  if (index === -1 && !onCloseButton) return;

  let next;
  switch (event.key) {
    case "Home":
      next = 0;
      break;
    case "End":
      next = navLinks.length - 1;
      break;
    case "ArrowDown":
    case "ArrowRight":
      next = (index + 1) % navLinks.length;
      break;
    case "ArrowUp":
    case "ArrowLeft":
      next = onCloseButton
        ? navLinks.length - 1
        : (index - 1 + navLinks.length) % navLinks.length;
      break;
    default:
      return;
  }

  event.preventDefault();
  navLinks[next].focus();
});

desktop.addEventListener("change", syncLayout);
syncLayout();

document.addEventListener("keydown", (event) => {
  if (!isOpen) return;

  if (event.key === "Escape") {
    event.preventDefault();
    closeMenu();
    return;
  }

  if (event.key !== "Tab") return;
  const focusable = [...panel.querySelectorAll("button:not([hidden]), a[href]")];
  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) {
    event.preventDefault();
    first.focus();
  }
});

nav.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (!link || !isOpen) return;

  const target = link.hash.length > 1 ? document.querySelector(link.hash) : null;
  closeMenu({ restoreFocus: !target });
  if (target) target.focus({ preventScroll: true });
});

// The challenge supplies no article, Trending or Categories pages.
document.addEventListener("click", (event) => {
  if (event.target.closest("a[data-placeholder]")) event.preventDefault();
});
