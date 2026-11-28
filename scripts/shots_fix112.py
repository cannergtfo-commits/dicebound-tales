"""Phone-size screenshots verifying the 1.1.3 combat-end, min-damage, and HP-bar fixes."""
import time
from playwright.sync_api import sync_playwright

OUT = '/workspace/dnd-quest-shots'
URL = 'file:///workspace/dnd-quest/dist/index.html'

def go_play(page):
    page.goto(URL)
    page.evaluate("localStorage.clear(); localStorage.setItem('dicebound.settings', JSON.stringify({fxSpeed:'fast', shake:false}))")
    page.reload(); page.wait_for_selector('[data-testid=title]')
    page.get_by_role('button', name='New Hero').click()
    page.wait_for_selector('[data-testid=create]')
    page.locator('.field input').first.fill('Fix')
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

def hide_asides(page):
    page.evaluate("document.querySelectorAll('.dm-whisper-wrap,.toasts').forEach(e => e.style.display='none')")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    go_play(page)

    # --- min damage: a 0-amount hit must float -1, not -0 ---
    page.evaluate("window.__dbt.fight(['slime'])")
    page.wait_for_selector('[data-testid=combat]', timeout=10000)
    page.wait_for_function("() => !document.querySelector('.app.fx-busy')", timeout=20000)
    # fire the 0-roll hit and screenshot while the float is up (busy)
    page.evaluate("window.__dbt.strike('e0', 0)")
    page.wait_for_function("() => [...document.querySelectorAll('.float')].some(e => e.innerText.includes('-1'))", timeout=8000)
    hide_asides(page)
    page.screenshot(path=f'{OUT}/fix112_min_damage.png')
    print('shot fix112_min_damage', flush=True)
    page.wait_for_function("() => !document.querySelector('.app.fx-busy')", timeout=15000)

    # --- victory pending: over is set in state, dialog must wait for the queue ---
    # pad the queue with several hits so we have time to catch the mid-FX frame
    page.evaluate("() => { const s = window.__dbt.state(); const u = s.combat.units.find(x => x.id==='e0'); u.hp = 8; u.down = false; s.combat.over = undefined; }")
    page.evaluate("""() => {
      const s = window.__dbt.state();
      // several 1-damage hits then a finishing blow, all in one act via repeated strike? 
      // strike() is one act each. Use a burst: start from 4 hp and finish in one strike of 99
      // after adding a few queued events by striking 1, then immediately 99.
    }""")
    page.evaluate("window.__dbt.strike('e0', 1)")
    time.sleep(0.15)
    page.evaluate("window.__dbt.strike('e0', 99)")
    # wait until state says win but the dialog is not up yet
    try:
        page.wait_for_function("""() => {
          const over = window.__dbt.state()?.combat?.over;
          const busy = !!document.querySelector('.app.fx-busy');
          const dlg = document.querySelector('[data-testid=combat-over]');
          return over === 'win' && busy && !dlg;
        }""", timeout=4000)
        hide_asides(page)
        page.screenshot(path=f'{OUT}/fix112_victory_pending.png')
        print('shot fix112_victory_pending', flush=True)
    except Exception as e:
        print('pending victory not caught', e, flush=True)
        hide_asides(page)
        page.screenshot(path=f'{OUT}/fix112_victory_pending.png')
    page.wait_for_function("() => !document.querySelector('.app.fx-busy') && document.querySelector('[data-testid=combat-over]')", timeout=20000)
    hide_asides(page)
    time.sleep(0.2)
    page.screenshot(path=f'{OUT}/fix112_victory.png')
    print('shot fix112_victory', flush=True)

    # leave combat
    if page.locator('[data-testid=combat-over] button').count():
        page.locator('[data-testid=combat-over] button').first.click()
    page.wait_for_function("() => !document.querySelector('[data-testid=combat]')", timeout=15000)
    page.wait_for_function("() => !document.querySelector('.app.fx-busy')", timeout=15000)

    # --- defeat: dialog only after the queue drains, HP bar shows 0 ---
    page.evaluate("window.__dbt.fight(['twigblight','twigblight','twigblight'])")
    page.wait_for_selector('[data-testid=combat]', timeout=10000)
    page.wait_for_function("() => !document.querySelector('.app.fx-busy')", timeout=20000)
    # leave the hero at 2 HP, then drop them
    page.evaluate("""() => {
      const s = window.__dbt.state();
      const h = s.combat.units.find(u => u.id==='hero');
      h.hp = 2; s.hero.hp = 2; h.maxHp = s.hero.maxHp;
    }""")
    page.evaluate("window.__dbt.refresh()")
    time.sleep(0.2)
    page.evaluate("window.__dbt.strike('hero', 5)")
    try:
        page.wait_for_function("""() => {
          const over = window.__dbt.state()?.combat?.over;
          const busy = !!document.querySelector('.app.fx-busy');
          const dlg = document.querySelector('[data-testid=combat-over]');
          return over === 'lose' && busy && !dlg;
        }""", timeout=4000)
        hide_asides(page)
        page.screenshot(path=f'{OUT}/fix112_defeat_pending.png')
        print('shot fix112_defeat_pending', flush=True)
    except Exception as e:
        print('pending defeat not caught', e, flush=True)
        hide_asides(page)
        page.screenshot(path=f'{OUT}/fix112_defeat_pending.png')
    page.wait_for_function("() => !document.querySelector('.app.fx-busy') && document.querySelector('[data-testid=combat-over]')", timeout=20000)
    hide_asides(page)
    time.sleep(0.25)
    page.screenshot(path=f'{OUT}/fix112_defeated.png')
    print('shot fix112_defeated', flush=True)

    print('errors', errors)
    b.close()
