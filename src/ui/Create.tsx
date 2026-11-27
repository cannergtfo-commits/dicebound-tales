import { useMemo, useState } from 'react';
import type { Ability, ClassId, Difficulty, GameState, RaceId, Scores } from '../engine/types';
import { ABILITIES } from '../engine/types';
import { ABILITY_NAME, ABILITY_SHORT, BACKGROUNDS, CLASSES, RACES, SKILL_NAME } from '../engine/srd';
import { applyRace, assignByPriority, createCharacter, fmtMod, mod, pointBuyCost, POINT_BUDGET, roll4d6, STANDARD_ARRAY, armorClass } from '../engine/rules';
import { beginCampaign } from '../engine/state';
import { DIFFICULTY } from '../engine/combat';
import { art, Tabs, useBack } from './common';
import { Die } from './Dice';
import { DmBubble } from './Overlays';
import { setDm } from './fx';
import { dmLine } from '../dm/dm';

const PORTRAITS = ['portrait_fighter', 'portrait_wizard', 'portrait_rogue', 'portrait_cleric', 'portrait_ranger', 'portrait_paladin', 'portrait_barbarian', 'portrait_bard'];
const STEPS = ['Hero', 'Ancestry', 'Class', 'Background', 'Abilities', 'Begin'];
const NAMES = ['Arwen Ashby', 'Tobin Reed', 'Mira Thorne', 'Kestrel Vale', 'Dara Fenwick', 'Rook Ember', 'Isolde Brack', 'Corin Hale'];
type Method = 'roll' | 'array' | 'point';

function say(cat: string) { const l = dmLine(cat); if (l) setDm(l.text, l.mood); }

