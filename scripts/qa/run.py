"""Run one QA play spec: python3 scripts/qa/run.py <spec>. Writes /tmp/qa/<spec>.json"""
import sys, json, random, time, os
sys.path.insert(0, 'scripts/qa')
from qalib import QA
from playwright.sync_api import sync_playwright
os.makedirs('/tmp/qa', exist_ok=True)
spec = sys.argv[1]
random.seed(hash(spec) % 1000)
FIGHT = [('attack|charge|fight|draw|kill|strike|storm|ambush', 1.0)]
TALK = [('persuad|talk|parley|negotiat|reason|bargain|convince|truth|offer|council|queen|court|petition|plead|diplom|peace', 1.2)]
SNEAK = [('sneak|stealth|hide|shadow|quiet|creep|slip|disguise|night|climb|steal|follow|scout', 1.2)]
SLOW = [('wait|rest|explore|wander|browse|shop|look around|visit|gala|dance|tavern|market|ask around|later|another day|investigate', 1.0)]
COMP = [('join|recruit|hire|come with|travel with|ally|help (him|her|them)', 0.6)]
RUNS = {
  'r1_human_fighter': dict(hero=('Corin Ashdown', 'Human', 'Fighter', 0), tales=['Gloamwood', 'Red Claw', 'Drakenspire'], prefer=FIGHT + COMP),
  'r2_elf_wizard_small': dict(hero=('Ilyria Moonquill', 'Elf', 'Wizard', 2), tales=['Red Claw'], prefer=TALK + COMP, viewport=(360, 640), upload='/tmp/qa_portrait.jpg', spell_rate=0.7),
  'r3_halfling_rogue_stealth': dict(hero=('Pip Tumbleburr', 'Halfling', 'Rogue', 3), tales=['Ilsavel'], prefer=SNEAK + COMP),
  'r4_dragonborn_paladin_fight': dict(hero=('Vorrak Emberscale', 'Dragonborn', 'Paladin', 1), tales=['Ilsavel'], prefer=FIGHT),
  'r5_tiefling_bard_politics': dict(hero=('Sable Verity', 'Tiefling', 'Bard', 4), tales=['Ilsavel'], prefer=TALK + COMP, spell_rate=0.5),
  'r6_dwarf_cleric_late': dict(hero=('Hilda Stonebrew', 'Dwarf', 'Cleric', 5), tales=['Ilsavel'], prefer=SLOW, spell_rate=0.5),
  'r7_halforc_barbarian': dict(hero=('Grusk Ironhide', 'Half-Orc', 'Barbarian', 6), tales=['Drakenspire', 'Gloamwood'], prefer=FIGHT + COMP),
  'r8_elf_ranger_normal': dict(hero=('Taren Windfall', 'Elf', 'Ranger', 7), tales=['Gloamwood', 'Ilsavel'], prefer=COMP + SNEAK, fast=False),
  'r10_human_rogue_timeout': dict(hero=('Wren Halloway', 'Human', 'Rogue', 1), tales=['Ilsavel'], prefer=[('day\\)|\\(1 day|rest|wait|wander|market|archive|temple|library|tavern', 2.0), ('Endgame|Make your move', -6.0)]),
  'r11_halfling_bard_companions': dict(hero=('Tamsin Reedwhistle', 'Halfling', 'Bard', 2), tales=['Gloamwood', 'Ilsavel'], prefer=[('joins|come with me|walk with us|come along', 3.0), ('persuad|talk|calm|truth', 0.8)], spell_rate=0.5),
  'r12_elf_ranger_quiet_verify': dict(hero=('Taren Windfall', 'Elf', 'Ranger', 7), tales=['Gloamwood'], prefer=[('sneak|stealth|listen|insight|walk with us|come with me|another way|free tam', 2.0)]),
  'r13_human_wizard_drakenspire_verify': dict(hero=('Odile Fenwick', 'Human', 'Wizard', 0), tales=['Drakenspire'], prefer=[('fight|attack|storm|charge', 1.0), ('join|come with|travel with', 1.5)], spell_rate=0.7),
  'r14_dwarf_paladin_redclaw_good': dict(hero=('Brenna Ironvow', 'Dwarf', 'Paladin', 1), tales=['Red Claw'], prefer=[('joins|come with|with us|together|spare|free them|release|ask questions|scout|scan|careful|quiet', 2.0), ('loud|bold|let them come|storm', -3.0), ('persuad|parley|truth|peace|talk', 1.0)]),
  'r15_human_cleric_drakenspire_good': dict(hero=('Aldric Dawnmere', 'Human', 'Cleric', 4), tales=['Drakenspire'], prefer=[('joins|come with|travel with|listen to the bard|thessaly', 2.0), ('persuad|talk|parley|truce|peace|pact|reason|truth|return the egg|egg', 1.5), ('Fight\\.|Attack!|Storm', -1.0)], spell_rate=0.5),
}
r = RUNS[spec]
res = {'spec': spec, 'hero': r['hero'], 'runs': []}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    q = QA(b, spec, viewport=r.get('viewport', (390, 844)), fast=r.get('fast', True))
    try:
        q.create(*r['hero'], upload=r.get('upload'))
        if r.get('upload'): q.shot('hub_custom_portrait'); res['portrait'] = q.st('s.hero.portrait.slice(0,30)')
        for t in r['tales']:
            q.start_tale(t)
            e = q.play({'prefer': r['prefer'], 'spell_rate': r.get('spell_rate', 0.3), 'redo_deaths': 2})
            e['tale'] = t; e['path'] = q.path[-60:]; e['companions'] = (q.st('JSON.stringify(s.companions)') or '')[:300]
            res['runs'].append(e)
            if e['ending'].startswith('DIED') or e['ending'] in ('SOFTLOCK', 'DEAD END', 'TOO LONG'): break
            q.shot('ending_' + t.replace(' ', ''))
            q.back_from_ending()
            # reload mid-campaign and continue from the title
            q.page.reload(); q.page.wait_for_selector('[data-testid=title]'); q.page.get_by_role('button', name='Continue').click(); q.page.wait_for_selector('[data-testid=hub]', timeout=8000)
            if q.st('s.pendingLevels'): q.log('pending levels at hub', q.st('s.pendingLevels'))
    except Exception as ex:
        import traceback; traceback.print_exc(); q.issue('script', 'runner exception: ' + str(ex)[:300]); res['exception'] = str(ex)[:500]
    res.update(q.report()); res['events'] = q.events[-200:]
    json.dump(res, open(f'/tmp/qa/{spec}.json', 'w'), indent=1)
    b.close()
