"""Make real saves with the shipped 1.0 / 1.0-release / 1.1.0 builds, then open them in the current build."""
import sys, json, time, random
sys.path.insert(0, 'scripts/qa')
from qalib import QA, URL
from playwright.sync_api import sync_playwright
OLD = {'v100_first': 'file:///tmp/old_71635ed/apkdist/assets/index.html', 'v100_release': 'file:///tmp/old_6b4ee93/dist/index.html', 'v110': 'file:///tmp/old_3a446da/dist/index.html'}
out = {}
def make_hero(q):
    p = q.page
    p.get_by_role('button', name='New Hero').click(); p.wait_for_selector('[data-testid=create]')
    p.locator('input').first.fill('Old Timer')
    for _ in range(10):
        if q.has('[data-testid=roll-stats]'): p.click('[data-testid=roll-stats]'); time.sleep(1.8)
        b = p.get_by_role('button', name='Begin the tale ›')
        if b.count(): b.click(); break
        p.get_by_role('button', name='Next ›').click(); time.sleep(0.3)
    time.sleep(1)
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    for tag, url in OLD.items():
        q = QA(b, 'old_' + tag, url=url)
        p = q.page
        make_hero(q)
        # get into a tale and make a few choices so there's mid-tale state
        if q.has('[data-testid=hub]'): p.click('[data-testid=go-tales]')
        p.wait_for_selector('[data-testid=select]'); p.locator('.adv-card').first.get_by_role('button').last.click()
        p.wait_for_selector('[data-testid=play]'); q.idle()
        for i in range(4):
            c = p.locator('[data-testid=choices] .choice:not(.locked)')
            if not c.count(): break
            c.first.click(); time.sleep(0.4); q.idle()
            if q.has('[data-testid=combat]'): break
        time.sleep(0.5)
        node_before = q.st('s.node'); hero_before = q.st('JSON.stringify([s.hero.name, s.hero.level, s.hero.hp, s.gold, s.inventory.length])')
        dump = p.evaluate("Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)]))")
        json.dump(dump, open(f'/tmp/qa/oldsave_{tag}.json', 'w'))
        # now "install over": open the current build with the same storage
        q2 = QA(b, 'upgrade_' + tag, seed_storage=dump, fast=False)
        p2 = q2.page
        res = {'old_node': node_before, 'old_hero': hero_before, 'keys': list(dump)}
        res['title_buttons'] = p2.locator('.title-buttons button').all_inner_texts()
        cont = p2.get_by_role('button', name='Continue')
        if cont.count():
            cont.click(); time.sleep(1.5)
            res['screen'] = [t for t in ['play', 'hub', 'combat', 'death'] if q2.has(f'[data-testid={t}]')]
            res['new_node'] = q2.st('s.node'); res['new_hero'] = q2.st('JSON.stringify([s.hero.name, s.hero.level, s.hero.hp, s.gold, s.inventory.length])')
            res['redo'] = q2.st('s.redo'); res['portrait'] = q2.st('s.hero.portrait')
            q2.check(); q2.shot('continued')
            # play on a bit
            if q2.has('[data-testid=play]'):
                e = q2.play({'prefer': []}, max_steps=60)
                res['played_on'] = e
            # also slot load
        else:
            q2.issue('upgrade', 'no Continue button after installing over ' + tag)
        res['errors'] = sorted(set(q2.errors)); res['issues'] = list(q2.issues.values())
        out[tag] = res; print(tag, json.dumps(res)[:800], flush=True)
    json.dump(out, open('/tmp/qa/old_saves.json', 'w'), indent=1)
    b.close()
