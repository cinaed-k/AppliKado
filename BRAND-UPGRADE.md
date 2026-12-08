# AppliKado 15.2 — Official branding

> **Historical patch notes:** This file describes an earlier 15.2 patch and is not a current installation guide. Use [the README](README.md), [architecture guide](docs/ARCHITECTURE.md), and [deployment guide](docs/DEPLOYMENT.md) for the current project.

This cumulative patch includes the 15.1 UI fixes plus the new supplied AppliKado logo assets. Apply on top of version 15.0 or 15.1. The original logo artwork is retained; white margins are trimmed, background pixels are made transparent, and the standalone symbol is resized for browser/PWA use.

- Primary logo: light navbar.
- Dark-mode badge: dark navbar and dark footer in both themes.
- Monochrome: print styles.
- Standalone icon: favicon, legacy SVG URL, Apple touch icon and PWA icon sizes.
- Existing site colors, page content, authentication, media and database remain intact.

Extract into the existing project folder, preserving `.env` and `.git`. No database migration or dependency installation is needed if 15.0 was already installed. Run `npm test`, `npm run build:online`, `npm start`; then `git add .`, `git commit -m "Integrate official AppliKado branding"`, `git push`. A hard refresh may be needed to replace a cached favicon or installed app icon. Existing installed PWAs may require reinstalling to refresh the home-screen icon.

Validation: 67 automated tests pass; online build with test configuration and offline build pass. Local Chromium component rendering verified correct logo selection, loaded assets and no horizontal overflow or overlap between logo and account controls at widths 320, 390, 960, 961, 1024, 1120 and 1440 in both themes and both guest and signed-in sample states. No live deployment or Supabase testing performed.
