"""Screenshots for custom portrait upload (all local)."""
import sys, time, json, os
from PIL import Image
from playwright.sync_api import sync_playwright

OUT = '/workspace/dnd-quest-shots'
URL = 'file:///workspace/dnd-quest/dist/index.html'
FIX = '/tmp/dbt-portrait-fixtures'
os.makedirs(FIX, exist_ok=True)
src = Image.open('/workspace/dnd-quest/art-src/npc_seraphine.jpg').convert('RGB')
w, h = src.size
land = Image.new('RGB', (int(h * 1.6), h), (40, 32, 28)); land.paste(src, ((land.width - w) // 2, 0))
GOOD = f'{FIX}/my_portrait.jpg'; land.save(GOOD, quality=90)
BIG = f'{FIX}/huge_photo.png'; Image.frombytes('RGB', (1800, 1800), os.urandom(1800 * 1800 * 3)).save(BIG)
print('fixtures', os.path.getsize(GOOD), os.path.getsize(BIG))

errors = []
def shot(page, name):
    page.screenshot(path=f'{OUT}/{name}.png'); print('shot', name)
def idle(page, t=20000):
    page.wait_for_function("() => !document.querySelector('.app.fx-busy')", timeout=t)
def nxt(page): page.get_by_role('button', name='Next ›').click(); time.sleep(0.3)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    ctx = b.new_context(viewport={'width': 412, 'height': 892}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.on('console', lambda m: m.type == 'error' and errors.append(m.text))
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL); page.evaluate('localStorage.clear()'); page.reload()
    page.wait_for_selector('[data-testid=title]'); time.sleep(0.6)
    page.get_by_role('button', name='New Hero').click(); page.wait_for_selector('[data-testid=create]')
    page.fill('input', 'Seren Valewood'); time.sleep(0.5)
    shot(page, '81_portrait_upload_tile')
    page.set_input_files('[data-testid=portrait-file]', BIG)
    page.wait_for_selector('[data-testid=upload-error]'); time.sleep(0.4)
    shot(page, '82_portrait_too_big_error')
    page.set_input_files('[data-testid=portrait-file]', GOOD)
    page.wait_for_selector('[data-testid=portrait-preview]'); time.sleep(0.6)
    shot(page, '83_portrait_preview_crop')
    kb = page.evaluate("document.querySelector('.pp-square').src.length")
    print('stored data URL chars:', kb)
    page.click('[data-testid=portrait-use]'); time.sleep(0.5)
    shot(page, '84_portrait_custom_selected')
    nxt(page)
    page.locator('.pick', has_text='Elf (High)').click(); nxt(page)
    page.locator('.pick', has_text='Paladin').click(); nxt(page); nxt(page)
    page.click('[data-testid=roll-stats]'); time.sleep(1.6); nxt(page)
    time.sleep(0.4); shot(page, '85_create_review_custom_portrait')
    page.get_by_role('button', name='Begin the tale ›').click()
    page.wait_for_selector('[data-testid=hub]'); time.sleep(1.2)
    shot(page, '86_hub_custom_portrait')
    page.get_by_label('Edit hero').click(); page.wait_for_selector('[data-testid=edit-hero]'); time.sleep(0.4)
    shot(page, '87_edit_hero_custom_tile')
    page.get_by_label('Close').click(); time.sleep(0.3)
    page.reload(); page.wait_for_selector('[data-testid=title]'); time.sleep(1.0)
    shot(page, '88_title_custom_portrait_after_reload')
    page.get_by_role('button', name='Continue').click(); page.wait_for_selector('[data-testid=hub]')
    page.click('[data-testid=go-tales]'); page.wait_for_selector('[data-testid=select]')
    page.locator('.adv-card').first.get_by_role('button').last.click()
    page.wait_for_selector('[data-testid=play]'); idle(page); time.sleep(2.0)
    page.evaluate("window.__dbt.jump('a1_slime_fight')"); page.wait_for_selector('[data-testid=combat]'); idle(page); time.sleep(0.8)
    shot(page, '89_combat_custom_portrait')
    page.get_by_role('button', name='Sheet').click(); time.sleep(0.6)
    shot(page, '90_sheet_custom_portrait')
    page.get_by_label('Close').click(); time.sleep(0.2)
    page.evaluate("(() => { const s = window.__dbt.state(); s.redo = 0; window.__dbt.refresh(); })()")
    page.evaluate("window.__dbt.kill('Slain by Gloam Slime')"); page.wait_for_selector('[data-testid=death]'); idle(page); time.sleep(3.0)
    shot(page, '91_death_custom_portrait')
    page.click('[data-testid=accept-fate]'); page.click('[data-testid=fate-yes]'); page.wait_for_selector('[data-testid=create]')
    page.get_by_label('Back').first.click(); page.wait_for_selector('[data-testid=title]'); time.sleep(0.5)
    page.click('[data-testid=title-fallen]'); page.wait_for_selector('[data-testid=fallen]'); time.sleep(0.8)
    shot(page, '92_hall_custom_portrait')
    b.close()
print('console errors:', json.dumps(errors, indent=1))
sys.exit(1 if errors else 0)
