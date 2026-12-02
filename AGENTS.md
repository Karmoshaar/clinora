# Instructions for AI coding tools

Read these before changing anything:

1. `docs/PROJECT_CONTEXT.md`: what the product is, roles and permissions, business rules, API contract, plan and deadline.
2. `frontend/ARCHITECTURE.md`: the feature-first rules. `npm run check:arch` enforces them.
3. `docs/SRS.md` (requirements) and `docs/TASKS.md` (task cards with branch names, dependencies, checklists).
4. `docs/ui-prototype/dcms-ui.html`: the visual reference for every screen.

Rules in short:

- Angular 21 frontend in `frontend/`. UI text is Arabic, layout is RTL.
- One folder per feature in `src/app/features/`. Features import each other only through `@features/<name>`. `shared/` never imports from features.
- Server calls go in `*-api.ts` with a `mock-*-api.ts` twin, chosen by `environment.useMock`.
- The server enforces permissions and money rules; the UI only reflects them.
- Run `npm test` and `ng build` from `frontend/` before finishing.
- Never work on `main`; one branch per task; do not commit or push unless asked.
