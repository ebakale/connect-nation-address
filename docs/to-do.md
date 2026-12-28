# ConEG to-do list

Work agreed for later. Tick an item when it is finished, and add new ones under "To do".

## To do

### Connect banks and other organisations

Added 26 December 2026. Not started. Do not give any organisation a key until steps 1–4 are done.

- [ ] **1. Agree the rules.** Authorisation from the ministry in charge of Postal Services, a lawyer's confirmation of the data protection basis, and a signed agreement with each organisation (purpose, permitted data, price, penalties).
- [ ] **2. Tighten the existing connection code.** Leave private homes out of the answers, remove approving and rejecting requests, and check the caller in every function. Needs no partner, so it can go first.
  - [ ] In Supabase, under Edge Functions → Secrets, check whether `API_MASTER_KEY` or any `GOV_API_KEY_…` is set, and remove those nobody uses.
- [ ] **3. Give each organisation its own access.** Its own key with permissions, an expiry date, limits, a usage log and instant cancellation. The old admin screen for keys was removed because its keys opened nothing; build a new one with keys that work.
- [ ] **4. Build the address check with the person's approval.** The person approves in the ConEG app; the organisation gets only yes or no, the type of proof (declared or proven with documents) and the date.
- [ ] **5. Signed notifications**, only if partners need them.
- [ ] **6. Pilot with one bank.** Test key and invented data first, then a security review, then a real key.

### Digital postal code

Added 26 December 2026. Not started. Do not build until the ministry's format is known.

Proposal: five digits for a delivery zone, such as `20104` (region 2, town 01, zone 04; `00` means the whole town). ConEG works it out from the address's position. The full code (UAC) and short code stay as they are.

- [ ] **1. Ask the ministry about its format.** The Ministry of Transport, Telecommunications and Civil Aviation announced a national digital postal code system for July–December 2026. Adopt its format if there is one; if not, present this proposal.
- [ ] **2. Get one standard approved** covering both the UAC and the postal code.
- [ ] **3. Draw the pilot zones.** 10–20 zones in Malabo, with the couriers, following streets, rivers and neighbourhoods.
- [ ] **4. Build it in ConEG.** Zones with code, boundary, office and start date; a screen to draw them; the code on every address, label, printed card, search result and SMS reply; orders sorted by zone. Codes are never reused, and the office is not part of the code.
- [ ] **5. Pilot in Malabo for a month**, adjust, then extend to Bata and the other towns.
- [ ] **6. Publish the codes** (map, search, free list) and register the format with the Universal Postal Union.

### Registry screens step by step

Added 28 December 2026. Live since 28 December 2026, as reported by the owner.

- [x] **1. Put them live.** In Supabase, run migration `20270118120000`. Then publish the app.
- [ ] **2. Try them for real**: a field agent sends an address, a verifier decides it, a registrar joins two codes of one place.

### System administrator's pages

Added 28 December 2026. Live since 28 December 2026, as reported by the owner.

- [x] **1. Put them live.** In Supabase, run migration `20270119120000` and deploy `admin-user-operations`. Then publish the app.
- [ ] **2. Delete the functions no longer used** in Supabase: `import-google-maps-addresses`, `fix-missing-nar-address`, `save-translation-fix` and `suggest-translation`.
- [ ] **3. Open System status** and deal with what it shows, if anything is marked for review.
- [ ] **4. Take away the unused roles** that Accounts lists, if anyone has one.

### Monthly archiving of old rejected requests

Added 28 December 2026. Built, not yet live. On the 1st of each month at 3:00 UTC, requests rejected over 6 months ago go to the archive, and those rejected over 24 months ago are no longer linked to a person.

- [ ] **1. Put it live.** In Supabase, run migration `20270120120000`. Then publish the app.
- [ ] **2. Check the first run** in System status, after 3:00 UTC on the 1st of the month.

### List of all users and its download

Added 28 December 2026. Built, not yet live.

- [ ] **1. Put it live.** In Supabase, run migration `20270121120000`. Then publish the app.
- [ ] **2. Try it**: in Accounts, open All users, download the list, and check that System status shows the download.

### Deletion period for private documents

Added 27 December 2026. Not started. Ownership and home documents are never deleted automatically. Reviewers can no longer open them once the case is decided, but the files stay in storage.

- [ ] **1. Agree the period with a lawyer.** How long to keep each type after the decision, for approved and rejected cases, under Law 1/2016. Include the documents for residency or ownership checks.
- [ ] **2. Build the automatic deletion.** It runs on a schedule, deletes the files whose period has ended (also files whose request was archived and no longer appears in the main tables) and records what was deleted, without keeping the content.
- [ ] **3. Tell people.** State the period where they add a document, in the citizens' manual and in the [retention policy](retention-policy.md).
- [ ] **4. Check that it runs** in Supabase, together with the existing clean-up of old data.

### Emergency reports from citizens

Added 28 December 2026. Live since 28 December 2026, as reported by the owner.

- [x] **1. Put it live.** In Supabase, run migration `20270115120000`, then deploy `process-emergency-alert` and `notify-incident-reporter`. Then publish the app.
- [x] **2. Try it for real**: one report from Malabo and one from a town without a dispatcher; check who receives it and what the phone shows.

### Own roles for the fire brigade and ambulances

Added 27 December 2026. Live since 28 December 2026; not yet in daily use.

Decided: police, fire brigade and ambulances share one dispatch centre (confirmed by the project owner on 27 December 2026).

- [ ] **1. Get the ministries' agreement** in writing: Interior (fire), Health (ambulances) and National Security (police). ConEG now follows the proposal of 27 December 2026 (who decides, who approves backup, who sees what); change it if they decide otherwise.
- [x] **2. Build the roles.** Responder and supervisor per service, shared dispatcher, centre manager.
- [x] **3. Adapt the screens, notices and manuals.** This includes the centre manager's own page (now, dispatchers, results, access), messages to dispatchers, calls and units step by step, and one page each for dispatchers, supervisors and field units, on the computer and the phone.
- [x] **4. Put it live.** Done on 28 December 2026: the seven migrations (`20270108120000` to `20270114120000`) were checked in Supabase, the owner deployed the functions, and the app is published.
- [x] **Put the backup correction live**: run migrations `20270116120000` and `20270117120000`, deploy `process-backup-request`, then publish the app. Only supervisors who cover the place can decide, and region or national dispatchers are told too.
- [x] **Put the crew warning correction live**: deploy `notify-unit-assignment`, then publish the app.
- [ ] **Try it for real** with a test unit: a call, a unit sent, backup approved, a message, and the incident closed.
- [ ] **5. Register the units and staff** of the fire brigade and ambulances, check the service of each existing account, and name a centre manager.
- [ ] **6. Train** the dispatchers and the new staff.

## Done

Nothing yet.
