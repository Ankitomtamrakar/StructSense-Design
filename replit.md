# StructSense - Structural Engineering Design Toolkit

## Overview

StructSense is a comprehensive structural engineering design toolkit for RCC (Reinforced Cement Concrete) structures as per IS456:2000 (Indian Standard). It provides automated design calculations, reinforcement tables, SFD/BMD charts, and PDF report export.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite + Tailwind CSS
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod, drizzle-zod
- **API codegen**: Orval (from OpenAPI spec)
- **Forms**: react-hook-form + @hookform/resolvers
- **Charts**: recharts (SFD/BMD diagrams)
- **PDF Export**: jspdf + jspdf-autotable

## Modules

1. **Slab Design** - One-way and two-way slabs per IS456 Table 27
2. **Beam Design** - Rectangular beam sections with shear design
3. **Column Design** - Short and slender columns per IS456 Annex G
4. **Footing Design** - Isolated spread footings with soil pressure checks

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server with engineering calculations
│   │   └── src/
│   │       ├── lib/        # Engineering calculation engines
│   │       │   ├── slab-design.ts
│   │       │   ├── beam-design.ts
│   │       │   ├── column-design.ts
│   │       │   └── footing-design.ts
│   │       └── routes/     # API route handlers
│   └── structsense/        # React frontend
│       └── src/
│           ├── pages/      # Dashboard, SlabDesign, BeamDesign, ColumnDesign, FootingDesign
│           ├── components/ # AppLayout, ResultsPanel
│           └── lib/        # pdf.ts (PDF export)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
│       └── src/schema/
│           └── designs.ts  # designs table for saved calculations
```

## API Endpoints

- `POST /api/slab/design` - Calculate slab design
- `POST /api/beam/design` - Calculate beam design
- `POST /api/column/design` - Calculate column design
- `POST /api/footing/design` - Calculate footing design
- `GET /api/designs` - List all saved designs
- `POST /api/designs` - Save a design to database
- `GET /api/designs/:id` - Get a saved design by ID
- `DELETE /api/designs/:id` - Delete a saved design

## Design Calculations (IS456:2000)

### Slab Design
- L/d ratio method for section sizing
- Limit state design for bending
- Two-way slab coefficients from IS456 Table 27
- Distribution steel, shear check, deflection check

### Beam Design
- Singly/doubly reinforced sections
- Shear design with stirrups
- L/d ratio deflection check
- Minimum reinforcement per IS456

### Column Design
- Effective length factors per end condition
- Slenderness ratio classification (short vs slender)
- Main longitudinal steel + lateral ties
- IS456 steel percentage limits (0.8% to 6%)

### Footing Design
- Area calculation from net SBC
- Punching shear check
- One-way shear check
- Flexural reinforcement in both directions

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

- **Always typecheck from the root** — run `pnpm run typecheck`
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck

## Package Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly`
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API client from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes

## Color Theme

- Primary: `hsl(214 84% 56%)` — Professional engineering blue
- Sidebar: Dark navy `hsl(222 47% 11%)`
- Background: Light cool white `hsl(210 33% 99%)`
