---
name: "Socialdine Hospitality System"
description: "A calm, high-contrast operational design system for Socialdine's multi-property hotel and dining management platform."
---

## Overview

Socialdine is built for multi-property hospitality groups that unify room reservations, front-desk operations, housekeeping, and dining workflows in a single workspace. The interface balances the warmth of boutique hospitality with the speed and legibility required during peak check-in and dinner service.

The visual language pairs warm alabaster surfaces and deep botanical emerald primaries with burnished amber accents and crisp tonal layering. Generous spacing, unambiguous status semantics, and tabular monospace identifiers keep high-density tables and forms calm and scannable without sterile corporate coldness.

## Colors

The palette anchors on a warm alabaster ground (`surface`) and deep espresso ink (`on-surface`) to reduce eye strain across long front-desk shifts. Deep botanical emerald (`primary`) drives primary actions and active navigation states, while burnished amber (`secondary`) highlights dining, VIP, and priority hospitality moments.

- **Primary & Containers:** Botanical emerald reserves visual weight for primary CTAs, active tabs, and selected states.
- **Secondary:** Burnished amber signals secondary highlights, VIP tags, and F&B service accents.
- **Tonal Surfaces:** Five stepped warm-stone surface containers (`surface-container-lowest` through `surface-container-highest`) separate cards, table headers, and side panels without heavy drop shadows.
- **Status Semantics:** Distinct `success`, `warning`, `error`, and `info` pairs—always paired with icons or text labels, never color alone.

```yaml
colors:
  primary: "#003629"
  on-primary: "#FFFFFF"
  primary-container: "#1B4D3E"
  on-primary-container: "#8ABDA9"
  secondary: "#8C4F1A"
  on-secondary: "#FFFFFF"
  secondary-container: "#FFAF71"
  on-secondary-container: "#79400A"
  tertiary: "#4C221C"
  on-tertiary: "#FFFFFF"
  tertiary-container: "#673831"
  on-tertiary-container: "#E4A399"
  background: "#FFF8F5"
  on-background: "#1F1B17"
  surface: "#FFF8F5"
  surface-dim: "#E2D8D2"
  surface-bright: "#FFF8F5"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#FCF2EB"
  surface-container: "#F6ECE6"
  surface-container-high: "#F0E6E0"
  surface-container-highest: "#EAE1DA"
  on-surface: "#1F1B17"
  surface-variant: "#DCE5DF"
  on-surface-variant: "#404945"
  outline: "#707974"
  outline-variant: "#C0C9C3"
  inverse-surface: "#342F2B"
  inverse-on-surface: "#F9EFE8"
  inverse-primary: "#9ED1BD"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-container: "#FFDAD6"
  on-error-container: "#93000A"
  warning: "#9B4500"
  on-warning: "#FFFFFF"
  warning-container: "#FFDBCA"
  on-warning-container: "#331200"
  success: "#006D30"
  on-success: "#FFFFFF"
  success-container: "#95F8A7"
  on-success-container: "#00210A"
  info: "#2151DA"
  on-info: "#FFFFFF"
  info-container: "#DCE1FF"
  on-info-container: "#001551"
```

## Typography

Socialdine uses a three-family Google Fonts hierarchy: **Alata** for geometric, confident display and page headings; **Instrument Sans** for clean, highly legible UI labels, table cells, and body copy; and **Spline Sans Mono** for room numbers, reservation IDs, folio amounts, and timestamps.

- **Scale & Hierarchy:** Built around a ~1.25 modular ratio. Display and headline levels above `32px` include `-mobile` counterparts for responsive viewports.
- **Line Heights:** Tight `1.1–1.2` for display and headings, `1.4–1.5` for body copy, and `1.3` for compact UI labels.
- **Tabular Clarity:** Use `font-mono` with `tabular-nums` on room codes, check-in times, and currency columns so figures align vertically in tables.

