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

## Done

Nothing yet.
