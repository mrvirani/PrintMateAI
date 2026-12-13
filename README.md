<div align="center">

<img src="public/icon-512.png" alt="PrintMate AI Logo" width="96" height="96" />

# PrintMate AI

**Professional 3D Print Studio — Web & Mobile**

A full-stack 3D printing workspace with a real-time WebGL model inspector, AI-assisted cost estimator, live printer monitoring, and a 147-model catalog — available as a Next.js web app and a React Native mobile app.

<br/>

[![Next.js](https://img.shields.io/badge/Next.js-16.4-black?style=flat-square&logo=next.js)](https://nextjs.org)
[![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB?style=flat-square&logo=react)](https://reactnative.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![Three.js](https://img.shields.io/badge/Three.js-r187-white?style=flat-square&logo=three.js&logoColor=black)](https://threejs.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.0-38BDF8?style=flat-square&logo=tailwindcss)](https://tailwindcss.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-F28C28?style=flat-square)](LICENSE)

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
  - [Web App](#web-app-nextjs)
  - [Mobile App](#mobile-app-react-native)
- [Model Catalog](#-model-catalog)
- [Architecture](#-architecture)
- [Contributing](#-contributing)

---

## 🎯 Overview

PrintMate AI is a professional-grade tool for 3D printing businesses and hobbyists. Upload any STL or 3MF file (or pick from the built-in catalog), inspect its geometry in a real-time 3D viewport, generate an itemized cost quote, and send the job directly to a connected printer — all from one place.

The same experience runs on web and on iOS/Android via a React Native app that shares the same data model and business logic.

---

## ✨ Features

### 🌐 Web App
| Feature | Description |
|---|---|
| **3D WebGL Viewport** | Hardware-accelerated Three.js viewer with orbit controls, wireframe, solid, and MatCap shading modes |
| **STL / 3MF Upload** | Drag-and-drop parser with instant mesh diagnostics — triangle count, watertight check, degenerate faces |
| **147-Model Catalog** | Verified printable models across 10 categories with real dimensions and thumbnail previews |
| **Cost Estimator** | Itemized quote — material, electricity, waste buffer — with INR / USD / EUR currency support |
| **Print Invoice** | Shareable PDF-style invoice with client name, specs, and cost breakdown |
| **Slicer Tips** | Per-model recommendations for layer height, infill, supports, and bed adhesion |
| **Image → STL** | AI-assisted image-to-3D conversion with organic mesh generation |
| **Print Simulator** | Animated toolpath preview for FDM/SLA layer simulation |

### 📱 Mobile App (React Native)
| Feature | Description |
|---|---|
| **Full 3D Viewport** | WebGL via WebView with pinch zoom, orbit, turntable, shading presets, and fullscreen mode |
| **Virtualized Gallery** | FlatList with threshold-based pagination — loads 12 cards at a time, appends on scroll |
| **Live Printer Monitor** | Circular progress ring, nozzle/bed temps, pause and cancel controls |
| **Add Printer Wizard** | 4-step onboarding for Bambu Lab, Creality, Prusa, Anycubic, Elegoo, and generic printers |
| **Multilingual** | Full EN / हिंदी / ગુજરાતી translations with live switching |
| **Dark / Light Theme** | System-aware with manual override |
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
│   │   └── image-to-stl/        # AI conversion studio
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
│       │   └── AppContext.tsx    # Global state (models, printers, currency)
│       └── constants/
│           └── languages/        # EN / HI / GU translation strings
│
└── public/
    └── models/                   # STL/3MF files & thumbnails (local only)
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js ≥ 22
- npm or yarn

---

### Web App (Next.js)

```bash
# 1. Install dependencies
npm install

# 2. Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

```bash
# Run tests
npm test

# Type check
npm run typecheck

# Production build
npm run build && npm start
```

> **Note:** The web app reads STL/3MF files from `public/models/samples/`.
> These are excluded from git due to size (~9.6 GB). Copy your model files there before running locally.

---

### Mobile App (React Native)

```bash
cd PrintMateMobile

# 1. Install dependencies
npm install

# 2. iOS — install pods
cd ios && bundle exec pod install && cd ..

# 3. Run on iOS simulator
npm run ios

# 4. Run on Android emulator
npm run android
```

> **Note:** The app uses `useSafeAreaInsets` from `react-native-safe-area-context` to handle
> notches and home indicators. Make sure `SafeAreaProvider` is wrapping the root in `App.tsx` (it is).

---

## 📦 Model Catalog

The catalog ships as a typed JSON file (`src/data/sample-models.json`) with **147 verified STL/3MF models** across 10 categories.

| Category | Count | Examples |
|---|---|---|
| 🦸 Characters | 56 | Iron Man, Batman, Geralt, Voldemort |
| 🛋 Furniture | 32 | Sofas, chairs, cabinets, beds |
| 🗿 Sculpture | 23 | David bust, Sphinx, Moai, Thinker |
| ⚙️ Mechanical | 9 | Engine crankcase, turbofan, bolt |
| 🔧 Functional | 12 | Phone stand, cable clips, wall mounts |
| 🏛 Architecture | 5 | Gothic castle, lighthouse, cathedral |
| 🚗 Vehicles | 4 | X-Wing, DeLorean, jetliner |
| 🔬 Science | 4 | DNA helix, femur, cranial scan |
| 📐 Calibration | 1 | 20mm calibration cube |
| 🩺 Diagnostic | 1 | Defective mesh (test file) |

Each entry includes real dimensions (mm), triangle count, expected print status, license, and optional multi-part assembly structure.

---

## 🏗 Architecture

### Gallery Pagination (Mobile)

The gallery uses React Native `FlatList` with threshold-based incremental loading instead of rendering all 148 cards at once:

```
PAGE_SIZE = 12
onEndReachedThreshold = 0.5   ← triggers next page at 50% scroll depth
windowSize = 5                ← keeps ~5 pages in memory, recycles the rest
```

Changing the search query or category filter resets back to page 1 automatically.

### Safe Area Strategy

Instead of relying on a single outer `SafeAreaView`, insets are applied at the component level:

- **`Header`** — adds `insets.top` to its own padding, so every screen and modal that uses a Header gets correct status bar clearance automatically
- **Modal bottom bars** — each CTA bar adds `insets.bottom` so buttons never hide behind the home indicator
- **`BottomSheetPicker`** — dynamic `paddingBottom: insets.bottom + 20`

### Currency System

All prices are stored in INR internally. The `currencyConfig.rateToInr` multiplier converts at display time — no data migration needed when switching currencies.

---

## 🤝 Contributing

```bash
# Fork the repo, then:
git checkout -b feat/your-feature
git commit -m "feat: describe your change"
git push origin feat/your-feature
# Open a Pull Request
```

Please keep commits small and scoped. TypeScript must pass (`npm run typecheck`) before opening a PR.

---

<div align="center">

Built with ☕ and a lot of filament.

**[github.com/mrvirani/PrintMateAI](https://github.com/mrvirani/PrintMateAI)**

</div>
