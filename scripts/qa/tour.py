"""Visit every screen and panel at small phone sizes with a long hero name; check overflow/clipping/broken art."""
import sys, json, time
sys.path.insert(0, 'scripts/qa')
from qalib import QA
from playwright.sync_api import sync_playwright
out = {}
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    for vp in [(360, 640), (320, 568)]:
        name = f'tour_{vp[0]}'
        q = QA(b, name, viewport=vp); p = q.page
        def visit(label, shot=False):
            time.sleep(0.5); q.check()
            if shot: q.shot(label)
        try:
            visit('title', True)
            p.get_by_role('button', name='New Hero').click(); p.wait_for_selector('[data-testid=create]')
            p.locator('.field input').first.fill('Bartholomew Underhillsby')
            for i in range(6):
                if q.has('[data-testid=roll-stats]'): p.click('[data-testid=roll-stats]'); time.sleep(1.8)
                visit(f'create_{i}', i in (0, 4, 5))
                if i == 2: p.locator('.pick', has_text='Paladin').first.click()
                if i == 1: p.locator('.pick', has_text='Dragonborn').first.click()
                btn = p.get_by_role('button', name='Begin the tale ›')
                if btn.count(): btn.click(); break
                p.get_by_role('button', name='Next ›').click()
            p.wait_for_selector('[data-testid=hub]'); visit('hub', True)
            for panel in ['🎒 Inventory']:
                p.get_by_role('button', name=panel).click(); visit('hub_bag', True); p.keyboard.press('Escape'); time.sleep(0.3)
                if q.has('.modal-back'): p.locator('.modal-head button').last.click(); time.sleep(0.3)
            p.click('[data-testid=go-missions]'); p.wait_for_selector('[data-testid=missions]'); visit('missions', True); p.locator('[aria-label=Back]').first.click()
            p.click('[data-testid=go-shop]'); p.wait_for_selector('[data-testid=shop]'); visit('shop', True)
            cats = p.locator('.cat-row .chip')
            for ci in range(cats.count()): cats.nth(ci).click(); visit(f'shop_cat{ci}')
            p.locator('[aria-label=Back]').first.click()
            p.click('[data-testid=go-tales]'); p.wait_for_selector('[data-testid=select]'); visit('select', True)
            p.locator('.adv-card', has_text='Ilsavel').first.get_by_role('button').last.click(); p.wait_for_selector('[data-testid=play]'); q.idle(); visit('play_ilsavel', True)
            for tab in ['Sheet', 'Bag', 'Party', 'Log']:
                p.locator('.bottom-nav button, nav button', has_text=tab).first.click(); time.sleep(0.4); visit('panel_' + tab, True)
                if tab == 'Log':
                    for t in ['Story', 'Rolls', 'Combat', 'Lyra']: p.locator('.modal button', has_text=t).first.click(); visit('log_' + t)
                p.keyboard.press('Escape'); time.sleep(0.3)
                if q.has('.modal-back'): p.locator('.modal-head button').last.click(); time.sleep(0.3)
            p.get_by_label('Menu').click(); visit('menu', True); p.keyboard.press('Escape'); time.sleep(0.3)
            if q.has('.modal-back'): p.locator('.modal-head button').last.click(); time.sleep(0.3)
            # combat with many units (boss + allies)
            p.evaluate("window.__dbt.join('seraphine')") if True else None
            p.evaluate("window.__dbt.jump('a4_market_incident')"); p.wait_for_selector('[data-testid=combat]'); q.idle(); visit('combat', True)
            for t in ['Spells', 'Items', 'Skills', '…']:
                bt = p.locator('[data-testid=actions] button', has_text=t).first
                if bt.count() and bt.is_enabled(): bt.click(); visit('combat_' + t)
            # level up modal
            p.evaluate("window.__dbt.jump('a4_city')"); time.sleep(0.5); p.evaluate("window.__dbt.xp(14000)"); time.sleep(0.8); q.idle()
            if q.has('[data-testid=levelup]'): visit('levelup', True); q.level_up()
            # endings
            for end in ['a4_end_redeemed', 'a4_end_sacked']:
                p.evaluate(f"window.__dbt.jump('{end}')"); time.sleep(1.2); q.idle(); visit('ending_' + end, True)
            # death screen
            p.evaluate("window.__dbt.jump('a4_city')"); time.sleep(0.5)
            p.evaluate("window.__dbt.kill('Crushed beneath the Gilded Stair')"); time.sleep(2.5); q.idle(); visit('death', True)
            p.click('[data-testid=accept-fate]'); p.click('[data-testid=fate-yes]'); time.sleep(1.2); visit('after_rest', True)
            if q.has('[data-testid=title-fallen]'): p.click('[data-testid=title-fallen]'); time.sleep(0.5); visit('fallen', True); p.click('[data-testid=fallen-card]'); visit('fallen_view', True)
        except Exception as ex:
            import traceback; traceback.print_exc(); q.issue('script', 'tour exception: ' + str(ex)[:200])
        out[name] = q.report()
    json.dump(out, open('/tmp/qa/tour.json', 'w'), indent=1)
    b.close()
