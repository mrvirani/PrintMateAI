# PrintMate AI — Professional Design System & UI/UX Specification

**Document Version:** 1.0.0  
**Status:** Proposed Architecture Baseline (Awaiting Approval)  
**Target Platform:** Web (Desktop First, Tablet & Mobile Responsive)  
**Design Persona:** Senior Product Designer & Senior Frontend Engineer  

---

## 1. Executive Summary & Design Vision

PrintMate AI is an engineering-grade 3D file inspection, geometric integrity validation, and print cost estimation application. The interface must inspire immediate trust among professional makers, mechanical engineers, 3D printing workshop operators, and hobbyists.

### Core Philosophy
1. **Professional over Flashy:** Eliminate all AI-generated tropes (neon gradients, purple/cyan glows, glassmorphism blur stacks, sparkle icons, bouncing buttons).
2. **CAD & Slicer Heritage:** Draw visual ergonomics and clarity from mature mechanical software (Autodesk Fusion, PrusaSlicer, Bambu Studio) and best-in-class product dashboards (Linear, GitHub).
3. **Information Density with Breathing Room:** Maximize screen real estate for the 3D WebGL viewport and structured technical telemetry.
4. **Honest Engineering Factuality:** Distinguish verified geometry measurements from heuristic estimates. Never mask technical warnings behind simplistic vanity scores.
5. **Deterministic Consistency:** All margins, radii, color tokens, and font treatments derive strictly from this design system specification.

---

## 2. Color Palette & Token Architecture

The color system is built on a **Deep Charcoal & Industrial Neutral** foundation with a single signature engineering accent: **Industrial Safety Orange (`#f97316`)** — evoking precision tooling, calibration markers, and workshop instruments.

### 2.1 Neutral Base Tokens (Dark Engineering Workspace)

| Token Name | Hex Code | Purpose / Usage |
| :--- | :--- | :--- |
| `color-bg-canvas` | `#0d0f12` | Primary application canvas background |
| `color-bg-surface` | `#14171d` | Main cards, panels, sidebar backgrounds |
| `color-bg-surface-elevated` | `#1c2028` | Hover states, dropdowns, modal dialogs |
| `color-bg-surface-inset` | `#090b0e` | Viewport canvas well, code blocks, terminal insets |
| `color-border-subtle` | `#222733` | 1px card borders, table dividers, panel seams |
| `color-border-hover` | `#333b4d` | Border hover state for interactive cards and rows |
| `color-border-focus` | `#f97316` | Keyboard focus ring and active element outline |

### 2.2 Typography Colors

| Token Name | Hex Code | Contrast Ratio vs Surface | Usage |
| :--- | :--- | :--- | :--- |
| `color-text-primary` | `#f3f4f6` | 13.8:1 (WCAG AAA) | Primary headings, active metrics, dimensions |
| `color-text-secondary` | `#9ca3af` | 6.8:1 (WCAG AA) | Supporting copy, table column headers, labels |
| `color-text-tertiary` | `#6b7280` | 3.5:1 (WCAG AA Large) | Units (mm, cm³, g), timestamps, helper text |
| `color-text-inverse` | `#0d0f12` | High Contrast | Text placed over primary accent buttons |

### 2.3 Brand Accent (Single Intentional Accent)

| Token Name | Hex Code | Usage |
| :--- | :--- | :--- |
| `color-accent-subtle` | `rgba(249, 115, 22, 0.12)` | Subtle active tab highlight, selected row tint |
| `color-accent-border` | `rgba(249, 115, 22, 0.35)` | Active item borders, focus accents |
| `color-accent-primary` | `#f97316` | Primary action buttons, active tool status |
| `color-accent-hover` | `#ea580c` | Primary action button hover state |
| `color-accent-active` | `#c2410c` | Primary action button pressed state |

### 2.4 Semantic Telemetry Tokens

Colors must never be used alone to communicate status. Every indicator pairs color with an explicit status label and icon.

