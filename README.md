# Reading OS

A privacy-first, local-first reading platform designed for focused learning, deep reading, knowledge retention, and personal knowledge management.

Stop collecting PDFs. Start finishing them.

The Problem
Most people download books, research papers, and articles they genuinely intend to read. But without a system, those PDFs accumulate — bookmarks buried, progress forgotten, insights lost. This phenomenon has a name: reading debt. The gap between what you've collected and what you've actually finished.

Traditional PDF readers treat every file as a one-time document. They don't help you build a reading practice, remember what you've learned, or make progress across multiple books.

The Solution
Reading OS reimagines the PDF reader as a personal reading operating system. It's built around three core principles:

•
Organize — Your library, your way. Categories, queues, and smart filters keep your reading list manageable.
•
Remember — Highlights, notes, bookmarks, and reflections form a Knowledge Vault that captures what you learn.
•
Finish — Reading momentum, daily goals, finish predictors, and reading debt tracking keep you accountable.


Our Philosophy
Privacy First
Your PDFs never leave your device. No accounts, no uploads, no cloud. Reading is a private act.

Local First
Everything runs in your browser. Your data is stored in IndexedDB — you own it, always.

Reader Focused
Clean typography, distraction-free reading, realistic ink highlights, and natural page navigation.

Completion Oriented
Every feature is designed to help you finish books — not just start them.
---

Mission & Vision
Mission: To transform how people read digital books by building a reading environment that respects privacy, values completion, and makes knowledge retention natural.

Vision: A world where every PDF you download becomes something you actually read, understand, and remember — not another file in an ever-growing digital pile.

                                                         Privacy Policy
                                                         
Reading OS is designed from the ground up as a privacy-first, local-first application.
We fundamentally believe that your reading data belongs to you and only you.
Unlike cloud-based reading platforms, Reading OS does not have servers that store your files,
does not maintain user accounts, and does not track your reading behaviour. This Privacy Policy
explains in detail how your data is handled.

No Accounts or Registration
Reading OS does not require you to create an account, register an email address,
choose a username, or provide any personal information. There is no login system, no password
storage, and no profile creation. You begin using the application immediately upon loading it
in your browser. This is by design — reading should not require you to surrender your identity.

Local Data Storage (IndexedDB)
All data in Reading OS — including your uploaded PDFs, reading progress, bookmarks,
highlights, notes, reflections, and reading statistics — is stored exclusively in your
browser's IndexedDB database. IndexedDB is a client-side storage technology that keeps data
on your device. No data is transmitted to any external server, API, or cloud service.
Your data persists in your browser until you choose to clear it.

Your PDFs Never Leave Your Device
When you upload a PDF to Reading OS, the file is read entirely within your browser
using the PDF.js library. The file is stored in your browser's IndexedDB and is never
transmitted over a network. There are no remote PDF processing services, no cloud storage
integrations, and no server-side rendering. Reading OS cannot access your PDFs, your highlights,
your notes, or any other data you create within the application.

No Tracking, Analytics, or Advertising
Reading OS does not include any tracking scripts, analytics services, advertising
networks, or third-party monitoring tools. We do not collect page views, session recordings,
click heatmaps, or any other form of usage analytics. There are no cookies used for tracking
purposes. The only data that exists is what you choose to store locally on your device.

Offline Functionality
Reading OS is a Progressive Web App (PWA) that works fully offline. Once loaded,
the application and your data are available without an internet connection. No data is
transmitted to or from any server during normal use. The application does not require
network access to function.

Third-Party Services
Reading OS does not integrate with any third-party services, APIs, or cloud platforms.
There are no social logins, no cloud sync providers, no analytics services, and no external
content delivery networks that process your data. The only network request made by the
application is to load the application itself from your web server.

Your Rights
Because Reading OS stores all data locally on your device, you have full control
over your information. You can export your data at any time using the built-in export feature
in Settings. You can clear all data from the application through your browser's storage
settings or the Clear Data option in Settings. Since we do not store any data on servers,
there is no data for us to delete on your behalf. You are in complete control.

Changes to This Policy
This Privacy Policy may be updated from time to time. Any changes will be reflected
on this page. Since Reading OS does not collect your contact information, we cannot notify
you of changes directly. We encourage you to review this policy periodically. The effective
date of the most recent update is noted at the bottom of this page.

                                                  Security & Data Protection

Reading OS uses the IndexedDB API built into modern web browsers to store all application data. IndexedDB is a client-side, NoSQL storage system that keeps structured data directly on your device. Unlike localStorage (which has a 5MB limit), IndexedDB can store large binary files — including your PDFs — efficiently and performantly.

Your data is stored in a browser-specific database. This means data stored in Chrome is not accessible from Firefox, and data on one device is not accessible from another. This is a security feature — your data is isolated to the specific browser and device you use.

Local-First Architecture
Reading OS follows a local-first architecture. Every operation — PDF rendering, text extraction, highlight management, bookmark creation, note taking, and analytics calculation — happens entirely within your browser using client-side JavaScript. There are no backend servers, no remote APIs, and no data transmission.

PDF parsing and rendering are performed by PDF.js, a JavaScript library that runs entirely in your browser. All text layer extraction, highlight positioning, and annotation rendering is done client-side. Your files are never sent to an external service for processing.

Browser Sandbox Protections
Reading OS runs within your browser's security sandbox. Modern browsers enforce strict isolation between web applications and the underlying operating system. This means:

•
The application cannot access files outside its designated storage area
•
Other websites cannot access Reading OS's data (same-origin policy)
•
The application runs over HTTPS in production, preventing data interception
•
Automatic browser updates ensure you always have the latest security patches
No Cloud Synchronization
Reading OS does not include any cloud synchronization features. Your data is not replicated to external servers, cloud storage, or other devices. If you need to transfer data between devices, use the built-in Export feature in Settings to download a JSON backup, then transfer the file manually and use Import on the other device. You are responsible for your own backups.

Security Limitations & Your Responsibility
While Reading OS is designed with privacy and security as core principles, please be aware of the following limitations:

•
Data is tied to your browser. Clearing browser data will remove all Reading OS data.
•
If you use multiple devices, your data does not automatically sync between them.
•
The security of your device (passcode, encryption, malware) determines the security of your data.
•
PDF.js rendering quality depends on your browser's capabilities and PDF file structure.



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
