"""Screenshots for v1.1.1: Lyra's fading asides (mid-dissolve) and in-story lines."""
import time, json, html
from playwright.sync_api import sync_playwright

OUT = '/workspace/dnd-quest-shots'
URL = 'file:///workspace/dnd-quest/dist/index.html'
errors = []
def shot(page, name):
    page.screenshot(path=f'{OUT}/{name}.png'); print('shot', name)
def idle(page, t=20000):
    page.wait_for_function("() => !document.querySelector('.app.fx-busy')", timeout=t)
def nxt(page): page.get_by_role('button', name='Next ›').click(); time.sleep(0.3)
def create(page, name, race, cls):
    page.get_by_role('button', name='New Hero').click() if page.locator('[data-testid=create]').count() == 0 else None
    page.wait_for_selector('[data-testid=create]')
    page.fill('input', name); nxt(page)
    page.locator('.pick', has_text=race).click(); nxt(page)
    page.locator('.pick', has_text=cls).click(); nxt(page); nxt(page)
    page.click('[data-testid=roll-stats]'); time.sleep(1.6); nxt(page)
    page.get_by_role('button', name='Begin the tale ›').click()
    page.wait_for_selector('[data-testid=hub]'); time.sleep(0.4)
def whisper_text(page): return page.locator('.dm-whisper .dm-text > span').inner_text()

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    ctx = b.new_context(viewport={'width': 412, 'height': 892}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.on('console', lambda m: m.type == 'error' and errors.append(m.text))
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL); page.evaluate('localStorage.clear()'); page.reload()
    page.wait_for_selector('[data-testid=title]'); time.sleep(0.6)
    create(page, 'Seren Vale', 'Elf', 'Ranger')
    # wait for the hub aside to fade completely on its own
    page.wait_for_selector('.dm-whisper', timeout=8000)
    t0 = time.time(); page.wait_for_selector('.dm-whisper', state='detached', timeout=40000)
    print('hub asides (queued) cleared after %.1fs' % (time.time() - t0))
    shot(page, '80_hub_aside_gone')
    # start the 4th tale (Ilsavel)
    page.click('[data-testid=go-tales]'); page.wait_for_selector('[data-testid=select]'); time.sleep(0.4)
    page.locator('.adv-card', has_text='Ilsavel').first.get_by_role('button').last.click()
    page.wait_for_selector('[data-testid=play]')
    page.wait_for_selector('.dm-whisper.in', timeout=8000); time.sleep(0.6)
    print('ilsavel aside:', whisper_text(page))
    shot(page, '81_aside_showing')
    page.wait_for_selector('.dm-whisper.out', timeout=8000); time.sleep(0.18)
    shot(page, '82_aside_mid_fade')
    time.sleep(0.35)
    shot(page, '83_aside_late_fade')
    page.wait_for_selector('.dm-whisper', state='detached', timeout=30000)
    idle(page)
    shot(page, '84_story_text_stays')
    # input is never blocked: choose while an aside is up
    page.evaluate("window.__dbt.jump('a4_market_incident')")
    page.wait_for_selector('[data-testid=combat]')
    page.wait_for_selector('.dm-whisper', timeout=8000); time.sleep(0.5)
    print('combat aside:', whisper_text(page))
    shot(page, '85_combat_aside')
    # tap dismisses early
    bb = page.locator('.dm-whisper').bounding_box()
    page.mouse.click(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2); time.sleep(0.3)
    print('after tap phase:', page.locator('.dm-whisper').get_attribute('class') if page.locator('.dm-whisper').count() else 'gone')
    shot(page, '86_tap_dismiss_fading')
    page.wait_for_selector('.dm-whisper', state='detached', timeout=30000)
    idle(page)
    # Log -> Lyra tab
    page.get_by_role('button', name='Log').click(); time.sleep(0.4)
    page.get_by_role('button', name='Lyra').click(); time.sleep(0.4)
    shot(page, '87_log_lyra_tab')
    # reduced motion
    ctx2 = b.new_context(viewport={'width': 412, 'height': 892}, device_scale_factor=2, is_mobile=True, has_touch=True, reduced_motion='reduce')
    p2 = ctx2.new_page(); p2.goto(URL); p2.evaluate('localStorage.clear()'); p2.reload(); p2.wait_for_selector('[data-testid=title]')
    p2.wait_for_selector('.dm-whisper', timeout=8000)
    anim = p2.evaluate("getComputedStyle(document.querySelector('.dm-whisper')).animationName")
    print('reduced-motion animation:', anim)
    # before/after comparison card
    old = json.load(open('/tmp/persona.lyra.v110.json'))['lines']; new = json.load(open('src/dm/persona.lyra.json'))['lines']
    # final state of the 1.1.1 wording: which categories kept the new in-story lines, which went back to the 1.1.0 originals
    import subprocess, re
    old = json.loads(subprocess.check_output(['git', 'show', '3a446da:src/dm/persona.lyra.json']))['lines']
    new = json.load(open('src/dm/persona.lyra.json'))['lines']
    fill = lambda t: t.replace('{foe}', 'the skeleton').replace('{name}', 'Seren')
    def find(ls, *words):
        return next((l['text'] for l in ls if any(w in l['text'].lower() for w in words)), ls[0]['text'])
    sniv = re.search(r"lyra: '(you dropped a mountain[^']*)'", ''.join(open(f).read() for f in __import__('glob').glob('src/stories/ilsavel/*.ts')))
    snivt = sniv.group(1) if sniv else '(scripted line)'
    rows_data = [
        ('combatStart', find(old['combatStart'], 'initiative'), new['combatStart'][0]['text'], True),
        ('combatStart (undead foe)', find(old['combatStart'], 'initiative'), new['combatStart@undead'][0]['text'], True),
        ('stealth success', find(old['checkSuccess'], 'seven out of ten'), new['checkSuccess@stealth'][0]['text'], True),
        ('crit', find(old['crit'], 'twenty'), find(new['crit'], 'twenty'), False),
        ('redoUsed', find(old['redoUsed'], 'rewind'), find(new['redoUsed'], 'rewind'), False),
        ('statsRolled', find(old['statsRolled'], 'rolls'), find(new['statsRolled'], 'rolls'), False),
        ('greeting', find(old['greeting'], 'dm'), find(new['greeting'], 'dm'), False),
        ('heroDeath', find(old['heroDeath'], 'die rolls'), find(new['heroDeath'], 'die rolls'), False),
        ('Ilsavel scripted', snivt, snivt, False),
    ]
    rows = ''
    for cat, before, final, kept in rows_data:
        badge = '<span class=k>NEW kept</span>' if kept else '<span class=r>original restored</span>'
        rows += f"<tr><td class=c>{html.escape(cat)}<br>{badge}</td><td class=o>{html.escape(fill(before))}</td><td class={'n' if kept else 'same'}>{html.escape(fill(final))}</td></tr>"
    page.set_content(f"""<html><body style="margin:0;background:#15111b;color:#ece4d2;font:14px/1.45 Georgia,serif;padding:18px">
    <h2 style="color:#d9a74a;margin:0 0 4px">Lyra's lines in 1.1.1 (final)</h2>
    <div style="color:#a99d8a;margin:0 0 10px;font-size:13px">New in-story wording kept only for combat start and stealth success. Every other line is back to the 1.1.0 original.</div>
    <style>table{{border-collapse:collapse;width:100%}}td{{border-top:1px solid #3a3046;padding:8px;vertical-align:top}}.c{{color:#a99d8a;font:12px monospace;width:150px}}.o{{color:#d8cdb8;width:40%}}.n{{color:#c9a8ff;font-style:italic}}.same{{color:#d8cdb8}}th{{text-align:left;color:#a99d8a;font-weight:normal}}.k{{display:inline-block;margin-top:4px;padding:1px 6px;border-radius:6px;background:#3d2c5c;color:#c9a8ff}}.r{{display:inline-block;margin-top:4px;padding:1px 6px;border-radius:6px;background:#3b3324;color:#d9a74a}}</style>
    <table><tr><th>moment</th><th>1.1.0 (before)</th><th>1.1.1 (final)</th></tr>{rows}</table></body></html>""")
    page.set_viewport_size({'width': 900, 'height': 1000}); time.sleep(0.3)
    page.screenshot(path=f'{OUT}/88_lines_before_after.png', full_page=True); print('shot 88_lines_before_after')
    print('errors:', errors)
    b.close()
