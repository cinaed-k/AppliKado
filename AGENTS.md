# AppliKado development direction

AppliKado is a Philippine student field guide and a static academic CMS demo. The official visual reference is Handshake’s student site. Review its current page when redesigning. Maintain AppliKado’s own branding, writing and licensed media.

## Product boundaries

- Keep the public homepage editorial and student-facing. Keep management tools inside the separate CMS.
- Use fictional organizations, opportunities and personas. Label practice submissions, local publishing and simulated roles at the point of use.
- Keep the website static and self-contained. Use local JSON for the catalog and origin-scoped browser storage for edits. No credentials, paid APIs, external storage, live feeds or production backend are required.
- Preserve established listing IDs and direct links. Keep the five public category routes in sync with the CMS category choices.
- Bundle assets with their license or credit record. Keep real people in photographs separate from fictional claims or endorsements.

## Implementation

Edit src/, scripts/ and test/. Rebuild dist/ after changes. Escape all text from fixtures and browser-local edits before HTML interpolation. Use the existing validation and search helpers. Keep seeded public pages readable before scripts load.

Use Node.js 22 or newer. Run npm run lint, npm run typecheck, npm test and npm run build. Check real browser behavior after changing filters, forms or CMS actions, including mobile navigation and origin-local persistence. Update docs and DEVELOPMENT_PROGRESS.md when changing a workflow or scope.
