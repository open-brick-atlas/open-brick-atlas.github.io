"""Exercise the actual candidate, including all links shown by the details panel."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

models = json.loads(Path('_site/catalogue.json').read_text())['models']
with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory='_site')) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch()
    for width, lang in [(390, 'de'), (1360, 'en')]:
        page = browser.new_page(viewport={'width': width, 'height': 850}, reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{server.server_port}/?lang={lang}')
        page.evaluate('document.fonts.ready')
        assert page.locator('article').count() == len(models)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert page.locator('article img').evaluate_all('(imgs) => imgs.every(i=>i.naturalWidth>0)')
        for group in page.locator('.tag:visible').all():
            group.click()
            if page.locator('#detail .choice').count():
                page.locator('#detail .choice').first.click()
            assert page.locator('#detail .primary').is_visible()
            page.keyboard.press('Escape')
        for category in ('land', 'arch', 'all'):
            page.locator(f'[data-filter="{category}"]').click()
            assert page.locator('article').count() == sum(category in ('all', m['type']) for m in models)
        for m in models:
            page.locator(f'article [data-id="{m["id"]}"]').click()
            assert page.locator('#model-title').inner_text() == m['name']
            for field, css in [('view','.primary'), ('guide','.secondary')]:
                path = m[field] if isinstance(m[field],str) else m[field][lang == 'en']
                assert page.locator('#detail '+css).get_attribute('href') == m['site'] + path
            if m['id'] in ('cytron', 'kemper', 'lovell'):
                project = page.locator('#detail .resources a', has_text='Projektseite' if lang == 'de' else 'Project page')
                href = project.get_attribute('href')
                assert href == m['site'] + m['project'][lang == 'en']
                assert href + '#modell' == page.locator('#detail .primary').get_attribute('href')
                assert href + '#plaene' == page.locator('#detail .secondary').get_attribute('href')
                if m['id'] != 'cytron':
                    assert f"/{m['id']}/" in href
                fallback = page.locator('noscript').all_text_contents()
                assert any(m['site'] + m['project'][0].replace('&', '&amp;') in html for html in fallback)
            assert page.locator('#detail .resources a[href$=".csv"]').count() == (len(m['lists']) or 1)
            page.keyboard.press('Escape')
        page.locator('[data-lang="de"]').click()
        assert page.locator('html').get_attribute('lang') == 'de'
        assert not errors, errors
        print(f'{width}px / {lang}: {len(models)} models, filters and globe selection OK')
        page.close()
    browser.close()
    server.shutdown()
