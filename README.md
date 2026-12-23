# UniversalRoam

Live editorial travel web application for [universalroam.com](https://universalroam.com), hosted on Hostinger and powered by a custom page file (`page-universalroam.php`). It brings together route stories, an interactive destination map, trip planning/budget tools, and an assistant drawer in a warm cream (`#fdfbf7`) and terracotta (`#e87722`) interface.

**Live:** [universalroam.com](https://universalroam.com)

---

## Overview

UniversalRoam is built as a custom web experience rather than a stock template layout. The focus is on keeping desktop navigation clear while adapting the mobile header, drawer controls, and interactive cards so they stay usable and consistent across screen sizes.

## What's Implemented

- **Responsive Header & Mobile Menu**
  - Keeps the full navigation structure intact on desktop.
  - Adapts to `<= 768px` viewports with a compact bar (`☰`, `Assistant`, `Explore Pins`) to prevent crowding or clipping.
  - Uses span-based label switching (`ai-label-desktop` / `ai-label-mobile`) so the assistant button stays compact on mobile.
  - Styles the opened mobile menu as a right-aligned cream sheet (`#fdfbf7`) inspired by the site's Bucket List UI, with hairline dividers, `01`–`05` CSS counters, arrows, and `#e87722` active/hover states.
- **Route Cards & Interactive Views**
  - Displays curated route cards (such as Agra, Delhi, and Goa), map exploration hooks, and planning/budget controls.
- **Deployment & Cache Workflow**
  - Deployed directly on Hostinger with LiteSpeed Cache purges and cross-device (desktop + mobile) checks after UI updates.

## Stack

- **Frontend:** HTML5, CSS3 (Flexbox, media queries, CSS counters), JavaScript
- **Server / Integration:** PHP (`page-universalroam.php`), WordPress-connected domain setup
- **Hosting & Caching:** Hostinger, LiteSpeed Cache

## Planned Features

- **Dedicated Blog Archive (`/blog`):** A separate page to publish and organize full travel guides with pagination, categories, and route filters — keeping the home page clean and focused.
- **SEO & Structured Content Architecture:** Adding clean schema markup, semantic heading hierarchy, fast-loading image optimization, and dedicated informational pages (`About`, `Privacy Policy`) to improve search visibility and site credibility.
