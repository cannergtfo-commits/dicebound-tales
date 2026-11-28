"""Phone-size screenshots of a fight against each newly portraited monster."""
import time
from playwright.sync_api import sync_playwright

OUT = '/workspace/dnd-quest-shots'
URL = 'file:///workspace/dnd-quest/dist/index.html'
# monster id -> filename stem (and display)
FIGHTS = [
    ('spider', 'art_spider'),
    ('fanatic', 'art_vesk'),
    ('cultist', 'art_cultist'),
    ('twigblight', 'art_twigblight'),
    ('vineblight', 'art_vineblight'),
    ('wingedkobold', 'art_wingedkobold'),
    ('goblinboss', 'art_goblinboss'),
    ('warchief', 'art_warchief'),
    ('orcally', 'art_orcally'),
    ('minotaurally', 'art_hrolva'),
    ('goblinsneak', 'art_goblinsneak'),
    ('grizzik', 'art_grizzik'),
    ('worg', 'art_worg'),
    ('direwolf', 'art_direwolf'),
    ('thug', 'art_thug'),
    ('banditcaptain', 'art_banditcaptain'),
    ('hillgiant', 'art_hillgiant'),
    ('skeleton', 'art_skeleton'),
    ('zombie', 'art_zombie'),
    ('ghoul', 'art_ghoul'),
    ('barrowknight', 'art_barrowknight'),
    ('wight', 'art_wight'),
    ('silverguard', 'art_silverguard'),
    ('morvaineally', 'art_morvaine_penitent'),
]

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL)
    page.evaluate("localStorage.clear(); localStorage.setItem('dicebound.settings', JSON.stringify({fxSpeed:'fast', shake:false}))")
    page.reload(); page.wait_for_selector('[data-testid=title]')
    page.get_by_role('button', name='New Hero').click()
    page.wait_for_selector('[data-testid=create]')
    page.locator('.field input').first.fill('Art Check')
    for _ in range(8):
        if page.locator('[data-testid=roll-stats]').count():
            page.click('[data-testid=roll-stats]'); time.sleep(1.6)
        if page.get_by_role('button', name='Begin the tale ›').count():
            page.get_by_role('button', name='Begin the tale ›').click(); break
        page.get_by_role('button', name='Next ›').click(); time.sleep(0.2)
    page.wait_for_selector('[data-testid=hub]')
    page.click('[data-testid=go-tales]')
    page.wait_for_selector('[data-testid=select]')
    page.locator('.adv-card').first.get_by_role('button').last.click()
    page.wait_for_selector('[data-testid=play]')
    page.wait_for_function("() => !document.querySelector('.app.fx-busy')", timeout=20000)
    # dismiss any lingering aside so it doesn't cover the foe
    page.evaluate("document.querySelector('.dm-whisper') && document.querySelector('.dm-whisper').dispatchEvent(new Event('click'))")
    for mid, name in FIGHTS:
        page.evaluate("(id) => { const s = window.__dbt.state(); s.log = []; window.__dbt.fight([id]); }", mid)
        page.wait_for_selector('[data-testid=combat]', timeout=10000)
        page.wait_for_function("() => !document.querySelector('.app.fx-busy')", timeout=20000)
        # wait for the foe image to actually load
        page.wait_for_function("""() => {
          const imgs = [...document.querySelectorAll('.unit img')];
          return imgs.length && imgs.every(i => i.complete && i.naturalWidth > 0);
        }""", timeout=8000)
        # hide fleeting asides/toasts so the portrait is fully visible
        page.evaluate("document.querySelectorAll('.dm-whisper-wrap,.toasts').forEach(e => e.style.display='none')")
        time.sleep(0.2)
        page.screenshot(path=f'{OUT}/{name}.png')
        print('shot', name, flush=True)
        # leave combat by jumping back to a safe story node
        page.evaluate("window.__dbt.jump('a1_crossroads')")
        page.wait_for_function("() => !document.querySelector('[data-testid=combat]')", timeout=8000)
        page.wait_for_function("() => !document.querySelector('.app.fx-busy')", timeout=15000)
    print('errors', errors)
    b.close()
