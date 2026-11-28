"""UI check for fix 5: die, Redo, die again before your next turn: the death screen must still offer the last charge."""
import sys, time, json
sys.path.insert(0, 'scripts/qa')
from qalib import QA
from playwright.sync_api import sync_playwright
out = {}
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    q = QA(b, 'double_death', viewport=(390, 844)); p = q.page
    def mut(js): p.evaluate("(() => { const s = window.__dbt.state(); " + js + "; window.__dbt.refresh(); })()"); time.sleep(0.3)
    def die():
        for _ in range(300):
            q.idle()
            if q.has('[data-testid=death]'): return True
            if q.has('[data-testid=combat-over]'):
                mut('s.hero.deathSaves = {s:0, f:3}')
                p.locator('[data-testid=combat-over] button').click(); time.sleep(2.5); q.idle()
                return q.has('[data-testid=death]')
            if 'Your turn' in (p.locator('.turn-banner').inner_text() if q.has('.turn-banner') else ''):
                mut('s.hero.hp = 1; s.hero.deathSaves = {s:0, f:2}; const u = s.combat.units.find(u => u.id === "hero"); if (u) u.hp = 1; s.combat.units.filter(u => u.side === "enemy").forEach(u => { u.hp = Math.max(u.hp, 60); u.maxHp = Math.max(u.maxHp, 60); })')
                p.locator('[data-testid=actions] button', has_text='…').first.click(); time.sleep(0.15)
                eb = p.locator('[data-testid=actions] .act', has_text='End turn')
                if eb.count() and eb.first.is_enabled(): eb.first.click()
            time.sleep(0.2)
        return False
    q.create('Lio Ashgrove', 'Human', 'Wizard', 0)
    q.start_tale('Gloamwood')
    p.evaluate("window.__dbt.jump('a1_slime_fight')"); p.wait_for_selector('[data-testid=combat]'); q.idle()
    deaths = []
    for i in range(3):
        d = die(); time.sleep(1.2); q.idle()
        info = {'died': d, 'redo_left': q.st('s.redo'), 'redo_button': q.has('[data-testid=death-redo]')}
        deaths.append(info); print(info, flush=True)
        if not d: break
        q.shot(f'death{i+1}')
        if info['redo_button']: p.click('[data-testid=death-redo]'); time.sleep(0.8); q.idle()
        else: break
    out = {'deaths': deaths, 'errors': q.errors, 'issues': list(q.issues.values())}
    json.dump(out, open('/tmp/qa/double_death.json', 'w'), indent=1)
    b.close()