| Semantic State | Foreground | Background Tint | Border Tint | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Pass / Valid** | `#34d399` | `rgba(16, 185, 129, 0.10)` | `rgba(16, 185, 129, 0.25)` | Watertight mesh, bed fit, valid STL parse |
| **Warning / Review** | `#fbbf24` | `rgba(245, 158, 11, 0.10)` | `rgba(245, 158, 11, 0.25)` | Open boundary edges, high poly count |
| **Fail / Invalid** | `#f87171` | `rgba(239, 68, 68, 0.10)` | `rgba(239, 68, 68, 0.25)` | Unreadable file, non-STL, >50MB limit |
| **Info / Unchecked**| `#94a3b8` | `rgba(148, 163, 184, 0.08)`| `rgba(148, 163, 184, 0.20)`| Overhangs / thin walls (slicer required) |

---

## 3. Typography Scale & Hierarchy

### 3.1 Font Family
- **Primary Interface:** Inter / Geist Sans (`font-sans`, `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`). Clean, legible neutral grotesque.
- **Numeric & Dimensional Telemetry:** JetBrains Mono / Geist Mono (`font-mono`, `ui-monospace, monospace`). Strictly configured with tabular numbers (`font-feature-settings: "tnum"`).

### 3.2 Type Scale

| Style / Level | Font Size | Line Height | Weight | Letter Spacing | Purpose |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display H1** | 22px (`1.375rem`) | 28px | SemiBold (600) | `-0.02em` | Main application screen header |
| **Section H2** | 16px (`1.0rem`) | 22px | SemiBold (600) | `-0.01em` | Card & inspector section titles |
| **Subheading H3** | 13px (`0.8125rem`) | 18px | Medium (500) | `0em` | Sub-card headers, modal titles |
| **Body Standard**| 13px (`0.8125rem`) | 20px | Regular (400) | `0em` | Standard text, descriptions |
| **Body Small** | 12px (`0.75rem`) | 16px | Regular (400) | `0em` | Field explanations, disclaimer text |
| **Label / Caption**| 11px (`0.6875rem`) | 14px | Medium (500) | `+0.01em` | Form labels, table headers, tags |
| **Numeric Telemetry**| 13px / 16px | 20px | SemiBold (600) | `font-mono` | Dimensions, bounding coordinates, costs |

---

## 4. Spacing System & Grid Scale

The spacing scale is locked to a predictable **4px baseline**:

| Token | Size | CSS Utility | Usage |
| :--- | :--- | :--- | :--- |
| `space-1` | 4px | `p-1`, `gap-1` | Icon-to-text spacing, micro badges |
| `space-2` | 8px | `p-2`, `gap-2` | Button inner padding (vertical), control gaps |
| `space-3` | 12px | `p-3`, `gap-3` | Input padding, compact card gaps |
| `space-4` | 16px | `p-4`, `gap-4` | Card interior padding, toolbar padding |
| `space-5` | 20px | `p-5`, `gap-5` | Section spacing, panel headers |
| `space-6` | 24px | `p-6`, `gap-6` | Major grid column gaps, page layout margins |
| `space-8` | 32px | `p-8`, `gap-8` | Viewport height buffers, main screen row gaps |

### Grid Architecture
- **Max Content Width:** 1440px (`max-w-7xl` or custom `1440px` wrapper).
- **Workspace Layout:** 12-column responsive grid:
  - **Desktop (>= 1024px):** 8 columns dedicated to 3D Viewport & dropzone; 4 columns dedicated to Technical Telemetry Inspector & Diagnostics.
  - **Tablet (768px - 1023px):** Stacked 12 columns with minimum 400px viewport height.
  - **Mobile (< 768px):** Single column, collapsible inspector drawer, 340px minimum viewport height.

---

## 5. Border Radius & Elevation Rules

### 5.1 Radius Rules
- **No pill shapes for major containers.**
- Buttons, Inputs, Toolbars: `rounded-md` (6px) or `rounded-lg` (8px).
- Main Panels, 3D Viewport container, Inspector cards: `rounded-xl` (10px).
- Status Indicator dots: `rounded-full` (circle).

### 5.2 Border & Shadow Rules
- **Borders:** Consistent `1px solid var(--color-border-subtle)`.
- **Shadows:** Strictly restrained. Zero glowing drop-shadows or colored ambient glows.
  - Base cards: `shadow-none` (rely on clean 1px border separation).
  - Floating toolbars / popovers / tooltips: `shadow-md shadow-black/40`.