export function Create({ onDone, onBack }: { onDone: (g: GameState) => void; onBack: () => void }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState(NAMES[Math.floor(Math.random() * NAMES.length)]);
  const [portrait, setPortrait] = useState(PORTRAITS[0]);
  const [race, setRace] = useState<RaceId>('human');
  const [cls, setCls] = useState<ClassId>('fighter');
  const [bg, setBg] = useState(BACKGROUNDS[0].id);
  const [method, setMethod] = useState<Method>('roll');
  const [rolls, setRolls] = useState<{ dice: number[]; total: number }[] | null>(null);
  const [rolling, setRolling] = useState(false);
  const [base, setBase] = useState<Scores>(() => assignByPriority(STANDARD_ARRAY, 'fighter'));
  const [swapSel, setSwapSel] = useState<Ability | null>(null);
  const [diff, setDiff] = useState<Difficulty>('normal');

  const pickClass = (c: ClassId) => {
    setCls(c);
    if (portrait === CLASSES[cls].portrait || !PORTRAITS.includes(portrait)) setPortrait(CLASSES[c].portrait);
    if (method === 'array') setBase(assignByPriority(STANDARD_ARRAY, c));
    else if (method === 'roll' && rolls) setBase(assignByPriority(rolls.map((r) => r.total), c));
    else if (method === 'point') setBase(assignByPriority([15, 15, 15, 8, 8, 8], c));
  };
  const doRoll = () => {
    const r = ABILITIES.map(() => roll4d6());
    setRolls(r); setRolling(true); setSwapSel(null);
    setTimeout(() => { setRolling(false); setBase(assignByPriority(r.map((x) => x.total), cls)); say('statsRolled'); }, 900);
  };
  const setM = (m: Method) => {
    setMethod(m); setSwapSel(null);
    if (m === 'array') setBase(assignByPriority(STANDARD_ARRAY, cls));
    if (m === 'point') setBase(assignByPriority([15, 15, 15, 8, 8, 8], cls));
    if (m === 'roll') { if (rolls) setBase(assignByPriority(rolls.map((x) => x.total), cls)); }
  };
  const tapAbility = (a: Ability) => {
    if (method === 'point') return;
    if (!swapSel) { setSwapSel(a); return; }
    if (swapSel !== a) setBase({ ...base, [swapSel]: base[a], [a]: base[swapSel] });
    setSwapSel(null);
  };
  const bump = (a: Ability, d: number) => {
    const v = base[a] + d; if (v < 8 || v > 15) return;
    const nb = { ...base, [a]: v }; if (pointBuyCost(nb) > POINT_BUDGET) return; setBase(nb);
  };
  const final = applyRace(base, race);
  const abilitiesReady = method !== 'roll' || (!!rolls && !rolling);
  const preview = useMemo(() => createCharacter({ name, race, cls, background: bg, portrait, base }), [name, race, cls, bg, portrait, base]);

  const next = () => {
    if (step === 0 && step + 1 === 1) say('creation');
    if (step < STEPS.length - 1) setStep(step + 1);
    else onDone(beginCampaign(createCharacter({ name: name.trim() || 'Nameless', race, cls, background: bg, portrait, base }), diff));
  };
  const canNext = step !== 4 || abilitiesReady;
  useBack(() => (step ? setStep(step - 1) : onBack()));

  return (
    <div className="page create" data-testid="create">
      <header className="topbar">
        <button className="icon-btn" onClick={() => (step ? setStep(step - 1) : onBack())} aria-label="Back">‹</button>
        <h2>Create your hero</h2>
        <span className="step-count">{step + 1}/{STEPS.length}</span>
      </header>
      <div className="stepper">{STEPS.map((s, i) => <button key={s} className={`stp ${i === step ? 'on' : i < step ? 'done' : ''}`} onClick={() => i < step && setStep(i)}>{s}</button>)}</div>
      <div className="scroll pad">
        <DmBubble compact />
        {step === 0 && (
          <section>
            <label className="field"><span>Name</span><input value={name} maxLength={24} onChange={(e) => setName(e.target.value)} /></label>
            <h4>Portrait</h4>
            <div className="portrait-grid">
              {PORTRAITS.map((p) => <button key={p} className={`pg ${p === portrait ? 'on' : ''}`} onClick={() => setPortrait(p)}><img src={art(p)} alt={p} /></button>)}
            </div>
          </section>
        )}
        {step === 1 && (
          <section className="cards">
            {(Object.keys(RACES) as RaceId[]).map((r) => { const d = RACES[r]; return (
              <button key={r} className={`pick ${race === r ? 'on' : ''}`} onClick={() => setRace(r)}>
                <b>{d.name}</b><span className="bonus">{Object.entries(d.bonus).map(([k, v]) => `${k.toUpperCase()} +${v}`).join(' · ')}</span>
                <small>{d.desc}</small><ul>{d.traits.map((t) => <li key={t}>{t}</li>)}</ul>
              </button>); })}
          </section>
        )}
        {step === 2 && (
          <section className="cards">
            {(Object.keys(CLASSES) as ClassId[]).map((c) => { const d = CLASSES[c]; return (
              <button key={c} className={`pick with-art ${cls === c ? 'on' : ''}`} onClick={() => pickClass(c)}>
                <img src={art(d.portrait)} alt="" />
                <div><b>{d.name}</b><span className="bonus">d{d.hitDie} HP · {d.primary.map((a) => ABILITY_SHORT[a]).join('/')}{d.caster ? ' · spellcaster' : ''}</span>
                <small>{d.desc}</small><small className="feat">Lv1: {d.features[1]?.join(', ')}</small></div>
              </button>); })}
          </section>
        )}
        {step === 3 && (
          <section className="cards">
            {BACKGROUNDS.map((b) => (
              <button key={b.id} className={`pick ${bg === b.id ? 'on' : ''}`} onClick={() => setBg(b.id)}>
                <b>{b.name}</b><span className="bonus">{b.skills.map((s) => SKILL_NAME[s]).join(' · ')} · {b.gold} gp</span><small>{b.desc}</small>
              </button>))}
          </section>
        )}
        {step === 4 && (
          <section>
            <Tabs value={method} onChange={setM} items={[{ id: 'roll', label: '🎲 Roll 4d6' }, { id: 'array', label: 'Standard' }, { id: 'point', label: 'Point Buy' }]} />
            {method === 'roll' && (
              <div className="roll-area">
                <button className="btn primary" onClick={doRoll} data-testid="roll-stats">{rolls ? 'Reroll' : 'Roll the bones'}</button>
                {rolls && (
                  <div className="roll-sets">
                    {rolls.map((r, i) => {
                      const low = r.dice.indexOf(Math.min(...r.dice));
                      return <div className="roll-set" key={i}>{r.dice.map((d, j) => <Die key={j} value={d} sides={6} size={34} spinning={rolling} dim={!rolling && j === low} />)}<b className={rolling ? 'unrevealed' : ''}>{r.total}</b></div>;
                    })}
                  </div>
                )}
                <p className="hint">Drop the lowest die of four. Values auto-assign to your class; tap two abilities to swap.</p>
              </div>
            )}
            {method === 'array' && <p className="hint">15, 14, 13, 12, 10, 8. Tap two abilities to swap.</p>}
            {method === 'point' && <p className="hint">Points left: <b>{POINT_BUDGET - pointBuyCost(base)}</b> / {POINT_BUDGET} (scores 8 to 15)</p>}
            {abilitiesReady && (
              <div className="ability-grid">
                {ABILITIES.map((a) => (
                  <div key={a} className={`ab ${swapSel === a ? 'sel' : ''} ${CLASSES[cls].primary.includes(a) ? 'primary' : ''}`} onClick={() => tapAbility(a)}>
                    <span className="ab-name">{ABILITY_SHORT[a]}</span>
                    <span className="ab-score">{final[a]}</span>
                    <span className="ab-mod">{fmtMod(mod(final[a]))}</span>
                    <small>base {base[a]}{final[a] !== base[a] ? ` +${final[a] - base[a]}` : ''}</small>
                    {method === 'point' && <span className="pb"><button onClick={(e) => { e.stopPropagation(); bump(a, -1); }}>−</button><button onClick={(e) => { e.stopPropagation(); bump(a, 1); }}>+</button></span>}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
        {step === 5 && (
          <section className="review">
            <div className="review-head">
              <img src={art(portrait)} alt="" />
              <div><h3>{name || 'Nameless'}</h3><p>{RACES[race].name} {CLASSES[cls].name} · {BACKGROUNDS.find((b) => b.id === bg)?.name}</p>
                <p className="stats-line">HP {preview.maxHp} · AC {armorClass(preview)} · {ABILITIES.map((a) => `${ABILITY_SHORT[a]} ${final[a]}`).join(' ')}</p></div>
            </div>
            <h4>Skills</h4><p className="small">{preview.skills.map((s) => SKILL_NAME[s]).join(', ')}</p>
            <h4>Difficulty</h4>
            <div className="cards">
              {(Object.keys(DIFFICULTY) as Difficulty[]).map((d) => <button key={d} className={`pick ${diff === d ? 'on' : ''}`} onClick={() => setDiff(d)}><b>{DIFFICULTY[d].name}</b><small>{DIFFICULTY[d].desc}</small></button>)}
            </div>
            <p className="hint">{ABILITY_NAME[CLASSES[cls].primary[0]]} is your key ability. Companions you meet will fight beside you.</p>
          </section>
        )}
      </div>
      <footer className="bottom-cta"><button className="btn primary wide" disabled={!canNext} onClick={next}>{step === STEPS.length - 1 ? 'Begin the tale ›' : 'Next ›'}</button></footer>
    </div>
  );
}
