# Tests

## Smoke tests (`e2e/`)

Playwright tests that open the app in Chromium and check that the main screens work. CI runs them on every push and pull request (`.github/workflows/ci.yml`).

None of them uses a real account or reaches the database. `e2e/helpers/fakeSession.ts` signs in a made-up user with the roles a test needs, and answers every Supabase request with sample rows.

| File | Covers |
| --- | --- |
| `smoke.spec.ts` | the public pages |
| `smoke-citizen-app.spec.ts` | the citizen app at `/citizen` |
| `smoke-staff-menu.spec.ts` | ConEG Work, the staff menu |
| `smoke-route-roles.spec.ts` | role checks on `/police`, `/postal` and `/units-profiles` |
| `smoke-search-my-work.spec.ts` | the staff search box and My work |
| `smoke-detail-panel.spec.ts` | record details in a side panel |
| `smoke-shared-map.spec.ts` | the shared map |
| `smoke-field-mode.spec.ts` | field mode, offline included |
| `smoke-units.spec.ts` | homes inside a building: declaring, checking, approving a request as one, orders and phone calls |
| `smoke-store-apps.spec.ts` | the ConEG and ConEG Staff phone builds |

To run them, from the project folder:

```bash
npm run test:smoke
```

This starts the dev server unless one is running. To test a production build instead, run `npm run build`, then `npx vite preview --port 4173`, and set `PLAYWRIGHT_TEST_BASE_URL=http://localhost:4173`.

The phone app tests run only against their own build: see the comment at the top of `smoke-store-apps.spec.ts`.

## Database tests (`unit/`)

SQL tests for database functions, written with pgTAP:

- `rpc_functions_test.sql`: address codes (UAC) and completeness scores
- `address_management_test.sql`: approving, rejecting and flagging addresses
- `verification_privacy_test.sql`: residency verification and privacy consent

They need the Supabase CLI and a local database. Run them with `supabase test db` from this folder (`npm run test:unit` here). Each test rolls back its own data. CI doesn't run them.
