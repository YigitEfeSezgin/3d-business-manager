# 3D Business Manager

Local-first web app for managing a personal 3D printing business: products, sales, payments, materials, expenses, and financial performance.

All data is stored in the browser with **Dexie.js / IndexedDB**. No backend, no authentication, and no cloud database.

## Stack

- React + TypeScript + Vite
- Tailwind CSS
- shadcn-style UI components
- Recharts
- Lucide React
- Dexie.js (IndexedDB)

## Getting started

```bash
cd 3d-business-manager
npm install
npm run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`).

### Other commands

```bash
npm run build
npm run preview
```

## Current progress

### Phase 1 complete

- Project scaffold and folder architecture
- TypeScript data models
- Dexie database service with versioning
- CRUD services + validation for all entities
- Financial calculation utilities
- App layout with dark sidebar navigation

### Phase 2 complete

- Functional Dashboard
- Financial summary cards
- Revenue & profit chart
- Recent sales table
- Payment overview
- Placeholder pages for remaining modules
- Optional demo data action in Settings

### Coming next

- Phase 3: full CRUD for Products, Sales, Payments, Expenses, Materials
- Phase 4: Analytics filters, JSON backup/restore, polish
