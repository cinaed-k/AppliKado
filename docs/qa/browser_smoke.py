from __future__ import annotations

from collections import Counter
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import subprocess

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
CATALOG = json.loads((ROOT / "src" / "opportunities.json").read_text(encoding="utf-8"))
PUBLISHED = [row for row in CATALOG if row.get("status") == "published"]
CATEGORY_ROUTES = [
    "scholarships",
    "internships",
    "competitions",
    "events",
    "courses",
]
NOW_MANILA = datetime.now(timezone(timedelta(hours=8))).date()
OPEN_ROWS = [
    row
    for row in PUBLISHED
    if row.get("deadline") and row["deadline"] >= NOW_MANILA.isoformat()
]
LISTING = max(OPEN_ROWS or PUBLISHED, key=lambda row: row["deadline"])
APPLICATION_LISTING = max(OPEN_ROWS, key=lambda row: row["deadline"]) if OPEN_ROWS else None

assert PUBLISHED, "The browser smoke walkthrough needs at least one published catalog listing."

screenshots = Path(os.environ.get("SCREENSHOTS", "../evidence"))
if not screenshots.is_absolute():
    screenshots = ROOT / screenshots
screenshots.mkdir(parents=True, exist_ok=True)

server = subprocess.Popen(
    ["node", "scripts/server.mjs", "--production"],
    cwd=ROOT,
    env={**os.environ, "PORT": "0"},
    stdout=subprocess.PIPE,
    stderr=subprocess.STDOUT,
    text=True,
    encoding="utf-8",
)
browser = None

