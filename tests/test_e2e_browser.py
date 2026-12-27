"""
Automated Browser End-to-End Test Suite using Playwright (Microsoft Edge channel).
Tests main user journeys against http://127.0.0.1:5173 and http://127.0.0.1:8000,
captures console errors, failed network requests, and screenshots.
"""
import json
import os
import time
from playwright.sync_api import sync_playwright

SCREENSHOT_DIR = os.path.join("project-report", "quality-assurance", "screenshots")
os.makedirs(SCREENSHOT_DIR, exist_ok=True)
FRONTEND_URL = "http://127.0.0.1:5173"


def run_browser_e2e():
    report = {
        "console_errors": [],
        "page_errors": [],
        "failed_requests": [],
        "http_error_responses": [],
        "steps": [],
        "responsive": {},
    }

    with sync_playwright() as p:
        browser = p.chromium.launch(channel="msedge", headless=True)
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        page = context.new_page()

        page.on("console", lambda msg: report["console_errors"].append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda err: report["page_errors"].append(str(err)))
        page.on("requestfailed", lambda req: report["failed_requests"].append({"url": req.url, "failure": req.failure}))
        page.on("response", lambda res: report["http_error_responses"].append({"url": res.url, "status": res.status}) if res.status >= 400 else None)

        def record(name, passed, detail=""):
            report["steps"].append({"step": name, "passed": passed, "detail": detail})

        # 1. Open application (Landing page)
        t0 = time.perf_counter()
        page.goto(FRONTEND_URL, wait_until="networkidle", timeout=30000)
        load_ms = round((time.perf_counter() - t0) * 1000, 1)
        has_title = "TRAVELMATE AI" in page.content()
        record("1. Open Landing Page", has_title, f"Load time: {load_ms}ms")
        page.screenshot(path=os.path.join(SCREENSHOT_DIR, "01_landing_page.png"))

        # Check responsive viewport (Mobile 375x812 & Desktop 1280x800 & 1600x900)
        page.set_viewport_size({"width": 375, "height": 812})
        mobile_overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
        report["responsive"]["mobile_375_overflow"] = mobile_overflow
        record("1a. Mobile 375px Zero Horizontal Overflow", not mobile_overflow, f"mobile_375_overflow={mobile_overflow}")
        page.screenshot(path=os.path.join(SCREENSHOT_DIR, "02_mobile_375.png"))

        page.set_viewport_size({"width": 1280, "height": 800})
        desktop_nav_1280 = page.locator("header nav").first.is_visible()
        report["responsive"]["desktop_1280_nav_visible"] = desktop_nav_1280
        page.set_viewport_size({"width": 1600, "height": 900})

        # Check navbar clipping/overflow at 1600px
        nav_overflow_1600 = page.evaluate("document.querySelector('header').scrollWidth > window.innerWidth")
        report["responsive"]["header_overflow_1600"] = nav_overflow_1600
        record("1b. Responsive Header 1600px Zero Overflow", not nav_overflow_1600, f"header_overflow_1600={nav_overflow_1600}")

        # 1c. Test Authentication Modal (Register an E2E Traveler Account)
        unique_email = f"e2e_{int(time.time())}@example.com"
        page.get_by_role("button", name="Sign In").first.click()
        page.wait_for_timeout(300)
        page.get_by_role("button", name="New traveler? Create a free account").click()
        page.locator("input[placeholder='Aarav Sharma']").fill("E2E Traveler")
        page.locator("input[type='email']").fill(unique_email)
        page.locator("input[type='password']").fill("TestPass123!")
        page.get_by_role("button", name="Create Account").click()
        page.wait_for_timeout(1000)
        auth_ok = "E2E" in page.locator("header").inner_text()
        record("1c. Register & Sign In via AuthModal", auth_ok, unique_email)

        def open_nav_tab(label: str):
            primary_btn = page.locator("header nav button").filter(has_text=label).first
            if primary_btn.count() > 0 and primary_btn.is_visible():
                primary_btn.click()
                return
            more_btn = page.locator("header nav button:has-text('More')").first
            if more_btn.is_visible():
                more_btn.click()
                page.wait_for_timeout(200)
                page.get_by_role("button", name=label).first.click()
                return
            page.get_by_role("button", name=label).first.click()

        # 2. Navigate to Trip Planner (Wizard Step 1)
        page.get_by_role("button", name="Plan a Trip").first.click()
        page.wait_for_timeout(500)
        planner_loaded = "Interactive AI Trip Planner" in page.content()
        broken_planner_imgs = page.evaluate("""() => Array.from(document.querySelectorAll('img')).filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src)""")
        record("2. Navigate to Trip Planner", planner_loaded, f"Broken images on Planner: {broken_planner_imgs}")
        page.screenshot(path=os.path.join(SCREENSHOT_DIR, "03_planner_dashboard.png"))

        # 3. Walk 4-step Wizard & Enter Natural Prompt -> Generate Travel Plan
        page.get_by_role("button", name="Next Step").click()
        page.get_by_role("button", name="Next Step").click()
        page.get_by_role("button", name="Next Step").click()
        prompt_box = page.locator("textarea").first
        prompt_box.fill("Plan a 3-day cultural heritage trip to Jaipur from Delhi for 2 people under ₹25,000.")
        page.get_by_role("button", name="Generate My AI Travel Plan").click()

        # Wait up to 180s for itinerary view to load (accounts for Groq 429 retry if primary model throttles)
        try:
            page.wait_for_selector("text=Day 1", timeout=180000)
            itinerary_ok = "Jaipur" in page.content()
            record("3-4 & 7. Generate Travel Plan & Open Itinerary", itinerary_ok, "Jaipur itinerary rendered")
        except Exception as e:
            record("3-4 & 7. Generate Travel Plan & Open Itinerary", False, str(e))
            # Reload to clear stuck loading overlay if timed out so subsequent UI pages can still be tested
            page.reload(wait_until="networkidle")
            page.wait_for_timeout(500)
        page.screenshot(path=os.path.join(SCREENSHOT_DIR, "04_itinerary_jaipur.png"))

        # 5. View Recommended Destinations
        open_nav_tab("Destinations")
        page.wait_for_timeout(600)
        dest_ok = "Destination Recommendation Agent" in page.content()
        record("5. View Destinations Page", dest_ok)

        # 6. Open Budget Dashboard & What-If
        open_nav_tab("Budget & What-If")
        page.wait_for_timeout(500)
        budget_ok = "Financial Breakdown" in page.content()
        record("6. Open Budget Dashboard", budget_ok)

        # 8. Open Itinerary & Modify an activity
        open_nav_tab("Itinerary")
        page.wait_for_timeout(500)
        add_btn = page.get_by_role("button", name="Add Activity").first
        if add_btn.is_visible():
            add_btn.click()
            page.wait_for_timeout(300)
            record("8. Open Add Activity Modal on Itinerary", True)
            close_btn = page.locator("button:has-text('Cancel')").first
            if close_btn.is_visible():
                close_btn.click()
        else:
            record("8. Open Add Activity Modal on Itinerary", False, "Add Activity button not visible")

        # 9-10. Save Trip & Reopen in Saved Trips (and clean up after!)
        save_btn = page.get_by_role("button", name="Save").first
        if save_btn.is_visible():
            save_btn.click()
            page.wait_for_timeout(1200)
        open_nav_tab("Saved")
        page.wait_for_timeout(800)
        saved_ok = "Saved Travel Library" in page.content()
        record("9-10. Save & View Saved Trips", saved_ok)
        page.screenshot(path=os.path.join(SCREENSHOT_DIR, "05_saved_trips.png"))

        # Clean up newly saved Jaipur test trip via Delete button if present
        jaipur_card_del = page.locator("button[title='Delete Trip']").first
        if jaipur_card_del.is_visible():
            jaipur_card_del.click()
            page.wait_for_timeout(500)

        # 11-12. Open Smart Travel Companion & Ask contextual question + verify zero raw **markdown**
        open_nav_tab("Travel Companion")
        page.wait_for_timeout(600)
        comp_input = page.locator("input[type='text'], textarea").last
        if comp_input.is_visible():
            comp_input.fill("What can I visit nearby?")
            comp_input.press("Enter")
            page.wait_for_timeout(4500)
            main_text = page.inner_text("main")
            no_raw_bold = "**" not in main_text
            record("11-12. Smart Travel Companion Contextual Query & Formatted Markdown", ("Companion" in page.content()) and no_raw_bold, f"no_raw_bold={no_raw_bold}")
        else:
            record("11-12. Smart Travel Companion Contextual Query & Formatted Markdown", False, "Input box not visible")
        page.screenshot(path=os.path.join(SCREENSHOT_DIR, "06_companion.png"))

        # 13-14. Open Digital Twin Explorer & Verify WebGL canvas
        open_nav_tab("3D Digital Twin")
        page.wait_for_timeout(1200)
        canvas_count = page.locator("canvas").count()
        record("13-14. Open 3D Digital Twin & WebGL Canvas", canvas_count > 0, f"Canvas count: {canvas_count}")
        page.screenshot(path=os.path.join(SCREENSHOT_DIR, "07_digital_twin.png"))

        # 15. Open Build Journey Studio, Command Center, Smart Tourism, Expenses, Safety
        for label in ["Build Journey", "Command Center", "Smart Tourism", "Expenses", "Safety"]:
            open_nav_tab(label)
            page.wait_for_timeout(500)
            record(f"15. Navigate to {label}", len(page.inner_text("main")) > 50)

        # 16. Test Image Loading on Destinations Page
        open_nav_tab("Destinations")
        page.wait_for_timeout(800)
        broken_imgs = page.evaluate("""() => {
            return Array.from(document.querySelectorAll('img'))
              .filter(img => !img.complete || img.naturalWidth === 0)
              .map(img => img.src);
        }""")
        record("16. Destination Image Loading Check", len(broken_imgs) == 0, f"Broken images: {broken_imgs}")

        # 17. Test API Failure Handling on Planner (intercept /api/plan -> 500)
        open_nav_tab("Plan a Trip")
        page.wait_for_timeout(400)
        page.route("**/api/plan", lambda route: route.fulfill(status=500, content_type="application/json", body='{"detail":"Simulated Groq API timeout"}'))
        quick_input = page.locator("input[placeholder*='Ask anything']").first
        if quick_input.is_visible():
            quick_input.fill("Plan a 2-day trip to Kochi")
            page.get_by_role("button", name="Generate AI Plan").first.click()
        else:
            page.get_by_role("button", name="Next Step").click()
            page.get_by_role("button", name="Next Step").click()
            page.get_by_role("button", name="Next Step").click()
            page.locator("textarea").first.fill("Plan a 2-day trip to Kochi")
            page.get_by_role("button", name="Generate My AI Travel Plan").click()
        page.wait_for_timeout(1000)
        err_toast_shown = "Simulated Groq API timeout" in page.content() or "Error:" in page.content()
        record("17. Graceful Error Handling on /api/plan 500", err_toast_shown)
        page.screenshot(path=os.path.join(SCREENSHOT_DIR, "08_api_error_toast.png"))
        page.unroute("**/api/plan")

        # 18. Test Page Refresh Behavior (F5) -> active plan & tab must persist via sessionStorage
        open_nav_tab("Itinerary")
        page.wait_for_timeout(400)
        page.reload(wait_until="networkidle")
        page.wait_for_timeout(700)
        persisted_ok = "Day 1" in page.content() and "Jaipur" in page.content()
        record("18. Page Refresh State Persistence Check", persisted_ok, f"persisted_itinerary_after_F5={persisted_ok}")

        browser.close()

    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    run_browser_e2e()
