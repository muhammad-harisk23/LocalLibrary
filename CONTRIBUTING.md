# Contributing to Reading OS

Thank you for considering contributing to Reading OS! This project aims to build a privacy-first, local-first reading platform, and every contribution helps.

## Development Setup

1. **Fork and clone** the repository.
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Sync PDF.js workers** (required for PDF rendering):
   ```powershell
   .\scripts\sync-pdfjs-worker.ps1
   ```
   Or manually copy from `node_modules`:
   ```bash
   cp node_modules/pdfjs-dist/build/pdf.mjs public/pdf-lib.mjs
   cp node_modules/pdfjs-dist/build/pdf.worker.min.mjs public/pdf.worker.min.mjs
   ```
4. **Start the dev server:**
   ```bash
   npm run dev
   ```

## Branch Naming

Use descriptive branch names with a conventional prefix:

- `feat/` — New features (e.g., `feat/epub-support`)
- `fix/` — Bug fixes (e.g., `fix/vault-counter-mismatch`)
- `docs/` — Documentation changes (e.g., `docs/api-usage`)
- `refactor/` — Code refactoring (e.g., `refactor/pdf-store`)
- `chore/` — Maintenance tasks (e.g., `chore/update-deps`)

## Commit Conventions

This project uses [Conventional Commits](https://www.conventionalcommits.org/).

```
<type>(<scope>): <description>

[optional body]
```

**Types:** `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `chore`

**Examples:**
```
feat(reader): add EPUB rendering support
fix(vault): correct highlight count mismatch
docs(readme): update installation instructions
```

## Pull Request Requirements

1. **One change per PR** — Keep pull requests focused on a single feature, fix, or improvement.
2. **TypeScript passes** — Run `npx tsc --noEmit` and ensure zero errors.
3. **Lint passes** — Run `npm run lint` and address all warnings.
4. **Build passes** — Run `npm run build` and confirm the output is clean.
5. **No regressions** — If you add or modify application logic, verify existing functionality still works.
6. **Describe your changes** — Provide a clear description of what and why.

## Code Style

- **TypeScript** — Strict mode enabled. Avoid `any` types unless absolutely necessary. Prefer explicit types over inference for public APIs.
- **React** — Use functional components and hooks. Follow React 19 best practices.
- **State Management** — Use Zustand for global state. Keep component-local state in `useState`/`useReducer`.
- **Storage** — All persistent data goes through IndexedDB via the `idb` wrapper in `src/lib/pdf-db.ts`. Never write directly to IndexedDB outside this module.
- **Styling** — Use Tailwind CSS utility classes. Follow the existing design patterns (border radius, spacing, color tokens).
- **Imports** — Use path aliases (`@/` maps to `src/`). Group imports: React → third-party → internal.

## TypeScript Requirements

- `strict: true` in tsconfig — adhere to strict type checking.
- Prefer `interface` over `type` for object shapes.
- Use `const` assertions for literal types.
- Avoid `// @ts-ignore` and `// @ts-expect-error` unless documenting a known limitation.
- All new files must have proper TypeScript types for exports and function signatures.

## Testing

Place test files in the `tests/` directory at the project root:

```
tests/
├── _clear_all_data.test.ts
├── _getCurrentGoal_bug.test.ts
├── _minutes_goal_e2e.test.ts
├── _minutes_goal_forensic.test.ts
└── _minutes_goal_regression.test.ts
```

Run tests with:

```bash
npx tsx tests/<test-file>.ts
```

When adding new functionality, include tests that verify:
- Correctness of data operations
- Edge cases (empty states, boundary values)
- State transitions (loading, empty, error)

## Questions?

Open a [GitHub Discussion](https://github.com/your-org/reading-os/discussions) or check the existing issues for similar topics.

---

Thank you for helping make Reading OS better!
