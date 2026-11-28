"""QA autoplayer for Dicebound Tales: drives the real built UI like a player and records problems."""
import time, json, random, re, os
OUT = '/workspace/dnd-quest-shots'
URL = 'file:///workspace/dnd-quest/dist/index.html'

CHECK_JS = r"""() => {
  const out = [];
  const txt = document.body.innerText;
  const m = txt.match(/\{[a-zA-Z_]+\}|\bundefined\b|\bNaN\b|\[object [A-Za-z]+\]|\bnull\b/);
  if (m) out.push(['text', 'suspicious text: ' + m[0] + ' … ' + txt.slice(Math.max(0, m.index - 60), m.index + 60).replace(/\s+/g, ' ')]);
  if (document.documentElement.scrollWidth > innerWidth + 2) out.push(['overflow', 'page wider than viewport: ' + document.documentElement.scrollWidth]);
  for (const el of document.querySelectorAll('button, h1, h2, h3, .choice-text, .choice-tag, .chip, .gold, .adv-title, .unit *, .stat, .ab *')) {
    const r = el.getBoundingClientRect(); if (!r.width) continue;
    if (el.scrollWidth > el.clientWidth + 3 && getComputedStyle(el).overflow !== 'visible') out.push(['clip', 'clipped text in <' + el.tagName.toLowerCase() + ' class=' + el.className + '>: ' + (el.innerText || '').slice(0, 60)]);
    if (r.right > innerWidth + 2 && el.offsetParent) out.push(['offscreen', 'element past right edge: ' + el.tagName.toLowerCase() + '.' + el.className + ' "' + (el.innerText || '').slice(0, 40) + '" right=' + Math.round(r.right)]);
  }
  for (const img of document.images) if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) out.push(['img', 'broken image: ' + img.getAttribute('src')]);
  const w = document.querySelector('.dm-whisper'), t = document.querySelector('.toast');
  if (w && t) { const a = w.getBoundingClientRect(), b = t.getBoundingClientRect(); if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom && getComputedStyle(t).opacity > 0.3) out.push(['overlap', 'toast overlaps Lyra aside: ' + t.innerText.slice(0, 40)]); }
  return out;
}"""

