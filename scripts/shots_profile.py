"""Screenshots for the hero profile hub, missions board, a mission, the shop, and tale 4 (Ilsavel)."""
import sys, time, json
from playwright.sync_api import sync_playwright

OUT = '/workspace/dnd-quest-shots'
URL = 'file:///workspace/dnd-quest/dist/index.html'
errors = []
def shot(page, name):
    page.screenshot(path=f'{OUT}/{name}.png'); print('shot', name)
def idle(page, t=15000):
    page.wait_for_function("() => !document.querySelector('.app.fx-busy')", timeout=t)
def nxt(page): page.get_by_role('button', name='Next ›').click(); time.sleep(0.3)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    ctx = b.new_context(viewport={'width': 412, 'height': 892}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.on('console', lambda m: m.type == 'error' and errors.append(m.text))
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL); page.evaluate('localStorage.clear()'); page.reload()
    page.wait_for_selector('[data-testid=title]'); time.sleep(0.8)
    page.get_by_role('button', name='New Hero').click(); page.wait_for_selector('[data-testid=create]')
    page.fill('input', 'Elowen Starbrook'); nxt(page)
    page.locator('.pick', has_text='Elf (High)').click(); nxt(page)
    page.locator('.pick', has_text='Ranger').click(); nxt(page); nxt(page)
    page.click('[data-testid=roll-stats]'); time.sleep(1.6); nxt(page)
    page.get_by_role('button', name='Begin the tale ›').click()
    page.wait_for_selector('[data-testid=hub]'); time.sleep(1.5)
    shot(page, '30_hero_profile')
    page.locator('.page.hub .scroll').evaluate('e => e.scrollTop = 10000'); time.sleep(0.4)
    shot(page, '31_hero_profile_deeds_endings')
    page.get_by_label('Edit hero').click(); page.wait_for_selector('[data-testid=edit-hero]'); time.sleep(0.4)
    shot(page, '32_edit_hero')
    page.keyboard.press('Escape'); time.sleep(0.2)
    if page.locator('[data-testid=edit-hero]').count():
        page.locator('[data-testid=edit-hero]').get_by_role('button').last.click(); time.sleep(0.3)
    # missions board
    page.evaluate("window.__dbt.join('borin')"); idle(page)
    page.click('[data-testid=go-missions]'); page.wait_for_selector('[data-testid=missions]'); time.sleep(1.2)
    shot(page, '33_missions_board')
    page.locator('.page.missions .scroll').evaluate('e => e.scrollTop = 900'); time.sleep(0.3)
    shot(page, '34_missions_board_more')
    page.locator('[data-testid=notice]').first.get_by_role('button', name='Take the job').click()
    page.wait_for_selector('[data-testid=play]'); idle(page); time.sleep(2.0)
    shot(page, '35_mission_brief')
    # take choices until combat or an ending
    for i in range(6):
        if page.locator('[data-testid=combat]').count() or page.locator('.ending-card').count(): break
        ch = page.locator('.choice:not(.locked)')
        txts = [ch.nth(k).inner_text() for k in range(ch.count())]
        pick = next((k for k, t in enumerate(txts) if any(w in t.lower() for w in ['attack', 'fight', 'charge', 'strike', 'go in', 'ambush', 'track', 'head out', 'accept'])), 0)
        ch.nth(pick).click(); time.sleep(0.4)
        try: idle(page, 20000)
        except Exception: pass
        time.sleep(1.2)
        if i == 0: shot(page, '36_mission_step')
    if page.locator('[data-testid=combat]').count():
        time.sleep(0.6); shot(page, '37_mission_combat')
        for k in range(30):
            if page.locator('[data-testid=combat-over]').count(): break
            try:
                page.wait_for_selector('[data-testid=attack-btn]:not([disabled])', timeout=20000)
                page.click('[data-testid=attack-btn]'); idle(page, 25000)
            except Exception: break
        time.sleep(0.8); shot(page, '38_mission_combat_over')
    # jump to the mission's good ending to show the reward card
    st = page.evaluate("window.__dbt.state().adventure")
    page.evaluate("(() => { const s = window.__dbt.state(); s.hero.hp = s.hero.maxHp; })()")
    page.evaluate(f"window.__dbt.jump('{st}_done')"); idle(page); time.sleep(2.5)
    shot(page, '39_mission_reward')
    page.get_by_role('button', name='Back to the board ›').click(); time.sleep(0.8)
    shot(page, '40_board_after_mission')
    page.get_by_label('Back').click(); page.wait_for_selector('[data-testid=hub]')
    # shop: give the hero a purse for the screenshot
    page.evaluate("(() => { const s = window.__dbt.state(); s.gold = 1200; window.__dbt.refresh(); })()"); time.sleep(0.3)
    page.click('[data-testid=go-shop]'); page.wait_for_selector('[data-testid=shop]'); time.sleep(1.2)
    shot(page, '41_shop_potions')
    page.get_by_role('button', name='Weapons').click(); time.sleep(0.3)
    page.locator('.shop-items .item:not(.locked)').nth(2).get_by_role('button').click(); time.sleep(1.2)
    shot(page, '42_shop_weapons_bought')
    page.get_by_role('button', name='Armor').click(); time.sleep(0.3)
    page.locator('.page.shop .scroll').evaluate('e => e.scrollTop = 600'); time.sleep(0.3)
    shot(page, '43_shop_armor_locked_tiers')
    page.get_by_role('button', name='Sell', exact=False).first.click(); time.sleep(0.4)
    shot(page, '44_shop_sell')
    page.get_by_label('Back').click(); page.wait_for_selector('[data-testid=hub]')
    # tale 4
    page.click('[data-testid=go-tales]'); page.wait_for_selector('[data-testid=select]'); time.sleep(0.5)
    card = page.locator('.adv-card', has_text='Nine Falls')
    card.scroll_into_view_if_needed(); time.sleep(0.4)
    shot(page, '45_tale_select_ilsavel')
    card.get_by_role('button').last.click()
    page.wait_for_selector('[data-testid=play]'); idle(page, 25000); time.sleep(2.5)
    if page.locator('.modal').count() and page.get_by_role('button', name='Onward ›').count():
        page.get_by_role('button', name='Onward ›').click(); time.sleep(0.4)
    shot(page, '46_ilsavel_intro')
    page.evaluate("window.__dbt.join('seraphine')"); idle(page)
    page.evaluate("(() => { const s = window.__dbt.state(); s.counters.a4_day = 3; window.__dbt.refresh(); })()")
    page.evaluate("window.__dbt.jump('a4_city')"); idle(page); time.sleep(2.0)
    shot(page, '47_ilsavel_city_hub_clock')
    page.evaluate("(() => { const s = window.__dbt.state(); s.counters.a4_day = 2; s.hero.hp = s.hero.maxHp; window.__dbt.refresh(); })()")
    page.evaluate("window.__dbt.jump('a4_queen')"); idle(page); time.sleep(6.0)
    shot(page, '48_ilsavel_political_queen')
    page.evaluate("window.__dbt.jump('a4_council')"); idle(page); time.sleep(2.0)
    shot(page, '49_ilsavel_political_council')
    page.evaluate("(() => { const s = window.__dbt.state(); s.counters.a4_day = 3; s.hero.hp = s.hero.maxHp; window.__dbt.refresh(); })()")
    page.evaluate("window.__dbt.jump('a4_manor_gate')"); idle(page); time.sleep(2.0)
    shot(page, '50_ilsavel_stealth_manor')
    page.evaluate("(() => { const s = window.__dbt.state(); s.counters.a4_day = 3; s.hero.hp = s.hero.maxHp; window.__dbt.refresh(); })()")
    page.evaluate("window.__dbt.jump('a4_mine_entry')"); idle(page); time.sleep(2.0)
    shot(page, '51_ilsavel_stealth_mine')
    page.evaluate("(() => { const s = window.__dbt.state(); s.counters.a4_day = 2; s.hero.hp = s.hero.maxHp; window.__dbt.refresh(); })()")
    page.evaluate("window.__dbt.jump('a4_crypt_fight')")
    page.wait_for_selector('[data-testid=combat]', timeout=20000); idle(page, 25000); time.sleep(1.0)
    shot(page, '52_ilsavel_combat_crypt')
    page.evaluate("(() => { const s = window.__dbt.state(); s.counters.a4_day = 3; s.hero.hp = s.hero.maxHp; window.__dbt.refresh(); })()")
    page.evaluate("window.__dbt.jump('a4_ghorza_parley')"); idle(page); time.sleep(2.0)
    shot(page, '53_ilsavel_ghorza_parley')
    page.evaluate("(() => { const s = window.__dbt.state(); s.counters.a4_day = 6; window.__dbt.refresh(); })()")
    page.evaluate("window.__dbt.jump('a4_siege_start')"); idle(page); time.sleep(2.0)
    shot(page, '54_ilsavel_siege_day6')
    page.evaluate("(() => { const s = window.__dbt.state(); s.counters.a4_day = 4; s.hero.hp = s.hero.maxHp; window.__dbt.refresh(); })()")
    page.evaluate("window.__dbt.jump('a4_end_exposed')"); idle(page, 25000); time.sleep(3.0)
    shot(page, '55_ilsavel_ending')
    page.locator('.ending-card').scroll_into_view_if_needed(); time.sleep(0.4)
    shot(page, '56_ilsavel_ending_card')
    page.get_by_role('button', name='Back to Hero Profile ›').click(); page.wait_for_selector('[data-testid=hub]'); time.sleep(1.0)
    page.locator('.page.hub .scroll').evaluate('e => e.scrollTop = 10000'); time.sleep(0.4)
    shot(page, '57_hero_profile_after_tale')
    b.close()
print('console errors:', json.dumps(errors, indent=1))
sys.exit(1 if errors else 0)
