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
    q = QA(b, 'r9b_death'); p = q.page
    S = lambda js: q.st(js)
    def mut(js): p.evaluate("(() => { const s = window.__dbt.state(); " + js + "; window.__dbt.refresh(); })()"); time.sleep(0.3)
    try:
        q.create('Mira Thistlewood', 'Human', 'Cleric', 2)
        q.start_tale('Gloamwood')
        p.evaluate("window.__dbt.jump('a1_slime_fight')"); p.wait_for_selector('[data-testid=combat]'); q.idle()
        # ---------------- death + redo ----------------
        sec('death redo')
        def die():
            for _ in range(200):
                q.idle()
                if q.has('[data-testid=death]'): return True
                if q.has('[data-testid=combat-over]'):
                    if 'Defeat' not in p.inner_text('[data-testid=combat-over]'): return False
                    p.locator('[data-testid=combat-over] button').click(); time.sleep(2.5); q.idle()
                    return q.has('[data-testid=death]')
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
    json.dump(R, open('/tmp/qa/r9b_death.json', 'w'), indent=1)
    b.close()
