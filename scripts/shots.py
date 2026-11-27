"""Headless screenshots of the built app over file:// (same as the Android WebView)."""
import sys, time, json
from playwright.sync_api import sync_playwright

OUT = '/workspace/dnd-quest-shots'
URL = 'file:///workspace/dnd-quest/dist/index.html'
errors = []

def shot(page, name):
    page.screenshot(path=f'{OUT}/{name}.png')
    print('shot', name)

def wait_idle(page, t=8000):
    page.wait_for_function("() => !document.querySelector('.app.fx-busy')", timeout=t)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    ctx = b.new_context(viewport={'width': 412, 'height': 892}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.on('console', lambda m: m.type == 'error' and errors.append(m.text))
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL); page.evaluate('localStorage.clear()'); page.reload()
    page.wait_for_selector('[data-testid=title]'); time.sleep(1.2)
    shot(page, '01_title')
    page.get_by_role('button', name='New Hero').click()
    page.wait_for_selector('[data-testid=create]'); time.sleep(0.6)
    page.fill('input', 'Arwen Ashby')
    shot(page, '02_create_hero')
    page.get_by_role('button', name='Next ›').click(); time.sleep(0.3)
    page.locator('.pick', has_text='Elf (High)').click()
    shot(page, '03_create_race')
    page.get_by_role('button', name='Next ›').click(); time.sleep(0.3)
    page.locator('.pick', has_text='Rogue').click(); time.sleep(0.2)
    shot(page, '04_create_class')
    page.get_by_role('button', name='Next ›').click(); time.sleep(0.3)
    page.get_by_role('button', name='Next ›').click(); time.sleep(0.3)
    page.click('[data-testid=roll-stats]'); time.sleep(0.35)
    shot(page, '05_roll_stats_spinning')
    time.sleep(1.2)
    shot(page, '06_rolled_stats')
    page.get_by_role('button', name='Next ›').click(); time.sleep(0.4)
    shot(page, '07_create_review')
    page.get_by_role('button', name='Begin the tale ›').click()
    page.wait_for_selector('[data-testid=hub]'); time.sleep(0.8)
    page.click('[data-testid=go-tales]')
    page.wait_for_selector('[data-testid=select]'); time.sleep(0.6)
    shot(page, '08_tale_select')
    page.locator('.adv-card').first.get_by_role('button').click()
    page.wait_for_selector('[data-testid=play]'); time.sleep(0.4); wait_idle(page); time.sleep(2.5)
    shot(page, '09_story')
    page.get_by_role('button', name='Sheet').click(); time.sleep(0.6)
    shot(page, '10_character_sheet')
    page.locator('.modal-body').evaluate('e => e.scrollTop = 600'); time.sleep(0.3)
    shot(page, '11_character_sheet_skills')
    page.get_by_label('Close').click(); time.sleep(0.3)
    # a skill check: pick first choice that has a check
    chk = page.locator('.choice.has-check:not(.locked)').first
    if chk.count() == 0:
        page.locator('.choice').first.click(); wait_idle(page); time.sleep(0.6)
        chk = page.locator('.choice.has-check:not(.locked)').first
    chk.click(); time.sleep(0.35)
    shot(page, '12_dice_roll_spinning')
    page.wait_for_selector('.dice-verdict.show', timeout=4000); time.sleep(0.35)
    shot(page, '13_dice_roll_result')
    wait_idle(page, 15000); time.sleep(1.5)
    shot(page, '14_after_check')
    # recruit two companions, then jump to a fight
    page.evaluate("window.__dbt.join('posy')"); wait_idle(page, 15000)
    page.evaluate("window.__dbt.join('sela')"); wait_idle(page, 15000); time.sleep(0.5)
    shot(page, '14b_companion_joined')
    page.get_by_role('button', name='Party').click(); time.sleep(0.5)
    shot(page, '14c_party_panel')
    page.get_by_label('Close').click(); time.sleep(0.2)
    page.evaluate("window.__dbt.jump('a1_slime_fight')")
    page.wait_for_selector('[data-testid=combat]'); wait_idle(page, 15000); time.sleep(0.6)
    shot(page, '15_combat')
    got = False
    for attempt in range(8):
        if page.locator('[data-testid=combat-over]').count(): break
        page.wait_for_selector('[data-testid=attack-btn]:not([disabled])', timeout=20000)
        page.click('[data-testid=attack-btn]')
        t0 = time.time()
        while time.time() - t0 < 6:
            if page.locator('.float.dmg').count():
                time.sleep(0.12); shot(page, '16_combat_damage_numbers'); got = True; break
            time.sleep(0.05)
        wait_idle(page, 20000)
        if got: break
    time.sleep(0.5)
    shot(page, '17_combat_after')
    # spells / items tab
    if not page.locator('[data-testid=combat-over]').count():
        page.get_by_role('button', name='🧪 Items').click(); time.sleep(0.3)
        shot(page, '18_combat_items')
    page.evaluate("window.__dbt.jump('a1_trail')"); wait_idle(page, 15000); time.sleep(0.5)
    page.evaluate("window.__dbt.xp(320)"); wait_idle(page, 15000); time.sleep(0.6)
    shot(page, '19_level_up')
    page.get_by_role('button', name='🎲 Roll d8').click(); time.sleep(0.3)
    shot(page, '19b_level_up_rolling'); time.sleep(1.2)
    shot(page, '19c_level_up_result')
    page.get_by_role('button', name='Onward ›').click(); time.sleep(0.3)
    page.evaluate("window.__dbt.jump('a1_end_dawn')"); wait_idle(page, 15000); time.sleep(2.5)
    shot(page, '20_ending')
    page.locator('.ending-card').scroll_into_view_if_needed(); time.sleep(0.3)
    shot(page, '20b_ending_summary')
    page.get_by_role('button', name='Bag').click(); time.sleep(0.5)
    shot(page, '21_inventory')
    page.get_by_label('Close').click(); time.sleep(0.2)
    page.get_by_role('button', name='Menu').click(); time.sleep(0.4)
    shot(page, '22_menu')
    page.get_by_role('button', name='📜 About & Credits').click(); time.sleep(0.4)
    shot(page, '23_about_credits')
    b.close()
print('console errors:', json.dumps(errors, indent=1))
sys.exit(1 if errors else 0)
