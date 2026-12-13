<div align="center">

<img src="public/icon-512.png" alt="PrintMate AI Logo" width="96" height="96" />

# PrintMate 3D

**Professional 3D Printing Companion — Web & Mobile**

Inspect, calculate, and print with ease. A full-stack 3D printing workspace with a real-time WebGL model inspector, AI-assisted cost estimator, live printer monitoring, and a 147-model catalog.

<br/>

[![Next.js](https://img.shields.io/badge/Next.js-16.4-black?style=flat-square&logo=next.js)](https://nextjs.org)
[![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB?style=flat-square&logo=react)](https://reactnative.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![Three.js](https://img.shields.io/badge/Three.js-r187-white?style=flat-square&logo=three.js&logoColor=black)](https://threejs.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.0-38BDF8?style=flat-square&logo=tailwindcss)](https://tailwindcss.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-F28C28?style=flat-square)](LICENSE)

</div>

---

## 🌐 Web App

> Design. Preview. Print.

<div align="center">
  <img src="docs/mockups/mockup-web-showcase.png" alt="PrintMate 3D — Web App Showcase" width="100%" />
</div>

---

## 📱 Mobile App

> Design. Inspect. Print.

<div align="center">
  <img src="docs/mockups/mockup-mobile-screens.png" alt="PrintMate 3D — Mobile App Screens" width="100%" />
</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Model Catalog](#-model-catalog)
- [Architecture](#-architecture)
- [Contributing](#-contributing)

---

## 🎯 Overview

PrintMate 3D is a professional-grade tool for 3D printing businesses and hobbyists. Upload any STL or 3MF file (or pick from the built-in 147-model catalog), inspect its geometry in a real-time 3D viewport, generate an itemized cost quote, and send the job directly to a connected printer — all from one place.

The same experience runs on web (Next.js) and natively on iOS & Android via React Native, sharing the same data model and business logic.

---

## ✨ Features

### 🌐 Web App

| Feature | Description |
|---|---|
| **3D WebGL Viewport** | Hardware-accelerated Three.js viewer — orbit, wireframe, solid, MatCap, Surface Normals shading |
| **STL / 3MF Upload** | Drag-and-drop parser with instant mesh diagnostics — triangles, watertight, degenerate faces |
| **147-Model Catalog** | Verified printable models across 10 categories with dimensions and thumbnail previews |
| **Cost Estimator** | Itemized quote — material, electricity, waste buffer — INR / USD / EUR |
| **Print Invoice** | Shareable PDF-style invoice with client name, specs, and full cost breakdown |
| **Slicer Tips** | Per-model recommendations: layer height, infill, supports, bed adhesion |
| **Image → STL** | AI-assisted image-to-3D conversion with organic mesh generation |
| **Print Simulator** | Animated toolpath preview for FDM/SLA layer simulation |

### 📱 Mobile App (React Native)

| Feature | Description |
|---|---|
| **Full 3D Viewport** | WebGL via WebView — pinch zoom, orbit, turntable, shading presets, fullscreen |
| **Virtualized Gallery** | FlatList with threshold-based pagination — 12 cards per page, appends on scroll |
| **Live Printer Monitor** | Circular progress ring, nozzle/bed temps, pause and cancel controls |
| **Add Printer Wizard** | 4-step onboarding for Bambu Lab, Creality, Prusa, Anycubic, Elegoo |
| **Cost Estimator** | Material selection, infill density, real-time cost with PDF invoice export |
| **Printer Fleet** | Manage multiple printers, view live status, temperatures, and print progress |
| **Multilingual** | Full EN / हिंदी / ગુજરાતી translations with live switching |
| **Safe Area** | Correct insets on every screen and modal — including Dynamic Island iPhones |

---

## 🛠 Tech Stack

### Web
```
Next.js 16     →  App Router, SSR, API routes
React 19       →  UI components
Three.js r187  →  3D WebGL viewport
Tailwind CSS 4 →  Utility-first styling
TypeScript 5   →  Full type coverage
Vitest         →  Unit tests
```

### Mobile
```
React Native 0.88        →  Cross-platform iOS & Android
react-native-webview     →  Three.js viewport inside WebView
react-native-svg         →  Circular progress charts
react-native-safe-area   →  Notch & home indicator handling
AsyncStorage             →  Persistent user preferences
TypeScript 6             →  Full type coverage
```

---

## 📁 Project Structure

```
PrintMateAI/
│
├── src/                          # Next.js web app
│   ├── app/
│   │   ├── page.tsx              # Main studio page
│   │   └── api/ai-3d/            # Image-to-3D API route
│   ├── components/
│   │   ├── viewport/             # Three.js 3D viewer
│   │   ├── calculator/           # Cost estimator & invoice
│   │   ├── inspector/            # Mesh diagnostics cards
│   │   ├── simulator/            # Print simulation modal
│   │   └── image-to-stl/         # AI conversion studio
│   ├── data/
│   │   ├── sample-models.json    # 147-model catalog
│   │   └── sample-models.ts      # Typed catalog loader
│   └── lib/
│       ├── stl-parser.ts         # Binary & ASCII STL parser
│       ├── gcode-generator.ts    # G-code generation
│       ├── mesh-diagnostics.ts   # Watertight / normal checks
│       └── support-generator.ts  # Auto-support placement
│
├── PrintMateMobile/               # React Native mobile app
│   └── src/
│       ├── screens/
│       │   ├── home/             # Dashboard with featured models
│       │   ├── gallery/          # Virtualized model browser
│       │   ├── inspector/        # 3D viewer + mesh stats
│       │   ├── estimator/        # Quote calculator
│       │   ├── printers/         # Printer fleet manager
│       │   └── settings/         # Language, theme, defaults
│       ├── components/
│       │   ├── viewport/         # Three.js WebView viewport
│       │   ├── printers/         # Add / Confirm / Progress modals
│       │   ├── calculator/       # Print invoice sheet
│       │   └── ui/               # Buttons, Header, Icons, Pickers
│       ├── data/
│       │   ├── sampleModels.ts   # 148-model mobile catalog
│       │   ├── modelThumbnails.ts # Static require() thumbnail map
│       │   └── printerPresets.ts # Brand & model presets
│       ├── context/
│       │   └── AppContext.tsx    # Global state — models, printers, currency
│       └── constants/
│           └── languages/        # EN / HI / GU translation strings
│
├── docs/
│   └── mockups/                  # App showcase images
│       ├── mockup-web-showcase.png
│       └── mockup-mobile-screens.png
│
└── public/
    └── models/                   # STL/3MF files & thumbnails (local only, gitignored)
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js ≥ 22
- npm or yarn

---

### Web App (Next.js)

```bash
# Install dependencies
npm install

# Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

```bash
npm test          # unit tests
npm run typecheck # TypeScript check
npm run build     # production build
```

> **Note:** STL/3MF files live in `public/models/samples/` — excluded from git due to size (~9.6 GB). Copy your model files there before running locally.

---

### Mobile App (React Native)

```bash
cd PrintMateMobile

# Install dependencies
npm install

# iOS — install pods
cd ios && bundle exec pod install && cd ..

# Run
npm run ios      # iOS simulator
npm run android  # Android emulator
```

---

## 📦 Model Catalog

147 verified STL/3MF models across 10 categories, shipped as a typed JSON catalog.

| Category | Count | Examples |
|---|---|---|
| 🦸 Characters | 56 | Iron Man, Batman, Geralt, Voldemort |
| 🛋 Furniture | 32 | Sofas, chairs, cabinets, beds |
| 🗿 Sculpture | 23 | David bust, Sphinx, Moai, Thinker |
| ⚙️ Mechanical | 9 | Engine crankcase, turbofan, bolt |
| 🔧 Functional | 12 | Phone stand, cable clips, wall mounts |
| 🏛 Architecture | 5 | Gothic castle, lighthouse, cathedral |
| 🚀 Vehicles | 4 | X-Wing, DeLorean, jetliner |
| 🔬 Science | 4 | DNA helix, femur, cranial scan |
| 📐 Calibration | 1 | 20 mm calibration cube |
| 🩺 Diagnostic | 1 | Defective mesh test file |

---

## 🏗 Architecture

### Gallery Pagination (Mobile)

FlatList with threshold-based incremental loading — renders 12 cards on open, appends the next 12 when the user scrolls to 50% of the remaining list. Filter or search resets back to page 1.

```
PAGE_SIZE = 12  ·  onEndReachedThreshold = 0.5  ·  windowSize = 5
```

### Safe Area Strategy

Insets are applied at the component level rather than relying on a single outer wrapper:

- **`Header`** — adds `insets.top` dynamically, so every screen and modal gets correct status bar clearance
- **Modal bottom bars** — each CTA bar adds `insets.bottom` so buttons clear the home indicator
- **`BottomSheetPicker`** — `paddingBottom: insets.bottom + 20`

### Currency System

All prices stored in INR internally. `currencyConfig.rateToInr` converts at display time — no data migration when switching currencies.

---

## 🤝 Contributing

```bash
git checkout -b feat/your-feature
git commit -m "feat: describe your change"
git push origin feat/your-feature
# Open a Pull Request
```

TypeScript must pass (`npm run typecheck`) before opening a PR.

---

<div align="center">

**Design. Inspect. Print.**

[github.com/mrvirani/PrintMateAI](https://github.com/mrvirani/PrintMateAI)

</div>
