"""Phone-size playthroughs of The Sleeping Star (1.2.0): recruit Kestra + triumph launch; fail her trial + stranded;
death vs Kragg; Starward hub. Dice are steered with window.__r (0.99 = a 20, 0.01 = a 1); fights are won with __dbt.strike."""
import sys, time, json
sys.path.insert(0, 'scripts/qa')
from qalib import QA, OUT
from playwright.sync_api import sync_playwright

INIT = "(() => { const o = Math.random; window.__r = null; Math.random = () => (window.__r ?? o()); })()"
found = []

def setup(b, name):
    q = QA(b, name)
    q.ctx.add_init_script(INIT); q.page.reload(); q.page.wait_for_selector('[data-testid=title]')
    return q

def dice(q, v): q.page.evaluate(f"window.__r = {json.dumps(v)}")

def c(q, text, shot=None):
    q.idle(); q.level_up(); q.idle()
    loc = q.page.locator('[data-testid=choices] button.choice:not([disabled])', has_text=text)
    if not loc.count():
        opts = q.page.locator('[data-testid=choices] button.choice').all_inner_texts()
        raise RuntimeError(f'[{q.name}] no choice "{text}" at {q.node()}: {opts}')
    if shot: q.page.screenshot(path=f'{OUT}/{shot}.png'); print('shot', shot, flush=True)
    loc.first.click(); time.sleep(0.25); q.idle(); q.check()
    if q.has('[data-testid=combat]'): win_fight(q)

def cont(q): c(q, 'Continue')

def win_fight(q):
    p = q.page; q.idle()
    for _ in range(12):
        if q.has('[data-testid=combat-over]'): break
        ids = p.evaluate("() => (window.__dbt.state().combat?.units || []).filter(u => u.side !== 'ally' && u.id !== 'hero' && !u.isAlly && u.id.startsWith('e') && !u.down).map(u => u.id)")
        for i in ids: p.evaluate(f"window.__dbt.strike('{i}', 999)"); time.sleep(0.1)
        q.idle(); time.sleep(0.3)
    p.wait_for_selector('[data-testid=combat-over]', timeout=15000); q.idle()
    p.locator('[data-testid=combat-over] button').first.click(); time.sleep(0.4); q.idle(); q.level_up(); q.idle()
    print(f'[{q.name}] fight won -> {q.node()}', flush=True)

