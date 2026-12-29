# Frontend Mentor - News homepage solution

This is a solution to the [News homepage challenge on Frontend Mentor](https://www.frontendmentor.io/challenges/news-homepage-H6SWTa1MFl), built with vanilla HTML, CSS and JavaScript.

## Table of contents

- [Overview](#overview)
  - [The challenge](#the-challenge)
  - [Screenshot](#screenshot)
  - [Links](#links)
- [My process](#my-process)
  - [Built with](#built-with)
  - [What I learned](#what-i-learned)
  - [Continued development](#continued-development)
  - [Useful resources](#useful-resources)
  - [AI collaboration](#ai-collaboration)
- [Accessibility](#accessibility)
- [Getting started](#getting-started)
- [Testing](#testing)
- [Author](#author)
- [Acknowledgments](#acknowledgments)

## Overview

### The challenge

Users should be able to:

- View the optimal layout for the interface depending on their device's screen size.
- See hover and focus states for all interactive elements.
- Open, navigate and close the mobile menu using a mouse, keyboard or assistive technology.

### Screenshot

![Screenshot of the completed News homepage](./screenshot.png)

### Links

- [Live site](https://yehudahason.github.io/News-homepage/)
- [GitHub repository](https://github.com/yehudahason/News-homepage)
- [Frontend Mentor challenge](https://www.frontendmentor.io/challenges/news-homepage-H6SWTa1MFl)

## My process

### Built with

- Semantic HTML5
- CSS custom properties
- CSS Grid and Flexbox
- Mobile-first responsive design
- Vanilla JavaScript
- Locally hosted Inter variable font
- Node.js test runner, jsdom, Playwright and axe-core

### What I learned

The project demonstrates how to combine CSS Grid for the main news layout with Flexbox for navigation and article content. Responsive images use the `picture` element to load different assets on mobile and desktop.

The mobile navigation also demonstrates accessible focus management, keyboard interaction, ARIA state updates and the `inert` attribute to prevent interaction with background content while the drawer is open.

Automated tests help protect the design dimensions, responsive behavior, keyboard interactions and accessibility against regressions.

### Continued development

The challenge provides a homepage only. Home, New and Popular link to existing sections, while the article, Trending and Categories links are illustrative placeholders. These could be connected to real content in a future version.

### Useful resources

- [MDN Web Docs](https://developer.mozilla.org/) — HTML, CSS and JavaScript reference.
- [WAI-ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/) — accessible interaction and focus-management patterns.
- [Playwright](https://playwright.dev/) — browser testing.
- [axe-core](https://github.com/dequelabs/axe-core) — automated accessibility testing.

### AI collaboration

ChatGPT assisted with comparing the implementation to the supplied design, improving responsive layouts and accessibility, writing regression tests and preparing the project documentation.

## Accessibility

- Semantic landmarks, a logical heading hierarchy and a skip-to-content link.
- Native buttons and meaningful accessible names.
- Visible keyboard focus indicators and accessible color contrast.
- A mobile drawer with focus trapping, focus restoration and inert background content.
- Forced-colors support for high-contrast display modes.
- Navigation remains available when JavaScript is disabled.

### Keyboard controls

| Key | Action |
| --- | --- |
| Tab / Shift+Tab | Move between interactive elements |
| Enter | Activate a link or button |
| Space | Activate the menu buttons |
| Arrow keys | Move between navigation links |
| Home / End | Jump to the first or last navigation link |
| Arrow Down / Arrow Up on the menu button | Open the mobile menu and focus the first / last link |
| Escape | Close the mobile menu and restore focus |

## Getting started

This is a static website with no production dependencies or build step. Open `index.html` directly in your browser, or use a local static server.

## Testing

Requires Node.js 24 or newer.

Install the development dependencies and run the DOM tests:

```bash
npm ci
npm test
```

Install Chromium for Playwright and run the browser tests:

```bash
npx playwright install chromium
npm run test:browser
```

The test suites cover:

- Semantic structure and accessible names.
- Mobile menu state, keyboard shortcuts and focus management.
- Desktop and mobile layout geometry.
- Responsive reflow and local image loading.
- Color contrast, hover states and forced-colors support.
- Automated WCAG A/AA accessibility checks with axe-core.

Automated tests do not replace manual accessibility testing. Use a keyboard and a screen reader such as NVDA or VoiceOver to verify the navigation and page content.

## Author

- GitHub - [Yehuda Hason](https://github.com/yehudahason)
- Frontend Mentor - [Yehuda Hason](https://www.frontendmentor.io/profile/yehudahason)

## Acknowledgments

Design and challenge assets are provided by [Frontend Mentor](https://www.frontendmentor.io/).
