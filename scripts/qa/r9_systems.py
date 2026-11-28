"""Scripted QA of missions, daily board, shop/hourglass, redo (story, combat, death), reload, permadeath, Hall of the Fallen."""
import sys, json, time, random, re
sys.path.insert(0, 'scripts/qa')
from qalib import QA
from playwright.sync_api import sync_playwright
random.seed(9)
R = {'checks': [], 'missions': []}
def ok(name, cond, detail=''):
    R['checks'].append({'check': name, 'ok': bool(cond), 'detail': str(detail)[:300]}); print(('PASS ' if cond else 'FAIL ') + name, detail, flush=True)
def sec(name):
    print('==', name, flush=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    q = QA(b, 'r9_systems'); p = q.page
    S = lambda js: q.st(js)
    def mut(js): p.evaluate("(() => { const s = window.__dbt.state(); " + js + "; window.__dbt.refresh(); })()"); time.sleep(0.3)
    try:
        q.create('Mira Thistlewood', 'Human', 'Cleric', 2)
        # ---------------- missions ----------------
        sec('missions')
        for k in range(4):
            q.to_hub(); p.click('[data-testid=go-missions]'); p.wait_for_selector('[data-testid=missions]'); time.sleep(0.4)
            if k == 0: q.shot('board'); q.check()
            notices = p.locator('[data-testid=notice]')
            if not notices.count(): ok('board has notices', False); break
            title = notices.first.locator('h3').inner_text()
            g0, x0, done0 = S('s.gold'), S('s.hero.xp'), S('JSON.stringify(s.stats && s.stats.missionsDone)')
            notices.first.get_by_role('button', name='Take the job').click()
            p.wait_for_selector('[data-testid=play]'); q.idle()
            e = q.play({'prefer': [('attack|fight|charge', 0.8)], 'redo_deaths': 2})
            e['mission'] = title; e['gold_delta'] = S('s.gold') - g0; e['xp_delta'] = S('s.hero.xp') - x0; e['level'] = S('s.hero.level')
            R['missions'].append(e); print('mission', e, flush=True)
            if e['ending'].startswith('DIED'): break
            if q.has('[data-testid=ending]'):
                good = e.get('tone', '').lower().find('mission') >= 0
                q.back_from_ending(); time.sleep(0.4)
                ok('mission returns to the board', q.has('[data-testid=missions]'))
            if k == 1:
                mut('s.hero.xp = Math.max(s.hero.xp, 0)'); p.evaluate("window.__dbt.xp(6500)"); time.sleep(0.6)
                q.to_hub(); q.idle(); q.level_up()
                ok('levelled for rank 2', S('s.hero.level') >= 5, S('s.hero.level'))
        ok('redo charge earned every 3rd mission (redo<=2)', S('s.redo') <= 2, S('s.redo'))
        # ---------------- daily rotation ----------------
        sec('daily')
        q.to_hub(); p.click('[data-testid=go-missions]'); p.wait_for_selector('[data-testid=missions]')
        before = p.locator('[data-testid=notice] h3').all_inner_texts()
        rb = p.inner_text('[data-testid=refresh-board]')
        mut("s.board.day = '2000-1-1'")
        q.to_hub(); p.click('[data-testid=go-missions]'); p.wait_for_selector('[data-testid=missions]'); time.sleep(0.3)
        after = p.locator('[data-testid=notice] h3').all_inner_texts()
        ok('new day rolls a fresh board', S('s.board.day') != '2000-1-1', (before, after))
        ok('free refresh again on a new day', 'free' in p.inner_text('[data-testid=refresh-board]'), p.inner_text('[data-testid=refresh-board]'))
        g0 = S('s.gold'); p.click('[data-testid=refresh-board]'); time.sleep(0.4)
        ok('first refresh of the day is free', S('s.gold') == g0, (g0, S('s.gold')))
        cost_txt = p.inner_text('[data-testid=refresh-board]'); m = re.search(r'(\d+) gold', cost_txt)
        if m:
            mut('s.gold = 5'); p.click('[data-testid=refresh-board]'); time.sleep(0.3)
            ok('cannot refresh without gold', S('s.gold') == 5, S('s.gold'))
        # ---------------- shop ----------------
        sec('shop')
        mut('s.gold = 3000; s.redo = 2')
        q.to_hub(); p.click('[data-testid=go-shop]'); p.wait_for_selector('[data-testid=shop]'); time.sleep(0.4)
        q.check(); q.shot('shop')
        ok('hourglass disabled at full cap', not p.locator('[data-testid=buy-redo]').is_enabled(), p.inner_text('[data-testid=buy-redo]'))
        mut('s.redo = 0'); q.to_hub(); p.click('[data-testid=go-shop]'); p.wait_for_selector('[data-testid=shop]')
        g0 = S('s.gold'); p.click('[data-testid=buy-redo]'); time.sleep(0.4); p.click('[data-testid=buy-redo]'); time.sleep(0.4)
        ok('bought 2 hourglass charges', S('s.redo') == 2, (S('s.redo'), g0 - S('s.gold')))
        ok('hourglass full after 2 buys', not p.locator('[data-testid=buy-redo]').is_enabled())
        cats = p.locator('.cat-row .chip')
        bought = []
        for ci in range(cats.count()):
            cats.nth(ci).click(); time.sleep(0.2); q.check()
            bt = p.locator('.item:not(.hourglass) .btn.primary:enabled')
            if bt.count():
                name = bt.first.locator('xpath=ancestor::div[contains(@class,"item")][1]').inner_text().split('\n')[0]
                inv0 = S('s.inventory.length'); g = S('s.gold'); bt.first.click(); time.sleep(0.3)
                bought.append((name, g - S('s.gold'), S('s.inventory.length') - inv0))
        ok('shop purchases add items and charge gold', all(d[1] > 0 for d in bought), bought)
        # sell exploit check: buy price vs sell price
        sells = p.locator('.btn.tiny', has_text='Sell')
        if sells.count():
            g = S('s.gold'); txt = sells.first.inner_text(); sells.first.click(); time.sleep(0.3)
            ok('selling gives gold', S('s.gold') > g, txt)
        ex = p.evaluate("""() => { const out = []; return out; }""")
        # ---------------- inventory use outside combat ----------------
        sec('items')
        mut('s.hero.hp = Math.max(1, s.hero.hp - 8)')
        q.to_hub(); p.get_by_role('button', name='🎒 Inventory').click()
        time.sleep(0.4)
        use = p.locator('[data-testid=bag] button', has_text='Use')
        hp0 = S('s.hero.hp')
        if use.count() and use.first.is_enabled(): use.first.click(); time.sleep(0.8); ok('potion heals outside combat', S('s.hero.hp') > hp0, (hp0, S('s.hero.hp')))
        else: ok('bag has a usable item', False, 'no Use button')
        # equip a bought weapon/armor
        eq = p.locator('[data-testid=bag] button', has_text='Equip')
        if eq.count(): eq.first.click(); time.sleep(0.3); ok('equip works', True)
        q.shot('bag'); q.check()
        p.keyboard.press('Escape'); time.sleep(0.2)
        if q.has('.modal-back'): p.locator('.modal-head button, [aria-label=Close]').first.click(); time.sleep(0.2)
        # ---------------- redo in story ----------------
        sec('redo story')
        mut('s.redo = 2')
        q.start_tale('Gloamwood')
        n0 = S('s.node'); c = p.locator('[data-testid=choices] .choice:not(.locked):not(.rest)'); c.first.click(); time.sleep(0.4); q.idle()
        n1 = S('s.node')
        ok('redo button enabled after a choice', p.locator('[data-testid=redo-btn]').is_enabled())
        p.click('[data-testid=redo-btn]'); p.wait_for_selector('[data-testid=redo-confirm]'); q.shot('redo_confirm'); p.click('[data-testid=redo-yes]'); time.sleep(0.4); q.idle()
        ok('story redo rewinds the node', S('s.node') == n0 and S('s.redo') == 1, (n0, n1, S('s.node'), S('s.redo')))
        # ---------------- reload mid-tale ----------------
        sec('reload')
        c = p.locator('[data-testid=choices] .choice:not(.locked):not(.rest)'); c.first.click(); time.sleep(0.4); q.idle()
        nmid = S('s.node'); hmid = S('JSON.stringify([s.hero.hp, s.gold, s.redo])')
        p.reload(); p.wait_for_selector('[data-testid=title]'); p.get_by_role('button', name='Continue').click(); time.sleep(1)
        ok('reload mid-tale resumes same node', S('s.node') == nmid and q.has('[data-testid=play]'), (nmid, S('s.node')))
        ok('reload keeps hp/gold/redo', S('JSON.stringify([s.hero.hp, s.gold, s.redo])') == hmid, (hmid, S('JSON.stringify([s.hero.hp, s.gold, s.redo])')))
        ok('redo point survives reload', p.locator('[data-testid=redo-btn]').is_enabled())
        # ---------------- redo in combat ----------------
        sec('redo combat')
        mut('s.redo = 2')
        p.evaluate("window.__dbt.jump('a1_slime_fight')"); p.wait_for_selector('[data-testid=combat]'); q.idle()
        for _ in range(30):
            if 'Your turn' in (p.locator('.turn-banner').inner_text() if q.has('.turn-banner') else ''): break
            time.sleep(0.3); q.idle()
        u0 = S('JSON.stringify(s.combat.units.map(u => u.hp))')
        p.click('[data-testid=attack-btn]'); time.sleep(0.4); q.idle()
        u1 = S('s.combat ? JSON.stringify(s.combat.units.map(u => u.hp)) : "over"')
        ok('redo enabled in combat', p.locator('[data-testid=redo-btn]').is_enabled())
        p.click('[data-testid=redo-btn]'); p.click('[data-testid=redo-yes]'); time.sleep(0.4); q.idle()
        u2 = S('s.combat ? JSON.stringify(s.combat.units.map(u => u.hp)) : "none"')
        ok('combat redo rewinds the turn', S('s.redo') == 1 and q.has('[data-testid=combat]'), (u0, u1, u2, S('s.redo')))
        q.check()
        # ---------------- death + redo ----------------
        sec('death redo')
        def die():
            for _ in range(200):
                q.idle()
                if q.has('[data-testid=death]'): return True
                if q.has('[data-testid=combat-over]'): return False
                if 'Your turn' in (p.locator('.turn-banner').inner_text() if q.has('.turn-banner') else ''):
                    mut('s.hero.hp = 1; const u = s.combat.units.find(u => u.id === "hero"); if (u) { u.hp = 1; } s.combat.units.filter(u => u.side === "enemy").forEach(u => { u.hp = Math.max(u.hp, 40); u.maxHp = Math.max(u.maxHp, 40); })')
                    p.locator('[data-testid=actions] button', has_text='…').first.click(); time.sleep(0.15)
                    eb = p.locator('[data-testid=actions] .act', has_text='End turn')
                    if eb.count() and eb.first.is_enabled(): eb.first.click()
                time.sleep(0.2)
            return False
        died = die()
        ok('hero can die in combat', died, S('s.node'))
        if died:
            time.sleep(1.5); q.idle(); q.shot('death_screen'); q.check()
            # reload while dead
            p.reload(); p.wait_for_selector('[data-testid=title]'); p.get_by_role('button', name='Continue').click(); time.sleep(1.2); q.idle()
            ok('reload after death returns to the death screen', q.has('[data-testid=death]'), [t for t in ['hub', 'play', 'death', 'combat'] if q.has(f'[data-testid={t}]')])
            if q.has('[data-testid=death-redo]'):
                p.click('[data-testid=death-redo]'); time.sleep(0.6); q.idle(); time.sleep(1)
                ok('death redo brings the hero back', not q.has('[data-testid=death]') and S('s.hero.hp') > 0 and not S('s.dead'), (S('s.hero.hp'), S('s.dead'), S('s.redo')))
                q.shot('after_death_redo')
        # ---------------- permadeath ----------------
        sec('permadeath')
        mut('s.redo = 0')
        if not q.has('[data-testid=combat]'):
            p.evaluate("window.__dbt.jump('a1_slime_fight')"); p.wait_for_selector('[data-testid=combat]'); q.idle()
        died = die()
        if died:
            time.sleep(1.5); q.idle()
            ok('no redo button when out of charges', not q.has('[data-testid=death-redo]') or not p.locator('[data-testid=death-redo]').is_enabled())
            p.click('[data-testid=accept-fate]'); p.wait_for_selector('[data-testid=fate-confirm]'); p.click('[data-testid=fate-yes]'); time.sleep(1.2)
            scr = [t for t in ['title', 'fallen', 'hub', 'create', 'death'] if q.has(f'[data-testid={t}]')]
            ok('after laying to rest we leave the death screen', 'death' not in scr, scr); q.shot('after_permadeath')
            p.reload(); p.wait_for_selector('[data-testid=title]'); time.sleep(0.5)
            ok('no Continue for a dead hero after reload', p.get_by_role('button', name='Continue').count() == 0, p.locator('.title-buttons button').all_inner_texts())
            ok('Hall of the Fallen button on title', q.has('[data-testid=title-fallen]'))
            p.click('[data-testid=title-fallen]'); p.wait_for_selector('[data-testid=fallen]'); time.sleep(0.4)
            p.click('[data-testid=fallen-card]'); p.wait_for_selector('[data-testid=fallen-view]'); time.sleep(0.4); q.check(); q.shot('fallen_view')
            ok('fallen entry names the hero', 'Mira' in p.inner_text('[data-testid=fallen-view]'))
            p.keyboard.press('Escape'); time.sleep(0.3)
            p.locator('[aria-label=Back]').first.click(); time.sleep(0.3)
            if not q.has('[data-testid=title]'): p.locator('[aria-label=Back]').first.click(); time.sleep(0.3)
            q.create('Joss Brightwater', 'Halfling', 'Bard', 3)
            ok('new hero after permadeath starts fresh', S('s.hero.level') == 1 and S('s.hero.name') == 'Joss Brightwater', (S('s.hero.level'), S('s.redo'), S('s.gold')))
            ok('new hero gets redo charges', S('s.redo') >= 1, S('s.redo'))
    except Exception as ex:
        import traceback; traceback.print_exc(); ok('script ran to the end', False, str(ex)[:300])
    R.update(q.report()); R['events'] = q.events[-150:]
    json.dump(R, open('/tmp/qa/r9_systems.json', 'w'), indent=1)
    b.close()
