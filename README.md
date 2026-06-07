# Reading OS

A privacy-first, local-first reading platform designed for focused learning, deep reading, knowledge retention, and personal knowledge management.

Stop collecting PDFs. Start finishing them.

---

## Features

- **Local-First Architecture** — All data stays on your device. No cloud, no accounts, no tracking.
- **PDF Reader** — Full-featured reader with page navigation, progress tracking, and auto-save.
- **Highlights & Notes** — Highlight passages, add notes, and organize your knowledge per book.
- **Bookmarks** — Bookmark important pages for quick reference.
- **Knowledge Vault** — Centralized view of all your highlights, notes, bookmarks, and reflections across every book.
- **Reading Goals** — Set daily page or time goals and track your progress.
- **Reading Analytics** — Dashboard with streaks, reading time, pages read, and completion metrics.
- **Calendar & Reading History** — Visual calendar showing your reading journey with book covers, milestones, and daily activity.
- **Reading Timeline** — Chronological feed of your reading life.
- **Offline Support** — Fully functional without an internet connection.
- **Progressive Web App (PWA)** — Installable on desktop and mobile devices.
- **Import / Export** — Full data portability.
- **Dark Mode** — Elegant light and dark themes.

---

## Privacy

Reading OS stores all data locally on the user's device.

- ✅ No user accounts
- ✅ No cloud sync
- ✅ No analytics tracking
- ✅ No personal data collection
- ✅ No data selling
- ✅ No third-party advertising

Your reading data belongs to you. Always.

---

## Tech Stack

| Category          | Technology                              |
|-------------------|-----------------------------------------|
| Framework         | Next.js 16                              |
| Language          | TypeScript                              |
| Styling           | Tailwind CSS v4                         |
| UI Components     | Shadcn/UI (Radix primitives)            |
| Animation         | Framer Motion                           |
| State Management  | Zustand                                 |
| Storage           | IndexedDB (via `idb`)                   |
| PDF Rendering     | PDF.js (pdfjs-dist)                     |
| Charts            | Recharts                                |
| Icons             | Lucide React                            |
| PWA               | Service Worker + Web App Manifest       |

---

## Screenshots

> *Screenshots coming soon.*

| Home | Reader | Vault | Calendar | Settings |
|------|--------|-------|----------|----------|
|  TBD  |  TBD   |  TBD  |   TBD    |   TBD    |

---

## Installation

### Prerequisites

- **Node.js** 18+ (recommended: 22+)
- **npm** 9+ or **bun** 1.x

### Setup

```bash
# Clone the repository
git clone https://github.com/your-org/reading-os.git
cd reading-os

# Install dependencies
npm install

# Sync PDF.js worker files (required for PDF rendering):
# On Windows:
powershell ./scripts/sync-pdfjs-worker.ps1

# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Development

```bash
# Start development server
npm run dev

# TypeScript type check
npx tsc --noEmit

# Lint
npm run lint

# Production build
npm run build

# Start production server
npm run start
```

---

## Project Structure

```
reading-os/
├── src/
│   ├── app/              # Next.js app router (layout, pages)
│   ├── components/
│   │   ├── app/          # App shell and navigation
│   │   ├── calendar/     # Reading calendar
│   │   ├── dashboard/    # Reading dashboard
│   │   ├── home/         # Home / landing page
│   │   ├── info/         # About, Privacy, Terms, etc.
│   │   ├── library/      # Book library and upload
│   │   ├── memory/       # Session memory and reflections
│   │   ├── reader/       # PDF reader and panels
│   │   ├── settings/     # Settings page
│   │   ├── statistics/   # Reading statistics
│   │   ├── timeline/     # Reading timeline
│   │   ├── vault/        # Knowledge vault
│   │   ├── shared/       # Shared components
│   │   └── ui/           # Shadcn/UI primitives
│   ├── lib/              # Utilities and database layer
│   └── store/            # Zustand state management
├── public/               # Static assets, PWA files, PDF.js workers
├── docs/                 # Documentation
├── scripts/              # Development and build scripts
├── tests/                # Unit and integration tests
├── package.json
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── README.md
```

---

## Roadmap

- **EPUB Support** — Expand beyond PDF to support EPUB format.
- **Reading Queue** — Drag-and-drop priority queue for books.
- **Reading Seasons** — Seasonal reading summaries and achievements.
- **Yearly Reading Story** — Spotify Wrapped–style yearly reading recap.
- **Finish Predictor** — Estimated completion dates based on reading pace.
- **Improved Search** — Full-text search across highlights, notes, and book titles.
- **Reading Sessions** — Enhanced session tracking with per-session memory cards.
- **Data Export** — Export all reading data as JSON.

---

## Contributing

Contributions are welcome! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

---

## License

[MIT](LICENSE) © 2026 Reading OS