class QA:
    def __init__(self, browser, name, viewport=(390, 844), fast=True, seed_storage=None, reduced=False, url=URL):
        self.name = name
        self.ctx = browser.new_context(viewport={'width': viewport[0], 'height': viewport[1]}, device_scale_factor=2, is_mobile=True, has_touch=True, reduced_motion='reduce' if reduced else 'no-preference')
        self.page = self.ctx.new_page()
        self.errors, self.issues, self.events = [], {}, []
        self.page.on('console', lambda m: m.type == 'error' and self.errors.append(m.text))
        self.page.on('pageerror', lambda e: self.errors.append('PAGEERROR ' + str(e)))
        self.page.goto(url)
        self.page.evaluate('localStorage.clear()')
        if fast: self.page.evaluate("localStorage.setItem('dicebound.settings', JSON.stringify({fxSpeed:'fast', shake:false}))")
        if seed_storage:
            self.page.evaluate("(d) => { for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v); }", seed_storage)
        self.page.reload(); self.page.wait_for_selector('[data-testid=title]', timeout=15000)
        self.shots = 0

    # ---------- helpers ----------
    def log(self, *a):
        s = ' '.join(str(x) for x in a); self.events.append(s); print(f'[{self.name}]', s, flush=True)
    def issue(self, kind, msg, shot=True):
        key = (kind, msg[:120])
        if key in self.issues: return
        path = None
        if shot and self.shots < 12:
            self.shots += 1; path = f'{OUT}/qa_{self.name}_{self.shots}_{kind}.png'
            try: self.page.screenshot(path=path)
            except Exception: path = None
        self.issues[key] = {'kind': kind, 'msg': msg, 'shot': path, 'node': self.node()}
        self.log('ISSUE', kind, msg, path or '')
    def shot(self, label):
        p = f'{OUT}/qa_{self.name}_{label}.png'; self.page.screenshot(path=p); return p
    def st(self, js='s'):
        return self.page.evaluate("(() => { const s = window.__dbt && window.__dbt.state(); if (!s) return null; return " + js + "; })()")
    def node(self):
        try: return self.st('s.node')
        except Exception: return None
    def idle(self, t=30000):
        try: self.page.wait_for_function("() => !document.querySelector('.app.fx-busy')", timeout=t)
        except Exception: self.issue('softlock', 'FX stayed busy for %ds' % (t // 1000))
    def check(self):
        try:
            res = self.page.evaluate(CHECK_JS)
            if any(k == 'overlap' for k, _ in res):  # ignore the brief slide while a toast moves below a new aside
                time.sleep(0.6); again = {k for k, _ in self.page.evaluate(CHECK_JS)}
                res = [(k, m) for k, m in res if k != 'overlap' or 'overlap' in again]
            for k, m in res: self.issue(k, m)
        except Exception as e: self.log('check failed', e)
    def has(self, sel): return self.page.locator(sel).count() > 0
    def click_text(self, text, sel='button'):
        self.page.locator(sel, has_text=text).first.click()

    # ---------- flows ----------
    def create(self, name, race, cls, bg_index=0, upload=None, roll=True):
        p = self.page
        if not self.has('[data-testid=create]'):
            p.get_by_role('button', name='New Hero').click()
        p.wait_for_selector('[data-testid=create]')
        p.locator('.field input').first.fill(name)
        if upload:
            p.click('[data-testid=upload-portrait]') if self.has('[data-testid=upload-portrait]') else None
            p.set_input_files('[data-testid=portrait-file]', upload); time.sleep(1.2)
            if self.has('[data-testid=upload-error]'): self.issue('portrait', 'upload error: ' + p.inner_text('[data-testid=upload-error]'))
            if self.has('[data-testid=portrait-use]'): p.click('[data-testid=portrait-use]'); time.sleep(0.4)
        nxt = lambda: (p.get_by_role('button', name='Next ›').click(), time.sleep(0.25))
        nxt()
        p.locator('.pick', has_text=race).first.click(); nxt()
        p.locator('.pick', has_text=cls).first.click(); nxt()
        picks = p.locator('.pick'); picks.nth(bg_index % max(1, picks.count())).click(); nxt()
        if roll: p.click('[data-testid=roll-stats]'); time.sleep(1.8)
        self.check()
        nxt()
        self.check()
        p.get_by_role('button', name='Begin the tale ›').click()
        p.wait_for_selector('[data-testid=hub]', timeout=10000); time.sleep(0.5)
        self.log('created', name, race, cls, 'lvl', self.st('s.hero.level'))

    def to_hub(self):
        p = self.page
        for _ in range(5):
            if self.has('[data-testid=hub]'): return
            if self.has('[aria-label=Back]'): p.locator('[aria-label=Back]').first.click(); time.sleep(0.3)
        p.wait_for_selector('[data-testid=hub]', timeout=5000)

    def start_tale(self, title):
        self.to_hub(); p = self.page
        p.click('[data-testid=go-tales]'); p.wait_for_selector('[data-testid=select]'); time.sleep(0.3)
        p.locator('.adv-card', has_text=title).first.get_by_role('button').last.click()
        p.wait_for_selector('[data-testid=play]'); self.idle()
        self.log('start tale', title, 'lvl', self.st('s.hero.level'), 'hp', self.st('s.hero.hp'))

    def level_up(self):
        p = self.page
        for _ in range(12):
            if not self.has('[data-testid=levelup]'): return
            grid = p.locator('[data-testid=levelup] .ab')
            if grid.count():
                order = sorted(range(grid.count()), key=lambda i: -int(re.sub(r'\D', '', grid.nth(i).locator('.ab-score').inner_text() or '0')))
                [grid.nth(i).click() for i in order if int(re.sub(r'\D', '', grid.nth(i).locator('.ab-score').inner_text() or '0')) < 20][:2]
            btn = p.locator('[data-testid=levelup] button', has_text='Take average')
            if btn.count() and btn.is_enabled(): (btn if random.random() < 0.6 else p.locator('[data-testid=levelup] button', has_text='Roll')).first.click(); time.sleep(1.2)
            self.check()
            nb = p.locator('[data-testid=levelup] button', has_text=re.compile('Onward|Next level'))
            if nb.count(): nb.first.click(); time.sleep(0.4)
        self.log('level now', self.st('s.hero.level'))

    def combat_turn(self, cfg):
        p = self.page
        if self.has('[data-testid=combat-over]'):
            self.combat_end = self.page.inner_text('[data-testid=combat-over]')[:60]
            b = p.locator('[data-testid=combat-over] button'); 
            if b.is_enabled(): b.click(); time.sleep(0.3)
            return 'over'
        banner = p.locator('.turn-banner').inner_text() if self.has('.turn-banner') else ''
        if 'Your turn' not in banner: return 'wait'
        if not self.has('[data-testid=attack-btn]'):
            p.locator('[data-testid=actions] button', has_text='Attack').first.click(); time.sleep(0.15)
        atk = p.locator('[data-testid=attack-btn]')
        if not atk.count(): return 'wait'
        hp, mx = self.st('s.hero.hp'), self.st('s.hero.maxHp')
        tabs = p.locator('[data-testid=actions] .tabs button, [data-testid=actions] [role=tab]')
        def tab(name):
            t = p.locator('[data-testid=actions] button', has_text=name).first
            if t.count() and t.is_enabled(): t.click(); time.sleep(0.15); return True
            return False
        # heal when low
        if hp < mx * 0.35 and tab('Items'):
            pot = p.locator('[data-testid=actions] .act:enabled', has_text=re.compile('Potion|Healing', re.I))
            if pot.count(): self.log('drinks potion at', hp, '/', mx); self.used_potion = True; pot.first.click(); return 'acted'
            if tab('Spells'):
                h = p.locator('[data-testid=actions] .act:enabled', has_text=re.compile('Cure|Healing Word|Heal', re.I))
                if h.count(): h.first.click(); return 'acted'
            tab('Attack')
        r = random.random()
        if r < cfg.get('spell_rate', 0.35) and tab('Spells'):
            acts = p.locator('[data-testid=actions] .act:enabled')
            n = acts.count()
            if n: acts.nth(random.randrange(n)).click(); return 'acted'
            tab('Attack')
        if r > 0.85 and tab('Skills'):
            acts = p.locator('[data-testid=actions] .act:enabled')
            if acts.count(): acts.first.click(); return 'acted'
            tab('Attack')
        tab('Attack')
        # pick weakest living foe
        foes = p.locator('.unit.enemy:not(.dead):enabled')
        if foes.count() > 1 and random.random() < 0.5: foes.nth(random.randrange(foes.count())).click(); time.sleep(0.1)
        atk = p.locator('[data-testid=attack-btn]')
        if atk.is_enabled(): atk.click(); return 'acted'
        tab('…')
        eb = p.locator('[data-testid=actions] .act', has_text='End turn')
        if eb.count() and eb.first.is_enabled(): eb.first.click(); return 'acted'
        return 'wait'

    def choose(self, cfg, visits):
        p = self.page
        ch = p.locator('[data-testid=choices] .choice:not(.locked):not(.rest)')
        n = ch.count()
        if not n:
            rest = p.locator('[data-testid=choices] .choice.rest')
            if rest.count() and rest.is_enabled(): rest.click(); return True
            return False
        labels = [ch.nth(i).inner_text().replace('\n', ' ') for i in range(n)]
        node = self.node()
        hp, mx = self.st('s.hero.hp'), self.st('s.hero.maxHp')
        rest = p.locator('[data-testid=choices] .choice.rest')
        if rest.count() and rest.is_enabled() and hp < mx * 0.5 and random.random() < 0.8:
            self.log('camps at', hp, '/', mx); rest.click(); return True
        scores = []
        for i, l in enumerate(labels):
            s = random.random()
            for pat, w in cfg.get('prefer', []):
                if re.search(pat, l, re.I): s += w
            s -= 3 * visits.get((node, i), 0)
            scores.append(s)
        i = max(range(n), key=lambda k: scores[k])
        visits[(node, i)] = visits.get((node, i), 0) + 1
        self.path.append((node, labels[i][:70]))
        before = (node, self.st('JSON.stringify([s.gold, s.hero.xp, s.hero.hp, s.inventory.length, s.flags])'))
        ch.nth(i).click()
        self.last_choice = (before, labels[i])
        return True

    def play(self, cfg, max_steps=900):
        """Play the current adventure to an ending. Returns ending dict or None."""
        p = self.page; visits = {}; self.path = []; stuck = 0; last_sig = None; self.combat_end = None
        fights = 0; deaths = 0
        for step in range(max_steps):
            self.idle()
            if self.has('[data-testid=levelup]'): self.level_up(); continue
            if self.has('[data-testid=death]'):
                deaths += 1
                self.check()
                self.log('DEATH at', self.node(), 'redo left', self.st('s.redo'))
                if deaths <= cfg.get('redo_deaths', 2) and self.has('[data-testid=death-redo]') and p.locator('[data-testid=death-redo]').is_enabled():
                    p.click('[data-testid=death-redo]'); time.sleep(0.5); self.idle(); continue
                p.click('[data-testid=accept-fate]'); p.click('[data-testid=fate-yes]'); time.sleep(0.8)
                return {'ending': 'DIED (permadeath)', 'node': self.node(), 'deaths': deaths}
            if self.has('[data-testid=ending]'):
                self.check()
                e = {'ending': p.inner_text('[data-testid=ending] h2'), 'tone': p.inner_text('[data-testid=ending] .ending-tone'), 'node': self.node(), 'steps': step, 'deaths': deaths,
                     'level': self.st('s.hero.level'), 'gold': self.st('s.gold'), 'fights': fights}
                self.log('ENDING', e)
                return e
            if self.has('[data-testid=combat]'):
                r = self.combat_turn(cfg)
                if r == 'over': fights += 1; self.log('fight over:', (self.combat_end or '').replace('\n', ' '), 'hp', self.st('s.hero.hp'), '/', self.st('s.hero.maxHp'))
                sig = ('combat', self.st('JSON.stringify([s.combat && s.combat.round, s.combat && s.combat.turn, s.hero.hp, s.combat && s.combat.units.map(u=>u.hp)])'))
            elif self.has('[data-testid=choices]'):
                time.sleep(0.05)
                if step % 3 == 0: self.check()
                if not self.choose(cfg, visits):
                    self.issue('deadend', 'no usable choice at node %s' % self.node())
                    return {'ending': 'DEAD END', 'node': self.node()}
                time.sleep(0.1); self.idle()
                b, label = self.last_choice
                if self.has('[data-testid=choices]') and not self.has('[data-testid=combat]') and self.node() == b[0] and self.st('JSON.stringify([s.gold, s.hero.xp, s.hero.hp, s.inventory.length, s.flags])') == b[1]:
                    self.noops = getattr(self, 'noops', {}); self.noops[(b[0], label)] = self.noops.get((b[0], label), 0) + 1
                sig = ('story', self.node(), len(self.path))
            elif self.has('[data-testid=hub]') or self.has('[data-testid=missions]'):
                return {'ending': 'RETURNED TO HUB', 'node': self.node()}
            else:
                sig = ('other', p.url)
                time.sleep(0.3)
            stuck = stuck + 1 if sig == last_sig else 0
            last_sig = sig
            if stuck > 40:
                self.issue('softlock', 'no progress for 40 iterations at %s' % (sig,))
                return {'ending': 'SOFTLOCK', 'node': self.node()}
        self.issue('long', 'tale did not end within %d steps' % max_steps)
        return {'ending': 'TOO LONG', 'node': self.node()}

    def back_from_ending(self):
        self.page.locator('[data-testid=ending] .btn.primary').click(); time.sleep(0.6)

    def report(self):
        return {'name': self.name, 'errors': sorted(set(self.errors)), 'issues': list(self.issues.values()), 'noops': {f'{k[0]} :: {k[1]}': v for k, v in getattr(self, 'noops', {}).items()}}
