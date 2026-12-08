# Browser verification

This optional browser walkthrough covers the offline/demo edition. Run `npm run build`, then run `python docs/qa/browser_smoke.py` from the project root with Python, the Playwright Python package and its Chromium browser installed. These are external test prerequisites and are not installed by `npm ci` or declared in `package.json`. The script starts its own loopback production server on an available port and creates a fresh browser context. The application itself runs without Python or a browser testing package.

Set CHROMIUM_BIN to use an existing Chromium executable. Set AXE_SCRIPT to a local copy of axe.min.js to include seven WCAG A/AA page scans. SCREENSHOTS selects the screenshot directory. The default path is ../evidence.

The walkthrough covers public navigation at desktop, tablet and mobile widths, mobile filters, stored shortlists, native dialog dismissal, form validation, practice applications, contact messages, demo registration and login, draft creation, publishing, editing, unpublishing, deletion, review, media descriptions, demo users and homepage settings. It also checks missing listings, damaged storage, broken images, horizontal overflow and runtime errors. The tests use fictional data in an isolated browser context.