```yaml
typography:
  display-lg:
    fontFamily: "Alata"
    fontSize: 44px
    fontWeight: 400
    lineHeight: 50px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Alata"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Alata"
    fontSize: 34px
    fontWeight: 400
    lineHeight: 40px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Alata"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: -0.15px
  headline-md:
    fontFamily: "Alata"
    fontSize: 26px
    fontWeight: 400
    lineHeight: 32px
    letterSpacing: 0px
  headline-sm:
    fontFamily: "Alata"
    fontSize: 22px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  title-sm:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.25px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Socialdine uses a **12-column Fluid Grid** for operational dashboards with a `max-w-[1440px]` ceiling on wide monitors. A strict **4px / 8px spacing scale** governs both internal component padding and page-level rhythm, favoring comfortable operational density (12–16px table cell padding, 24px card padding) so staff can scan dense schedules without crowding.

- **Breakpoints:** Compact (`< 640px`, single-column stacked cards), Medium (`640px–1023px`, 2-column grid with collapsible drawer), Expanded (`>= 1024px`, persistent sidebar + 12-column operational canvas).
- **Separation of Scales:** Internal component gaps (`4px`, `8px`, `12px`) remain distinct from section and page-level gaps (`24px`, `32px`, `48px`).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  card-pad: 24px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies primarily on **tonal surface layering** and **crisp 1px ghost borders** (`outline-variant`) rather than heavy drop shadows.

- **Base & Cards:** The app ground uses `surface` (`#FFF8F5`); elevated content cards sit on `surface-container-lowest` (`#FFFFFF`) with a 1px `outline-variant` border. Inset panels, table headers, and muted wells use `surface-container-low` or `surface-container`.
- **Floating Overlays:** Dropdown menus, modals, and toast notifications sit above the workspace with a diffused warm-neutral ambient shadow (`0 12px 32px -4px rgba(31, 27, 23, 0.12)`) and a 1px `outline-variant` hairline so edges remain crisp.

## Shapes

Corner radii are approachable yet structured: tight enough to align cleanly inside data tables, soft enough to feel welcoming.

- **Micro-controls:** Checkboxes, badges, and compact tags use `sm` (`4px`).
- **Interactive Controls:** Buttons, text inputs, selects, and table rows use `DEFAULT` (`8px`).
- **Containers:** Summary cards, alerts, dropdown menus, and toasts use `md` (`12px`).
- **Overlays:** Modals and drawers use `lg` (`16px`).
- **Pills & Toggles:** Status pills, switches, and avatars use `full` (`9999px`).

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, purposeful, and restrained. Interactive state changes (hover, focus ring, toggle flip, checkbox check) resolve within `120ms` so rapid front-desk data entry never feels sluggish. Overlays such as modals, dropdowns, and toasts enter with a `200ms` decelerating curve and exit in `140ms`.

- **Properties:** Animate only `transform` and `opacity` (plus `background-color` / `border-color` transitions on interactive controls).
- **Accessibility:** Respect `prefers-reduced-motion: reduce` by disabling translate/scale transitions.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 140ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Socialdine speaks in a **direct, calm, action-first** hospitality voice designed for rapid scanning during peak check-in and dining service.

- **Tone:** Warmly professional and concise. Prefer *"Check in guest"* or *"Assign Room 402"* over vague *"Submit"* or *"OK"*.
- **Capitalization:** Sentence case for all headings, table headers, button labels, menu items, and alerts. Reserve title case only for proper nouns and room/venue names (e.g., *The Conservatory*, *Suite 402*).
- **Terminology:** Use *Guest* (not *Customer* or *User*), *Stay* or *Reservation* (not *Order*), *Table* (for dining), and *Folio* (for billing).
- **Empty & Error States:** State what happened and the immediate next step (e.g., *"No arrivals match 'Rivera'. Clear filters to view all 18 arrivals."*).
- **Numbers & Dates:** Use `24-hour` or clear `AM/PM` times (`14:30` or `2:30 PM`), ISO-short dates (`Dec 15`), and right-aligned currency (`$240.00`).