---

## 6. Component System Specification

### 6.1 Buttons
- **Primary:** Solid `#f97316`, text `#ffffff` or `#0d0f12`, hover `#ea580c`. Used strictly for the main workflow step (e.g. "Load STL", "Calculate Print Cost").
- **Secondary / Ghost:** Transparent background, `1px solid var(--color-border-subtle)`, text `var(--color-text-secondary)`, hover background `var(--color-bg-surface-elevated)`, hover text `var(--color-text-primary)`.
- **Active Tool / Selected:** `background: rgba(249, 115, 22, 0.12)`, `border: 1px solid rgba(249, 115, 22, 0.4)`, text `#f97316`.
- **Destructive:** `1px solid rgba(239, 68, 68, 0.3)`, text `#f87171`, hover background `rgba(239, 68, 68, 0.1)`. Used for "Unload Model" or "Reset Settings".

### 6.2 Form Inputs & Controls
- Background: `var(--color-bg-surface-inset)` (`#090b0e`).
- Border: `1px solid var(--color-border-subtle)` (`#222733`).
- Focus Ring: `1px solid var(--color-accent-primary)` with zero displacement outline.
- Text: `font-mono` for numbers and currency; standard sans for labels.
- Clear trailing units (e.g. `mm`, `g`, `W`, `$/kWh`) embedded directly inside the input container for foolproof clarity.

### 6.3 3D Viewport Component
- Background: Matte graphite canvas (`#0d0f12`) with calibrated millimeter build bed grid.
- Viewport Toolbar: Compact top-right HUD floating with subtle border and `shadow-md`.
- View Modes: Isometric (ISO), Top (Z), Front (Y), Right (X), Wireframe Toggle, Grid Toggle, Material Shading.
- Camera Interaction Hints: Small, discreet caption at viewport base: `Left-click: Orbit · Right-click: Pan · Scroll: Zoom`.

### 6.4 Mesh Diagnostics Cards (FR-04)
- Structured 2-column or list layout.
- Each item has:
  1. Check Title & concise 1-line definition.
  2. Semantic Badge (`Pass`, `Warning`, `Failed`, `Not Checked`).
  3. Actionable explanation on click/hover for any warning or failure.

---

## 7. Forbidden Patterns Register

The following patterns are **strictly banned** across the entire codebase:
- ❌ Purple-to-blue or cyan-to-indigo gradient text/backgrounds.
- ❌ Artificial radial blur ambient glows (`blur-3xl`, `bg-indigo-500/10` background blobs).
- ❌ Pulsing badge animations on static state labels.
- ❌ Sparkles icons (`<Sparkles />`) used as decoration.
- ❌ Oversized 60px marketing hero banners inside active engineering tool screens.
- ❌ Emoji icons in headers or navigation.
- ❌ Glassmorphism overload (`backdrop-blur-xl` on opaque solid cards).
- ❌ Exaggerated pill-shaped button borders (`rounded-full` on standard rectangular cards).

---

## 8. Implementation Rollout Phases

1. **Step 1 — Foundation (Design Tokens & Base Components):**
   - Update `src/app/globals.css` with clean CSS custom properties and theme tokens.
   - Build reusable atomic UI primitives in `src/components/ui/` (`Button`, `Input`, `Badge`, `Card`, `Tabs`).
2. **Step 2 — Main Navigation & App Header:**
   - Streamline `Navbar.tsx` into a high-density engineering header with model status breadcrumb.
3. **Step 3 — 3D Workspace Screen (FR-01, FR-02, FR-03, FR-04):**
   - Implement the high-efficiency 2-column engineering workbench.
   - Refactor `STLDropzone.tsx`, `ThreeViewport.tsx`, and `ModelMetadataCard.tsx` to conform strictly to the design system.
4. **Step 4 — Cost Estimator Screen (FR-05):**
   - Implement the deterministic calculator with embedded units and clear formula transparency.
5. **Step 5 — Sample Models & Slicer Guide (FR-06, FR-07):**
   - Format technical specifications table for sample models and step-by-step export cards.
6. **Step 6 — Automated Verification & Documentation:**
   - Execute TypeScript check, Vitest unit test suite, and update `docs/PROGRESS.md`.
