import sys, json, random
sys.path.insert(0, 'scripts/qa')
from qalib import QA
from playwright.sync_api import sync_playwright
random.seed(1)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    q = QA(b, 'smoke')
    q.create('Bram Oakheart', 'Dwarf', 'Fighter', 1)
    q.start_tale('Gloamwood')
    e = q.play({'prefer': [('fight|attack|charge', 0.3)]})
    print(json.dumps(e)); print(json.dumps(q.report(), indent=1))
    b.close()
