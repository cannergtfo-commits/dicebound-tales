"""Screenshots for Redo charges, death screen, permadeath and the Hall of the Fallen."""
import sys, time, json
from playwright.sync_api import sync_playwright

OUT = '/workspace/dnd-quest-shots'
URL = 'file:///workspace/dnd-quest/dist/index.html'
errors = []
def shot(page, name):
    page.screenshot(path=f'{OUT}/{name}.png'); print('shot', name)
def idle(page, t=20000):
    page.wait_for_function("() => !document.querySelector('.app.fx-busy')", timeout=t)
def nxt(page): page.get_by_role('button', name='Next ›').click(); time.sleep(0.3)
def st(page, js): page.evaluate("(() => { const s = window.__dbt.state(); " + js + "; window.__dbt.refresh(); })()"); time.sleep(0.3)
def create(page, name, race, cls):
    page.get_by_role('button', name='New Hero').click() if page.locator('[data-testid=create]').count() == 0 else None
    page.wait_for_selector('[data-testid=create]')
    page.fill('input', name); nxt(page)
    page.locator('.pick', has_text=race).click(); nxt(page)
    page.locator('.pick', has_text=cls).click(); nxt(page); nxt(page)
    page.click('[data-testid=roll-stats]'); time.sleep(1.6); nxt(page)
    page.get_by_role('button', name='Begin the tale ›').click()
    page.wait_for_selector('[data-testid=hub]'); time.sleep(1.2)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    ctx = b.new_context(viewport={'width': 412, 'height': 892}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.on('console', lambda m: m.type == 'error' and errors.append(m.text))
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL); page.evaluate('localStorage.clear()'); page.reload()
    page.wait_for_selector('[data-testid=title]'); time.sleep(0.6)
    create(page, 'Bram Oakheart', 'Dwarf', 'Fighter')
    shot(page, '60_hub_redo_charges')
    # shop
    page.click('[data-testid=go-shop]'); page.wait_for_selector('[data-testid=shop]'); time.sleep(1.0)
    shot(page, '61_shop_redo_full')
    st(page, 's.redo = 1; s.gold = 240')
    page.get_by_label('Back').click(); page.click('[data-testid=go-shop]'); page.wait_for_selector('[data-testid=shop]'); time.sleep(0.8)
    shot(page, '62_shop_redo_buy')
    page.click('[data-testid=buy-redo]'); time.sleep(1.0)
    shot(page, '63_shop_redo_bought_full_again')
    page.get_by_label('Back').click(); page.wait_for_selector('[data-testid=hub]')
    # story + redo
    page.click('[data-testid=go-tales]'); page.wait_for_selector('[data-testid=select]'); time.sleep(0.4)
    page.locator('.adv-card').first.get_by_role('button').last.click()
    page.wait_for_selector('[data-testid=play]'); idle(page); time.sleep(2.0)
    page.locator('.choice:not(.locked)').first.click(); time.sleep(0.4); idle(page); time.sleep(2.5)
    shot(page, '64_story_redo_button')
    page.click('[data-testid=redo-btn]'); page.wait_for_selector('[data-testid=redo-confirm]'); time.sleep(0.5)
    shot(page, '65_redo_confirm')
    page.click('[data-testid=redo-yes]'); time.sleep(0.55)
    shot(page, '66_redo_rewinding')
    idle(page); time.sleep(1.6)
    shot(page, '67_after_redo')
    # death in combat
    def die_in_combat(redo, first_shots):
        for attempt in range(10):
            st(page, f's.redo = {redo}')
            page.evaluate("window.__dbt.jump('a1_slime_fight')")
            page.wait_for_selector('[data-testid=combat]'); idle(page)
            if first_shots and attempt == 0: time.sleep(0.5); shot(page, '68_combat_redo_button')
            st(page, "const c = s.combat; c.units.filter(u => u.side === 'party').forEach(u => { u.down = true; u.hp = 0; }); s.hero.hp = 0; c.over = 'lose'")
            page.wait_for_selector('[data-testid=combat-over] button:not([disabled])')
            page.locator('[data-testid=combat-over] button').click(); time.sleep(0.6)
            if first_shots and attempt == 0: shot(page, '69_fate_death_saves')
            idle(page, 30000); time.sleep(0.8)
            if page.locator('[data-testid=death]').count(): return True
        page.evaluate("window.__dbt.kill()"); idle(page); return False
    print('real combat death:', die_in_combat(2, True))
    page.wait_for_selector('[data-testid=death]'); time.sleep(3.2)
    shot(page, '70_death_screen_use_redo')
    page.click('[data-testid=death-redo]'); time.sleep(0.5)
    shot(page, '71_death_redo_rewinding')
    idle(page, 30000); time.sleep(1.5)
    shot(page, '72_after_death_redo')
    # permadeath: no charges left
    st(page, 's.hero.hp = s.hero.maxHp; s.combat = undefined')
    print('real combat death (no redo):', die_in_combat(0, False))
    page.wait_for_selector('[data-testid=death]'); time.sleep(3.2)
    shot(page, '73_death_screen_no_redo')
    page.click('[data-testid=accept-fate]'); page.wait_for_selector('[data-testid=fate-confirm]'); time.sleep(0.4)
    shot(page, '74_accept_fate_confirm')
    page.click('[data-testid=fate-yes]'); page.wait_for_selector('[data-testid=create]'); time.sleep(1.0)
    shot(page, '75_new_hero_after_death')
    create(page, 'Wren Ashdown', 'Halfling', 'Rogue')
    page.locator('.page.hub .scroll').evaluate('e => e.scrollTop = 520'); time.sleep(0.4)
    shot(page, '76_hub_hall_of_fallen_entry')
    page.click('[data-testid=go-fallen]'); page.wait_for_selector('[data-testid=fallen]'); time.sleep(1.0)
    shot(page, '77_hall_of_the_fallen')
    page.locator('[data-testid=fallen-card]').first.click(); page.wait_for_selector('[data-testid=fallen-view]'); time.sleep(0.6)
    shot(page, '78_fallen_hero_read_only')
    page.locator('.modal-body').evaluate('e => e.scrollTop = 1400'); time.sleep(0.4)
    shot(page, '79_fallen_hero_details')
    page.get_by_label('Close').click(); time.sleep(0.2)
    page.get_by_label('Back').click(); page.wait_for_selector('[data-testid=hub]')
    page.get_by_label('Menu').click(); time.sleep(0.3)
    page.get_by_role('button', name='⏏ Title screen').click(); page.wait_for_selector('[data-testid=title]'); time.sleep(1.0)
    shot(page, '80_title_hall_entry')
    b.close()
print('console errors:', json.dumps(errors, indent=1))
sys.exit(1 if errors else 0)
