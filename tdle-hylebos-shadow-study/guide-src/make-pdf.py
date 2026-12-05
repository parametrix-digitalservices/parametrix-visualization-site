"""Rebuilds ../Hylebos-Creek-Shadow-Study-Viewer-Guide.pdf from guide.html (letter, one page).
Needs Python with Playwright and Chromium:  pip install playwright && playwright install chromium
Run from this folder:  python make-pdf.py"""
import asyncio, pathlib
from playwright.async_api import async_playwright

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent / 'Hylebos-Creek-Shadow-Study-Viewer-Guide.pdf'

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page()
        await page.goto((HERE / 'guide.html').as_uri())
        await page.evaluate('document.fonts.ready')
        await page.pdf(path=str(OUT), format='Letter', print_background=True, prefer_css_page_size=True)
        await browser.close()
    print('Wrote', OUT)

asyncio.run(main())
