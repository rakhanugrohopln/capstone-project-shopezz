# Database Seed Scripts

- **Automatic Catalog & Admin Seed (Idempotent)**: `npm --prefix Server run seed` (executes `Server/scripts/seed.js` -> `Server/scripts/seedLib.js`).
  - Does NOT fabricate verified customer reviews or fake customer orders.
- **Opt-In Simulated Analytics Seed (Separated)**: `npm --prefix Server run seed:analytics` (executes `Server/scripts/seedAnalytics.js`).
  - Creates a single clearly flagged record (`isSimulatedAnalytics: true`) only if explicitly invoked.
