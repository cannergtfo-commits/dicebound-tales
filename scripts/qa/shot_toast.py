import sys, time
sys.path.insert(0, 'scripts/qa')
from qalib import QA
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    q = QA(b, 'fix', viewport=(390, 844)); p = q.page
    q.create('Seren Vale', 'Elf', 'Ranger', 0)
    p.wait_for_selector('.dm-whisper', state='detached', timeout=40000)
    q.start_tale('Ilsavel'); time.sleep(0.9)
    p.screenshot(path='/workspace/dnd-quest-shots/qa_fix_toast_below_lyra.png')
    print('toast', p.evaluate("(() => { const t = document.querySelector('.toast'), w = document.querySelector('.dm-whisper'); return t && w ? [Math.round(w.getBoundingClientRect().bottom), Math.round(t.getBoundingClientRect().top)] : null })()"))
    b.close()