def text(q): return q.page.inner_text('.narration') if q.has('.narration') else ''
def shot(q, name): q.idle(); time.sleep(0.6); q.page.evaluate("document.querySelectorAll('.dm-whisper-wrap,.toasts').forEach(e => e.style.display='none')"); q.page.screenshot(path=f'{OUT}/{name}.png'); print('shot', name, flush=True)
def expect(q, cond, msg):
    if not cond: found.append(f'{q.name}: {msg} (at {q.node()})'); print('!!', msg, flush=True)

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])

    # ---------- A: recruit Kestra, triumph launch, Starward ----------
    q = setup(b, 'arcA'); p = q.page
    q.create('Rowan Ashdown', 'Human', 'Fighter')
    q.to_hub(); p.click('[data-testid=go-tales]'); p.wait_for_selector('[data-testid=select]'); time.sleep(0.4)
    expect(q, p.locator('[data-testid=locked-starward]').count() == 1, 'Starward should be locked before launch')
    p.locator('.adv-card', has_text='The Sleeping Star').first.scroll_into_view_if_needed(); shot(q, 'arc_select')
    q.start_tale('The Sleeping Star'); shot(q, 'arc_start')
    dice(q, 0.99)
    c(q, 'Hear out the halfling'); c(q, 'Deal.'); cont(q)
    c(q, 'East Gate'); c(q, 'East Road', shot='arc_gate')
    c(q, 'Free the merchant'); cont(q)
    c(q, 'Drop into the tall grass'); cont(q); cont(q)
    c(q, 'Use Mags')
    shot(q, 'arc_kestra_meet')
    c(q, 'We mean no harm'); c(q, 'Then let\'s help each other'); cont(q)
    c(q, 'Rotroot Hollow'); c(q, 'Fight your way in')   # guards -> Kragg
    shot(q, 'arc_kragg'); c(q, 'Fight him.')
    cont(q)
    c(q, 'Kestra\'s glade'); c(q, 'Hold out her mother', shot='arc_glade')
    c(q, 'You could come with us'); c(q, 'ready')
    c(q, 'Stand dead still'); c(q, 'stem of one pod'); c(q, 'Listen to what')
    shot(q, 'arc_trial_verdict'); c(q, 'Wait for her answer')
    expect(q, q.st("s.companions.kestra && s.companions.kestra.inParty") is True, 'Kestra should be in the party')
    shot(q, 'arc_kestra_joins')
    p.locator('.bottom-nav button, nav button', has_text='Party').first.click(); time.sleep(0.6); shot(q, 'arc_kestra_portrait')
    p.keyboard.press('Escape'); time.sleep(0.3)
    if q.has('.modal-back'): p.locator('.modal-head button').last.click(); time.sleep(0.3)
    cont(q)
    c(q, 'Follow the scorched line'); c(q, 'Let Kestra lead')
    shot(q, 'arc_ship'); c(q, 'Climb down through the roots'); c(q, 'Ask Kestra to use')
    cont(q); shot(q, 'arc_ship_deck')
    c(q, 'bridge'); c(q, 'Kestra steps forward'); cont(q)
    c(q, 'cold engine'); c(q, 'Sky-Iron heart'); cont(q); c(q, 'That\'s all')
    c(q, 'sealed cargo hold'); c(q, 'Speak its own language'); cont(q); cont(q)
    c(q, 'infirmary'); c(q, 'Leave them racked')
    c(q, 'Patch the cracked hull'); c(q, 'Patch carefully'); 
    c(q, 'Sort out who'); c(q, 'Ask Mags'); cont(q); c(q, 'That\'s everyone')
    c(q, 'Make ready to launch'); shot(q, 'arc_launch')
    c(q, 'Pull the lever')
    expect(q, q.node() == 'a5_end_triumph', 'expected triumph, got ' + str(q.node()))
    shot(q, 'arc_end_triumph')
    p.locator('.narration').evaluate("e => e.scrollIntoView({block:'end'})"); time.sleep(0.3); p.mouse.wheel(0, 3000); time.sleep(0.5); shot(q, 'arc_end_triumph_ship')
    ship = q.st('s.ship'); print('ship A', ship, flush=True)
    expect(q, ship and ship['status'] == 'launched' and 'Kestra Thornvale' in ship['crew'], 'ship should be launched with Kestra')
    # Starward unlocked
    nb = p.locator('button', has_text='Back to tales')
    if nb.count(): nb.first.click()
    else: p.locator('.ending button, [data-testid=ending] button').first.click()
    time.sleep(0.6)
    if not q.has('[data-testid=select]'):
        q.to_hub(); p.click('[data-testid=go-tales]'); p.wait_for_selector('[data-testid=select]')
    expect(q, p.locator('[data-testid=locked-starward]').count() == 0, 'Starward should unlock after launch')
    p.locator('.adv-card', has_text='Starward').first.scroll_into_view_if_needed(); shot(q, 'arc_select_unlocked')
    q.start_tale('Starward'); shot(q, 'arc_starward_start'); cont(q); shot(q, 'arc_starchart')
    c(q, 'Hollowmere'); shot(q, 'arc_planet_hollowmere'); c(q, 'Ask the Lantern'); c(q, 'Try to talk'); cont(q); shot(q, 'arc_planet_tbc')
    print('A issues', list(q.issues.values()), q.errors, flush=True)
    found += [f'arcA {v["kind"]}: {v["msg"]}' for v in q.issues.values()] + [f'arcA console: {e}' for e in q.errors]

    # ---------- B: fail Kestra's trial, then a stranded departure ----------
    q = setup(b, 'arcB'); p = q.page
    q.create('Ilse Marrow', 'Halfling', 'Rogue')
    q.start_tale('The Sleeping Star')
    dice(q, 0.99)
    c(q, 'Head out into the square'); c(q, 'East Gate'); c(q, 'Straight across Starfall Meadow')
    c(q, 'Lie down in the glass ring'); cont(q)
    c(q, 'Follow the scorched line east'); c(q, 'Duck into a glass crater'); cont(q)
    c(q, 'Read the forest yourself')
    c(q, 'Do you always say hello', shot=None); shot(q, 'arc_kestra_flustered'); cont(q)
    c(q, 'Then let\'s help each other'); cont(q)
    c(q, 'Rotroot Hollow'); c(q, 'Bellow a challenge'); cont(q)  # duel Kragg -> won
    c(q, 'Kestra\'s glade'); c(q, 'Hold out her mother'); c(q, 'You could come with us'); c(q, 'ready')
    dice(q, 0.01)
    c(q, 'Stand dead still'); c(q, 'Climb up and walk'); dice(q, 0.99); c(q, 'Because your mother')
    c(q, 'Wait for her answer')
    expect(q, q.node() == 'a5_kestra_fail', 'expected failed trial')
    shot(q, 'arc_kestra_fail'); cont(q)
    expect(q, 'glade' not in ' '.join(p.locator('[data-testid=choices] button').all_inner_texts()), 'glade option should be gone')
    c(q, 'Follow the scorched line'); c(q, 'Trust what you know')
    c(q, 'Climb down through the roots'); dice(q, 0.01); c(q, 'Force it open'); cont(q)
    c(q, 'cold engine'); c(q, 'That\'s all')
    c(q, 'Make ready to launch'); c(q, 'Pull the lever')
    expect(q, q.node() == 'a5_end_stranded', 'expected stranded, got ' + str(q.node()))
    shot(q, 'arc_end_stranded')
    expect(q, q.st('s.ship.status') == 'stranded', 'ship should be stranded')
    print('B issues', list(q.issues.values()), q.errors, flush=True)
    found += [f'arcB {v["kind"]}: {v["msg"]}' for v in q.issues.values()] + [f'arcB console: {e}' for e in q.errors]

    # ---------- C: die against Kragg ----------
    q = setup(b, 'arcC'); p = q.page
    q.create('Doran Vell', 'Dwarf', 'Cleric')
    q.start_tale('The Sleeping Star')
    p.evaluate("() => { const s = window.__dbt.state(); s.redo = 0; }")
    p.evaluate("window.__dbt.jump('a5_kragg')"); time.sleep(0.5); q.idle()
    shot(q, 'arc_kragg_throne')
    c_loc = p.locator('[data-testid=choices] button.choice', has_text='Fight him.'); c_loc.first.click(); time.sleep(0.5); q.idle()
    dice(q, 0.01)
    p.evaluate("window.__dbt.strike('hero', 999)"); time.sleep(0.6); q.idle()
    for _ in range(10):
        if q.has('[data-testid=death]'): break
        if q.has('[data-testid=combat-over]'): p.locator('[data-testid=combat-over] button').first.click(); time.sleep(0.6)
        q.idle(); time.sleep(0.5)
    expect(q, q.has('[data-testid=death]'), 'death screen should appear')
    shot(q, 'arc_death')
    print('C issues', list(q.issues.values()), q.errors, flush=True)
    found += [f'arcC {v["kind"]}: {v["msg"]}' for v in q.issues.values()] + [f'arcC console: {e}' for e in q.errors]
    b.close()

print('FINDINGS', json.dumps(found, indent=1))
