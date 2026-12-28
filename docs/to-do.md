# ConEG to-do list

Work agreed for later. Tick an item when it is finished, and add new ones under "To do".

## To do

### Connect banks and other organisations

Added 26 December 2026. Not started. Do not give any organisation a key until steps 1–4 are done.

- [ ] **1. Agree the rules.** Authorisation from the ministry in charge of Postal Services, a lawyer's confirmation of the data protection basis, and a signed agreement with each organisation (purpose, permitted data, price, penalties).
- [ ] **2. Tighten the existing connection code.** Leave private homes out of the answers, remove approving and rejecting requests, and check the caller in every function. Needs no partner, so it can go first.
  - [ ] In Supabase, under Edge Functions → Secrets, check whether `API_MASTER_KEY` or any `GOV_API_KEY_…` is set, and remove those nobody uses.
- [ ] **3. Give each organisation its own access.** Its own key with permissions, an expiry date, limits, a usage log and instant cancellation. Make the keys created in the admin screen work.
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

### Deletion period for private documents

Added 27 December 2026. Not started. Ownership and home documents are never deleted automatically. Reviewers can no longer open them once the case is decided, but the files stay in storage.

- [ ] **1. Agree the period with a lawyer.** How long to keep each type after the decision, for approved and rejected cases, under Law 1/2016. Include the documents for residency or ownership checks.
- [ ] **2. Build the automatic deletion.** It runs on a schedule, deletes the files whose period has ended and records what was deleted, without keeping the content.
- [ ] **3. Tell people.** State the period where they add a document, in the citizens' manual and in the [retention policy](retention-policy.md).
- [ ] **4. Check that it runs** in Supabase, together with the existing clean-up of old data.

### Own roles for the fire brigade and ambulances

Added 27 December 2026. Built in the code; not yet in use.

Decided: police, fire brigade and ambulances share one dispatch centre (confirmed by the project owner on 27 December 2026).

- [ ] **1. Get the ministries' agreement** in writing: Interior (fire), Health (ambulances) and National Security (police). ConEG now follows the proposal of 27 December 2026 (who decides, who approves backup, who sees what); change it if they decide otherwise.
- [x] **2. Build the roles.** Responder and supervisor per service, shared dispatcher, centre manager.
- [x] **3. Adapt the screens, notices and manuals.** This includes the centre manager's own page (now, dispatchers, results, access), messages to dispatchers, calls and units step by step, and one page each for dispatchers, supervisors and field units, on the computer and the phone.
- [ ] **4. Put it live**: run `20270108120000_5c9e2a74-81d3-4f6b-a0c7-3b7d1e94f258.sql`, `20270109120000_e3b17f60-9a42-4d85-b6c1-2f8d5a70c94e.sql`, `20270110120000_b84f1d6e-27c5-4a93-9e0b-61c8d3a7f250.sql`, `20270111120000_3d7a9c52-4be8-4f10-a6d3-92c5e0b18f47.sql`, `20270112120000_7e2b4c81-95d3-4a6f-b1e8-0c4d9f3a6b25.sql`, `20270113120000_a94c6f13-58e2-4b07-9d3a-e1f7205b8c46.sql` and `20270114120000_6b0f3d18-52c7-4a9e-9e41-c7d2a85f1b36.sql` in Supabase, in that order, deploy the nine functions they need (`process-emergency-alert`, `notify-emergency-operators`, `police-incident-actions`, `decrypt-incident-data`, `process-backup-request`, `admin-user-operations`, `police-analytics-api`, `notify-unit-assignment`, `unit-communications`) and publish the app.
- [ ] **5. Register the units and staff** of the fire brigade and ambulances, check the service of each existing account, and name a centre manager.
- [ ] **6. Train** the dispatchers and the new staff.

## Done

Nothing yet.
