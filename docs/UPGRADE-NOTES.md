# Consolidated upgrade notes

This page is the current index for upgrading AppliKado. Earlier phase-by-phase upgrade notes mentioned in a prior handover are not present in this repository. This guide points to the current code and maintained documents rather than guessing at missing historical instructions.

## Source of truth

- **Database schema, policies and seed data:** `supabase/migrations/` and `supabase/seed.sql`. Check the target project's migration ledger first. Apply only reviewed migrations that are still pending, in filename order. Do not replay old migrations or reseed an existing project as a routine upgrade.
- **Builds, environment and hosting:** [Development and deployment](DEPLOYMENT.md). The offline and online build commands both replace `dist/`; select and build the intended edition before serving or deploying it.
- **System boundaries and data flow:** [Architecture](ARCHITECTURE.md).
- **Authentication, account privacy and deletion:** [Account management](ACCOUNT-PRIVACY.md).
- **Browser smoke walkthrough and its limits:** [Browser verification](QA.md).
- **Release handover and live acceptance checklist:** [Final release and handover](FINAL-RELEASE.md).
- **Automated evidence and manual acceptance boundaries:** [Acceptance and audit evidence](TEST-ACCEPTANCE.md).

## Safe upgrade sequence

1. Review the current deployment guide and architecture, then identify the exact application version and edition being deployed.
2. Back up the target database and identify which migrations have already been applied.
3. Review each pending migration and apply it once, in order, to a staging project first when available. Keep private configuration out of frontend build variables.
4. Build the intended edition and use the current quality checks and browser walkthrough documented in [Deployment](DEPLOYMENT.md) and [QA](QA.md).
5. Complete the relevant live checks in the [release acceptance checklist](FINAL-RELEASE.md#acceptance-checklist-live-to-be-completed-by-project-team) before presenting the deployment as verified.

These steps describe the repository's current operating guidance. They do not establish that a production migration, deployment, or live acceptance check has been performed.
