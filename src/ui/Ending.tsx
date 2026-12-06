import type { GameState, StoryNode } from '../engine/types';
import { companionsSummary } from '../engine/story';
import { adventure } from '../engine/story';
import { shipLines } from '../engine/ship';

const WORLD: Record<string, Record<string, [string, string]>> = {
  gloamwood: { healed: ['🌿', 'The Gloamwood is healed'], bound: ['⛓', 'The Gloamwood is bound by a bargain'], wild: ['🌑', 'The Gloamwood is still hungry'], burned: ['🔥', 'The Gloamwood burned'] },
  emberhollow: { safe: ['🏡', 'Emberhollow stands safe'], burned: ['🔥', 'Emberhollow was burned'], fearful: ['🕯', 'Emberhollow lives in fear'] },
  grimfang: { peace: ['🕊', 'Grimfang at peace'], broken: ['⚔', 'Grimfang Hold broken'], yours: ['👑', 'You rule Grimfang'], rampant: ['🐺', 'Grimfang raids unchecked'] },
  stonehorn: { allied: ['🐂', 'Stonehorn herd allied'], hostile: ['🐂', 'Stonehorn herd hostile'] },
  dragon: { ally: ['🐉', 'Cindermaw is an ally'], truce: ['🐉', 'Truce with Cindermaw'], slain: ['🗡', 'Cindermaw slain'], tribute: ['💰', 'Tribute paid to Cindermaw'], leashed: ['⛓', 'Cindermaw leashed'], raging: ['🔥', 'Cindermaw rages on'] },
  ilsavel: { saved: ['🌊', 'Ilsavel saved in silence'], redeemed: ['🕯', 'Ilsavel saved; its lord redeemed'], justice: ['⚖', 'Ilsavel saved by stern justice'], defended: ['🛡', 'Ilsavel held its gates'], puppet: ['🎭', 'A goblin rules Ilsavel'], burned: ['🔥', 'Ilsavel was sacked'], exiled: ['⛓', 'You are exiled from Ilsavel'], fallen: ['💀', 'You fell in Ilsavel'] },
  ship: { launched: ['🚀', 'The Lantern flies'], stranded: ['🌲', 'The Lantern sleeps in the Hushwood'], lost: ['🔥', 'The Lantern was lost'] },
  ysolde: { alive: ['✨', 'Ysolde Thornvale lives, somewhere among the stars'] },
  planet_veridane: { visited: ['🪐', 'You have set foot on Veridane'] },
  planet_korrath: { visited: ['🌊', 'You have sailed Korrath Deep'] },
  planet_ember: { visited: ['🌋', 'You have seen the Ember Reach'] },
  planet_hollowmere: { visited: ['❄', 'You have walked on Hollowmere'] },
  morvaine: { imprisoned: ['🔒', 'Morvaine imprisoned'], redeemed: ['🕯', 'Morvaine tends the graves'], executed: ['⚖', 'Morvaine executed'], fled: ['🌫', 'Morvaine vanished'], regent: ['👑', 'Morvaine rules as regent'] },
};
export function worldLines(s: GameState): [string, string][] {
  return Object.entries(s.world).map(([k, v]) => WORLD[k]?.[v] ?? ['•', `${k}: ${v}`]);
}
export function WorldChips({ s }: { s: GameState }) {
  const l = worldLines(s);
  if (!l.length) return null;
  return <div className="world-chips">{l.map(([i, t]) => <span key={t} className="chip">{i} {t}</span>)}</div>;
}

const TONE: Record<string, string> = { triumph: 'Triumph', good: 'Good ending', bitter: 'Bittersweet', dark: 'Dark ending', defeat: 'Defeat' };

export function EndingCard({ s, node, onNext, onTitle }: { s: GameState; node: StoryNode; onNext: () => void; onTitle: () => void }) {
  const e = node.ending!;
  const a = adventure(s.adventure!);
  const total = a.nodes.filter((n) => n.ending).length;
  const comps = companionsSummary(s);
  if (a.kind === 'mission') {
    const mm = a.mission!; const ok = e.tone === 'triumph' || e.tone === 'good';
    return (
      <div className={`ending-card tone-${e.tone}`} data-testid="ending">
        <div className="ending-tone">{mm.icon} Mission</div>
        <h2>{e.title}</h2>
        <p className="small">{a.title} · {mm.giver}</p>
        {ok ? <p>Reward: ⭐ {mm.reward.xp} XP · 🪙 {mm.reward.gold} gold{mm.reward.items?.length ? ' · and a special prize' : ''}. Your hero now has {s.gold} gold.</p> : <p>No reward this time. The notice is still on the board.</p>}
        <div className="ending-buttons">
          <button className="btn primary" onClick={onNext}>Back to the board ›</button>
          <button className="btn ghost" onClick={onTitle}>Title screen</button>
        </div>
      </div>
    );
  }
  const newConseq = s.consequences.slice(s.counters.conseqStart ?? 0);
  return (
    <div className={`ending-card tone-${e.tone}`} data-testid="ending">
      <div className="ending-tone">{e.cliffhanger ? 'To be continued' : TONE[e.tone]}</div>
      <h2>{e.title}</h2>
      <p className="small">{a.title} · one of {total} endings</p>
      {newConseq.length > 0 && (<><h4>What your choices did</h4><ul className="conseq">{newConseq.slice(-12).map((c, i) => <li key={i}>{c}</li>)}</ul></>)}
      {Object.keys(s.world).length > 0 && (<><h4>The state of Thalorin</h4><ul className="conseq world">{worldLines(s).map(([i, t]) => <li key={t}>{i} {t}</li>)}</ul></>)}
      {s.ship && (a.id === 'lostship' || a.id === 'starward') && (<><h4>The ship</h4><ul className="conseq">{shipLines(s).map((l) => <li key={l}>{l}</li>)}</ul></>)}
      {comps.length > 0 && (<><h4>Companions</h4><ul className="conseq">{comps.map((c) => <li key={c}>{c}</li>)}</ul></>)}
      <div className="ending-buttons">
        <button className="btn primary" onClick={onNext}>Back to Hero Profile ›</button>
        <button className="btn ghost" onClick={onTitle}>Title screen</button>
      </div>
    </div>
  );
}
