# Static architecture

The build validates src/opportunities.json and renders flat HTML files for the homepage, directory, five category pages, seeded details, saved list, support pages, demo authentication and CMS. src/render.mjs runs only in Node during the build. Public rendering helpers are shared with browser modules so the same views can display browser-local changes. JavaScript, CSS, photographs and fonts are served from the same origin.

The runtime fetches only the local catalog. For seeded opportunities, links use listing-ID.html. New listings receive a local UUID and use opportunity.html?id=local-UUID. Seeded pages carry real initial content. Browser-local changes apply when JavaScript runs. The local server accepts GET and HEAD for exported files and can be replaced with an ordinary static host.

## Browser data

Keys use the applikado.v2. prefix. Each listing override, tombstone, saved flag, user, submission, media description and setting has its own key. A local persona ID selects the current experience. Invalid listing overrides are skipped with a visible warning. Built-in records and fictional assets remain in source.

| Action | Public effect |
| --- | --- |
| Save draft or unpublish | Hidden from discovery and the enhanced detail page |
| Publish or edit | Changes appear in the same origin, including other open tabs |
| Delete | A local tombstone hides the record. The immutable source is preserved |
| Submit a practice application or contact form | A new local submission enters the editor review queue |
| Update media or settings | The applicable image description or homepage text changes |
| Change a demo user | Persona selection and local CMS access reflect active status and role |

The saved list is device-wide so a visitor can use it without choosing a persona. Switching personas on the same origin retains that shortlist. The built-in editor remains selectable to keep the demonstration recoverable. Browser storage and roles are visible to the browser owner. A second device, a different port, or a different origin has separate state. No protected data belongs in this demo.

## Migration

The supplied project was a dependency-free Node scaffold with six sample records, a public renderer, native keyword matching, a local server, tests and a static build. The revision retains the seed IDs, extends their metadata, reuses keyword matching and keeps the Node build and preview entry points. The archive contained no Supabase client, database schema, auth SDK, service credentials or API endpoints. New packages support development checks only.
