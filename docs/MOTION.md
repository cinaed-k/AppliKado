# AppliKado 20.1 — Motion polish

Based on 20.0 (reconstructed from the supplied project and subsequent patches). No database migration or new dependency. The animation reference is Prince IT Solutions; this is an original adaptation, not a reproduction of its assets or exact effects. Its live animations could not be viewed from the development environment.

Upload `src/motion.mjs`, `src/styles.css`, `src/render.mjs`, `online/build.mjs` and `test/motion.test.mjs` to the same paths. The motion module is loaded independently in both editions, so a missing optional script cannot block login or data loading. The existing browser application, service worker, images and database are unchanged. If the stylesheet has been independently customized since 20.0, append only the motion block rather than replacing it. If build files have independent edits, merge the script inclusion and online module list addition manually.

- One-time hero introductions, section entrances and staggered cards on the public homepage, About and Resources.
- Real editorial chart bars animate when in view; labels and values remain accurate and static.
- Pointer-only card lift and photo zoom; short button feedback. No automatic video, parallax, scroll hijacking or perpetual decorative loops.
- Motion uses transforms and opacity only, with IntersectionObserver and one batched mutation observer for SPA rendering. Reduced motion is honored, hidden tabs stop active animations, and keyboard focus cancels motion on the focused element. Content stays visible without the optional script.
- Test: npm test; npm run build; npm run build:online (requires configured Supabase environment and installed dependencies). Then check home scrolling, About, Resources, editorial charts, reduced motion and login in a Vercel preview.
