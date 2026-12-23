# UniversalRoam — Editorial Travel Hub & WordPress Template

An editorial travel web experience built around route stories, interactive map exploration, budget/planning tools, and a custom responsive WordPress template (`page-universalroam.php`).

- **Live Site:** https://universalroam.com

## Overview

UniversalRoam pairs calm editorial typography and a warm cream/terracotta palette (`#fdfbf7` with `#e87722` accents) with practical travel utilities. Rather than treating navigation and post rendering as static afterthoughts, this template focuses on keeping desktop navigation intact while adapting mobile chrome and dropdown ergonomics for smaller viewports.

## Key Features & Work Implemented

- **Responsive Header & Mobile Drawer (`page-universalroam.php`)**
  - Preserves the standard 5-item desktop navigation layout (`Roam Map`, `Blog Posts`, `Budget/Tools`, `Universal Roam Assistant`, `Contact`) alongside action triggers.
  - Switches to a compact mobile header on viewports `<= 768px`, keeping `☰`, `Assistant`, and `Explore Pins` visible without clipping.
  - Uses span-based label switching so the assistant CTA reads `Assistant` on mobile and `Universal Roam Assistant` on desktop.
  - Styles the opened mobile menu as a compact, right-aligned cream sheet inspired by the site's Bucket List UI—complete with hairline dividers, `01`–`05` CSS counters, directional arrows, and orange hover/active states.
- **Editorial Stories Grid & Fallback Handling**
  - Fetches live WordPress posts via the WP REST API for the featured stories section.
  - Falls back to curated route cards (such as Agra, Delhi, and Goa) when live posts are unavailable or fewer slots are populated, keeping layout structure predictable.
- **Cache-Aware Deployment Workflow**
  - Managed through Hostinger (hPanel / File Manager) on a GeneratePress-based WordPress installation, paired with LiteSpeed Cache purges and cross-device verification.

## Tech Stack

- **Languages & Markup:** PHP, HTML5, CSS3 (media queries, CSS counters, backdrop blur), JavaScript (ES6+)
- **CMS & APIs:** WordPress (GeneratePress child/theme template), WordPress REST API
- **Infrastructure & Tooling:** Hostinger (hPanel & File Manager), LiteSpeed Cache, Browser DevTools & mobile viewport testing

## Architecture Notes

- **Template centralization:** Header markup, responsive overrides, and hero/section scaffolding are coordinated inside `page-universalroam.php`.
- **Scaling beyond featured cards:** The home page stories grid is intended for a curated spotlight (e.g., 3 cards), while larger archives (5+ to 50+ posts) are better served by a dedicated blog archive page with pagination and filtering so the landing page stays fast.

## Verification Checklist

After editing `page-universalroam.php` and deploying:

1. Save and deploy the updated template in Hostinger.
2. Purge all cached pages in LiteSpeed Cache.
3. Hard-refresh on desktop to confirm all 5 navigation links and action buttons render cleanly.
4. Test on mobile to verify button spacing, `Assistant` label switching, and the cream/orange `MENU` dropdown.

## Honest Scope & Next Steps

- **Current state:** Responsive header/menu polish and REST/fallback card behavior are in place; publishing additional WordPress posts fills out live multi-card slots naturally.
- **Planned improvements:** Dedicated `/blog` archive with pagination, finer control over floating assistant CTA placement on short mobile viewports, and automated visual regression checks.
