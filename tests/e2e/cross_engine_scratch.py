# Cross-engine check (firefox/webkit): boot splash on reload + scratch coin visible at rest + scratch reveal
import asyncio, sys, os
from playwright.async_api import async_playwright

U = os.environ.get("NEMX_URL", "http://localhost:3000")
ORDER = sys.argv[1] if len(sys.argv) > 1 else "7"


async def run(engine):
    async with async_playwright() as p:
        b = await getattr(p, engine).launch()
        ctx = await b.new_context(viewport={"width": 1440, "height": 900})
        page = await ctx.new_page()
        errs = []
        page.on("console", lambda m: errs.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
        page.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))
        try:
            await page.goto(U + "/store", wait_until="commit")
            await page.wait_for_selector("#boot", state="attached", timeout=8000)
            ssr_vis = 0; removed = False
            for _ in range(30):
                s = await page.evaluate("() => { const s=document.querySelector('main.ssr'); return [s? getComputedStyle(s).display : 'x', !!document.getElementById('boot')]; }")
                if s[0] not in ("none", "x"): ssr_vis += 1
                if not s[1]: removed = True; break
                await page.wait_for_timeout(100)
            print(engine, "boot: ssr visible samples", ssr_vis, "boot removed", removed)
            await page.goto(U + "/login")
            await page.wait_for_selector('[data-testid="login-page"]', timeout=15000)
            await page.fill('input[type="email"]', "t25133@example.com")
            await page.fill('input[type="password"]', "Password123!")
            await page.click('[data-testid="login-submit"]')
            await page.wait_for_timeout(2500)
            await page.goto(U + f"/orders/{ORDER}")
            await page.wait_for_selector('[data-testid="scratch-0-zone"]', timeout=15000)
            await page.wait_for_timeout(1500)
            coin = page.locator('[data-testid="scratch-0-coin"]')
            info = await coin.evaluate("e => { const i=e.querySelector('img'); const r=i.getBoundingClientRect(); const z=document.querySelector('[data-testid=scratch-0-canvas]').getBoundingClientRect(); return {cls:e.className, op:getComputedStyle(e).opacity, img:[i.complete,i.naturalWidth, Math.round(r.width), Math.round(r.height), Math.round(r.left-z.left), Math.round(r.top-z.top)]}; }")
            print(engine, "coin at rest:", info)
            await page.locator('[data-testid="scratch-0"]').screenshot(path=f"/app/.screenshots/coin_{engine}.png")
            z = await page.locator('[data-testid="scratch-0-zone"]').bounding_box()
            y0 = z["y"] + z["height"] / 2
            await page.mouse.move(z["x"] + 20, y0); await page.mouse.down()
            sts = []
            for sw in range(6):
                for i in range(30):
                    t = i / 29 if sw % 2 == 0 else 1 - i / 29
                    await page.mouse.move(z["x"] + 20 + (z["width"] - 140) * t, y0 + ((sw % 3) - 1) * 8, steps=2)
                sts.append(await page.inner_text('[data-testid="scratch-0-status"]'))
            await page.mouse.up(); await page.wait_for_timeout(1200)
            print(engine, "statuses", sts)
            print(engine, "code", await page.locator('[data-testid="scratch-0-code"]').get_attribute("data-code"))
        except Exception as e:
            print(engine, "ERR", e)
        print(engine, "console", errs[:10])
        await b.close()


async def main():
    for e in sys.argv[2:] or ("firefox", "webkit"):
        await run(e)

asyncio.run(main())
