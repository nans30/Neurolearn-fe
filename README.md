# Neuro Learn AI — Frontend (`Neurolearn-fe`)

Next.js App Router + TypeScript strict + Tailwind CSS + shadcn/ui + TanStack Query + Zustand.

## Laptop-Friendly Setup (Store & Cache on Drive `D:`)

```powershell
cd D:\Neuro-Learn\Neurolearn-fe
Copy-Item .env.example .env.local
pnpm install --store-dir D:\Neuro-Learn\.cache\pnpm-store
pnpm dev
```

## Quality Checks
```powershell
pnpm typecheck
pnpm lint
pnpm build
```