try:
    ready = server.stdout.readline().strip() if server.stdout else ""
    if not ready.startswith("AppliKado: http://"):
        raise RuntimeError(f"Local server did not start: {ready or 'no output'}")
    base = ready.split()[-1].rstrip("/") + "/"

    with sync_playwright() as playwright:
        launch_options = {"args": ["--no-sandbox"]}
        if os.environ.get("CHROMIUM_BIN"):
            launch_options["executable_path"] = os.environ["CHROMIUM_BIN"]
        browser = playwright.chromium.launch(**launch_options)
        context = browser.new_context()
        page = context.new_page()
        page.set_default_timeout(6000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))

        def visit(path: str) -> None:
            page.goto(base + path)
            page.wait_for_function("document.readyState === 'complete'")
            page.wait_for_function("document.querySelector('main') !== null")
            page.wait_for_load_state("networkidle")

        def wait_route(path: str, key: str = "", value: str = "") -> None:
            page.wait_for_function(
                """([path, key, value]) =>
                    location.pathname === path &&
                    (!key || new URLSearchParams(location.search).get(key) === value)""",
                arg=[path, key, value],
            )

        def snap(name: str) -> None:
            page.evaluate("() => document.fonts.ready.then(() => true)")
            page.screenshot(path=str(screenshots / f"{name}.png"))

        def check_public_page(width: int, path: str) -> None:
            visit(path)
            page.evaluate(
                "() => { for (const image of document.images) image.loading = 'eager'; }"
            )
            page.wait_for_function(
                "() => Array.from(document.images).every((image) => image.complete)"
            )
            assert page.evaluate(
                "document.documentElement.scrollWidth <= innerWidth"
            ), (width, path, "horizontal overflow")
            assert not page.locator("img").evaluate_all(
                "(images) => images.some((image) => image.complete && !image.naturalWidth)"
            ), (width, path, "broken image")

        # Sign in with a fictional local persona so save and submission flows
        # exercise the authenticated demo behavior.
        visit("register.html")
        page.get_by_label("Demo nickname").fill("Smoke Student")
        page.get_by_role("button", name="Create demo profile").click()
        wait_route("/saved")

        category_counts = Counter(row["category"] for row in PUBLISHED)
        most_common_category, expected_category_count = category_counts.most_common(1)[0]

        for name, width, height in [
            ("Desktop", 1440, 960),
            ("Tablet", 768, 1024),
            ("Mobile", 390, 844),
        ]:
            page.set_viewport_size({"width": width, "height": height})
            check_public_page(width, "index.html")
            snap(f"Home-{name}")

            routes = [
                "explore",
                *CATEGORY_ROUTES,
                f"listing-{LISTING['id']}",
                "saved",
                "about",
                "resources",
                "deadlines",
                "faq",
                "contact",
                "login",
                "register",
                "cms",
            ]
            for route in routes:
                check_public_page(width, f"{route}.html")

            if name == "Mobile":
                page.locator(".mobilemenu summary").click()
                page.locator(".mobilemenu").get_by_role(
                    "link", name="Explore", exact=True
                ).click()
                page.locator(".filter-options summary").click()
                page.get_by_label("Category", exact=True).select_option(
                    most_common_category
                )
                expect(page.locator(".counter")).to_have_text(
                    f"{expected_category_count} "
                    f"{'opportunity' if expected_category_count == 1 else 'opportunities'}"
                )

        page.set_viewport_size({"width": 1440, "height": 960})
        visit("explore.html")
        snap("Explore-Desktop")

        # Verify the source-review date/status printed on each current catalog card.
        for row in PUBLISHED:
            card = page.locator(".listing").filter(
                has=page.get_by_role("link", name=row["title"], exact=True)
            )
            status = card.locator(".listing-source-status")
            if row.get("source_checked_at"):
                formatted_date = page.evaluate(
                    """(date) => new Intl.DateTimeFormat("en-PH", {
                        timeZone: "Asia/Manila",
                        year: "numeric",
                        month: "short",
                        day: "numeric"
                    }).format(new Date(date))""",
                    row["source_checked_at"],
                )
                expect(status).to_contain_text(f"Source reviewed: {formatted_date}")
            elif row.get("source_url"):
                expect(status).to_contain_text("not reviewed")
            else:
                expect(status).to_contain_text("No official source provided")

        page.get_by_label("Search", exact=True).fill(LISTING["title"])
        expect(page.locator(".listing")).to_have_count(1)
        page.get_by_label("Location", exact=True).select_option(LISTING["location"])
        expect(page.locator(".listing")).to_have_count(1)

        page.get_by_label("Search", exact=True).fill(
            "smoke-query-with-no-catalog-match"
        )
        expect(page.get_by_text("No matches here.")).to_be_visible()
        page.get_by_role("button", name="Clear", exact=True).click()
        page.get_by_label("Sort", exact=True).select_option("title")
        titles = page.locator(".listing h2").all_text_contents()
        expected_titles = page.evaluate(
            "(values) => [...values].sort((left, right) => left.localeCompare(right))",
            titles,
        )
        assert titles == expected_titles, (titles, expected_titles)
        assert len(titles) == len(PUBLISHED), (len(titles), len(PUBLISHED))

        detail_route = f"listing-{LISTING['id']}.html"
        page.get_by_role("link", name=LISTING["title"], exact=True).click()
        expect(page.locator("h1")).to_have_text(LISTING["title"])
        expect(page.locator(".note")).to_be_visible()
        if LISTING.get("source_checked_at"):
            expect(page.locator(".note")).to_contain_text("Last review:")
        snap("Opportunity-Desktop")

        page.get_by_role("button", name=f"Save {LISTING['title']}").click()
        visit("saved.html")
        expect(page.get_by_role("link", name=LISTING["title"], exact=True)).to_be_visible()

        visit(detail_route)
        if APPLICATION_LISTING:
            page.get_by_role("button", name="Practice application").click()
            expect(page.locator("#dialog")).to_be_visible()
            page.keyboard.press("Escape")
            expect(page.locator("#dialog")).not_to_be_visible()

            page.get_by_role("button", name="Practice application").click()
            page.get_by_role("button", name="Submit practice application").click()
            assert page.locator("#apply :invalid").count() > 0
            page.get_by_label("Why would you like to join?").fill(
                "Practice field notes for a capstone."
            )
            page.get_by_role("button", name="Submit practice application").click()
            expect(page.locator("#toast")).to_contain_text("saved")

        visit("contact.html")
        page.get_by_label("Demo nickname").fill("Smoke Student")
        page.get_by_label("Subject").fill("Sample question")
        page.get_by_label("Message", exact=True).fill(
            "Which sample brief covers fieldwork?"
        )
        page.get_by_role("button", name="Save demo message").click()
        expect(page.locator("#toast")).to_contain_text("saved")

        visit("register.html")
        page.get_by_label("Demo nickname").fill("Demo Classmate")
        page.get_by_role("button", name="Create demo profile").click()
        wait_route("/saved")

        visit("cms.html")
        expect(page.get_by_text("Choose demo persona", exact=False)).to_be_visible()
        visit("login.html")
        page.get_by_label("Demo persona").select_option("editor")
        page.get_by_role("button", name="Enter demo").click()
        wait_route("/cms")
        snap("CMS-Desktop")

        visit("cms.html?tab=review")
        expect(page.get_by_text("Sample question", exact=True)).to_be_visible()
        review = (
            page.locator(".adminrow")
            .filter(has_text="Sample question")
            .locator("[data-review]")
        )
        review.locator("select").select_option("Reviewed")
        review.get_by_role("button", name="Update review").click()
        expect(page.get_by_text("Contact message · Reviewed", exact=True)).to_be_visible()

        visit("cms.html?tab=edit")
        for name, value in [
            ("title", "Practice Wetland Grant"),
            ("organization", "Demo Field Studio"),
            ("location", "Dagupan"),
            ("summary", "Map a local wetland."),
            ("audience", "Student teams"),
            ("benefits", "PHP 8,000 materials award"),
            ("details", "A proposal and campus adviser"),
            ("deadline", "2028-12-01"),
            ("tags", "Water, Research"),
        ]:
            page.locator(f'#edit [name="{name}"]').fill(value)
        page.get_by_role("button", name="Save draft").click()
        wait_route("/cms", "tab", "drafts")

        row = page.locator(".adminrow").filter(has_text="Practice Wetland Grant")
        expect(row).to_be_visible()
        row.get_by_role("button", name="Publish", exact=True).click()

        visit("explore.html")
        page.get_by_label("Search", exact=True).fill("Practice Wetland")
        page.get_by_role("link", name="Practice Wetland Grant").click()
        expect(page.locator("h1")).to_have_text("Practice Wetland Grant")

        visit("cms.html?tab=listings")
        row = page.locator(".adminrow").filter(has_text="Practice Wetland Grant")
        row.get_by_role("link", name="Edit").click()
        page.get_by_label("Opportunity title").fill("Revised Wetland Grant")
        page.get_by_role("button", name="Save published changes").click()
        wait_route("/cms", "tab", "listings")

        row = page.locator(".adminrow").filter(has_text="Revised Wetland Grant")
        row.get_by_role("button", name="Unpublish", exact=True).click()
        visit("cms.html?tab=drafts")
        row = page.locator(".adminrow").filter(has_text="Revised Wetland Grant")
        row.get_by_role("button", name="Delete Revised Wetland Grant").click()
        page.get_by_role("button", name="Delete listing", exact=True).click()
        expect(row).to_have_count(0)

        visit("cms.html?tab=media")
        form = page.locator("[data-media=campus]")
        form.locator("input").fill("Students comparing notes on campus steps")
        form.get_by_role("button", name="Save description").click()
        expect(form.locator("img")).to_have_attribute(
            "alt", "Students comparing notes on campus steps"
        )

        visit("cms.html?tab=settings")
        page.get_by_label("Edition label").fill("Classroom edition")
        page.get_by_label("Hero eyebrow").fill("Classroom edition")
        page.get_by_role("button", name="Save homepage settings").click()
        visit("index.html")
        expect(page.locator('[data-home-copy="hero_eyebrow"]')).to_have_text(
            "Classroom edition"
        )

        visit("cms.html?tab=users")
        form = page.locator(".adminrow").filter(has_text="Demo Classmate")
        form.locator("[name=active]").select_option("no")
        form.get_by_role("button", name="Update persona").click()
        visit("login.html")
        assert "Demo Classmate" not in page.locator("select").inner_text()

        visit("opportunity.html?id=missing")
        expect(page.get_by_role("heading", name="Listing unavailable")).to_be_visible()
        page.evaluate(
            "localStorage.setItem('applikado.v2.row:broken', '{')"
        )
        page.reload()
        expect(page.locator("#warning")).to_contain_text("damaged")
        page.evaluate("localStorage.removeItem('applikado.v2.row:broken')")
        page.reload()

        axe = os.environ.get("AXE_SCRIPT")
        if axe:
            visit("login.html")
            page.get_by_label("Demo persona").select_option("editor")
            page.get_by_role("button", name="Enter demo").click()
            wait_route("/cms")
            axe_pages = [
                "index.html",
                "explore.html",
                f"{detail_route}",
                "cms.html?tab=overview",
                "contact.html",
                "faq.html",
                "login.html",
            ]
            for path in axe_pages:
                visit(path)
                page.add_script_tag(path=axe)
                findings = page.evaluate(
                    """async () => (await axe.run(document, {
                        runOnly: {
                            type: "tag",
                            values: ["wcag2a", "wcag2aa", "wcag21aa"]
                        }
                    })).violations.map((violation) => [
                        violation.id,
                        violation.nodes.map((node) => node.target)
                    ])"""
                )
                assert not findings, (path, findings)

        for width in [390, 768, 1440]:
            page.set_viewport_size({"width": width, "height": 960})
            for tab in [
                "overview",
                "listings",
                "drafts",
                "edit",
                "taxonomy",
                "media",
                "review",
                "users",
                "settings",
            ]:
                visit(f"cms.html?tab={tab}")
                assert page.evaluate(
                    "document.documentElement.scrollWidth <= innerWidth"
                ), (width, tab, "CMS overflow")

        assert not errors, errors
        application_coverage = (
            "open-listing practice application"
            if APPLICATION_LISTING
            else "practice application skipped (no open listing)"
        )
        print(
            "PASS: current published catalog, source-review dates, public routes at "
            "390/768/1440, search/filter/sort, saved persistence, "
            f"{application_coverage}, registration, contact, CMS workflows, damaged "
            "storage and browser runtime checks."
        )
        print("axe checks:", "7 pages passed" if axe else "skipped")

        context.close()
finally:
    if server.poll() is None:
        server.terminate()
    server.wait()
