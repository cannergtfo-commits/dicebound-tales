import type { GameState, StoryNode } from '../engine/types';
import { companionsSummary } from '../engine/story';
import { adventure } from '../engine/story';

const WORLD: Record<string, Record<string, [string, string]>> = {
  gloamwood: { healed: ['🌿', 'The Gloamwood is healed'], bound: ['⛓', 'The Gloamwood is bound by a bargain'], wild: ['🌑', 'The Gloamwood is still hungry'], burned: ['🔥', 'The Gloamwood burned'] },
  emberhollow: { safe: ['🏡', 'Emberhollow stands safe'], burned: ['🔥', 'Emberhollow was burned'], fearful: ['🕯', 'Emberhollow lives in fear'] },
  grimfang: { peace: ['🕊', 'Grimfang at peace'], broken: ['⚔', 'Grimfang Hold broken'], yours: ['👑', 'You rule Grimfang'], rampant: ['🐺', 'Grimfang raids unchecked'] },
  stonehorn: { allied: ['🐂', 'Stonehorn herd allied'], hostile: ['🐂', 'Stonehorn herd hostile'] },
  dragon: { ally: ['🐉', 'Cindermaw is an ally'], truce: ['🐉', 'Truce with Cindermaw'], slain: ['🗡', 'Cindermaw slain'], tribute: ['💰', 'Tribute paid to Cindermaw'], leashed: ['⛓', 'Cindermaw leashed'], raging: ['🔥', 'Cindermaw rages on'] },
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
  return (
    <div className={`ending-card tone-${e.tone}`} data-testid="ending">
      <div className="ending-tone">{TONE[e.tone]}</div>
      <h2>{e.title}</h2>
      <p className="small">{a.title} · one of {total} endings</p>
      {s.consequences.length > 0 && (<><h4>What your choices did</h4><ul className="conseq">{s.consequences.slice(-10).map((c, i) => <li key={i}>{c}</li>)}</ul></>)}
      {Object.keys(s.world).length > 0 && (<><h4>The state of Thalorin</h4><ul className="conseq world">{worldLines(s).map(([i, t]) => <li key={t}>{i} {t}</li>)}</ul></>)}
      {comps.length > 0 && (<><h4>Companions</h4><ul className="conseq">{comps.map((c) => <li key={c}>{c}</li>)}</ul></>)}
      <div className="ending-buttons">
        <button className="btn primary" onClick={onNext}>Choose next tale ›</button>
        <button className="btn ghost" onClick={onTitle}>Title screen</button>
      </div>
    </div>
  );
}
