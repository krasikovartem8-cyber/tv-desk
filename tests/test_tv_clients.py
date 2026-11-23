"""Run with python -m unittest discover -s tests (Playwright + Chromium)."""
import json
import os
from pathlib import Path
import subprocess
import sys
import unittest

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class TvClients(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        driver = sync_playwright().start()
        cls.addClassCleanup(driver.stop)
        cls.browser = driver.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        cls.addClassCleanup(cls.browser.close)

    def page(self):
        page = self.browser.new_page()
        self.addCleanup(page.close)
        return page

    def test_lg_partial_catalog(self):
        tv = self.page()
        tv.clock.install()
        tv.route("**/webOSTV.js", lambda route: route.fulfill(body="""
            window.webOS = {service: {request(uri, args) {
                if (args.parameters.appId === 'amazon') return;
                args.onSuccess({exist: args.parameters.appId === 'netflix'});
            }}};
        """))
        tv.goto((ROOT / "LG/app/index.html").as_uri())
        tv.clock.fast_forward(7000)
        expect(tv.get_by_role("button", name="Netflix")).to_be_visible(timeout=1500)

    def test_samsung_late_catalog(self):
        tv = self.page()
        tv.clock.install()
        tv.add_init_script("""window.tizen = {application: {
            getAppsInfo(ok) { window.finishCatalog = () => ok([{id:'movie', name:'Кино'}]); },
            getCurrentApplication() {return {appInfo:{id:'tvdesk'}};}
        }};""")
        tv.goto((ROOT / "Samsung/app/index.html").as_uri())
        tv.clock.fast_forward(7000)
        tv.evaluate("finishCatalog()")
        expect(tv.get_by_role("button", name="Кино")).to_be_visible(timeout=1500)

    def test_import_pin_order(self):
        server = subprocess.Popen(
            [sys.executable, "-B", str(ROOT / "Laptop/desk_server.py"),
             "--port", "0", "--no-browser"], stdout=subprocess.PIPE,
            encoding="utf-8",
        )
        self.addCleanup(server.stdout.close)
        self.addCleanup(server.wait, 5)
        self.addCleanup(server.terminate)
        url = server.stdout.readline().strip().split()[-1]
        panel, tv = self.page(), self.page()
        panel.goto(url)
        panel.locator('[data-brand="lg"]').click()
        panel.locator("#start").click()
        tv.goto(url + "/lg/")
        tv.locator("#setup").click()
        tv.locator("#pin").fill(panel.locator("#pin").inner_text().replace(" ", ""))
        tv.locator("#pair").click()
        expect(panel.locator("#editor")).to_be_visible()
        profile = {"title": "Порядок", "pins": ["web.rutube", "web.youtube"], "hidden": []}
        def apply():
            panel.locator("#import").set_input_files({
                "name": "profile.json", "mimeType": "application/json",
                "buffer": json.dumps({"format": "tvdesk-smart-1", "brand": "lg",
                                      "mode": "browser", "profile": profile}).encode(),
            })
            panel.locator("#apply").click(timeout=3000)
            expect(tv.locator("#tiles button").first).to_have_text(
                "RUTUBE" if profile["pins"][0] == "web.rutube" else "YouTube")
            expect(panel.locator("#notice")).to_contain_text("подтвердил сохранение")
            expect(panel.locator("#apply")).to_be_disabled()
        apply()
        profile["pins"].reverse()
        apply()
