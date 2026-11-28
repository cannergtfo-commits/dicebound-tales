import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import type { FxEvent, GameState } from '../engine/types';
import { hpSnapshot, play, onIdle, useFx, setDm, setFxOptions, resetBanter, skipFx, pushToast } from './fx';
import { archiveFallen, loadGame, saveGame, SLOTS, takeSaveNotices, loadSettings, saveSettings, type Settings, type SlotId } from '../engine/save';
import { dmLine } from '../dm/dm';
import { DiceOverlay, DmWhisper, Floats, MiniRoll, SpellFlash, Toasts } from './Overlays';
import { setReducedMotion } from '../dm/whisper';
import { Title } from './Title';
import { adventure, enterNode } from '../engine/story';
import { startCombat, applyDamage, checkOver } from '../engine/combat';
import { grantXp, joinCompanion } from '../engine/state';
import { killHero } from '../engine/redo';
import { Create } from './Create';
import { Select } from './Select';
import { Play } from './Play';
import { About } from './About';
import { Hub } from './Hub';
import { Missions } from './Missions';
import { Shop } from './Shop';
import { Death } from './Death';
import { Fallen } from './Fallen';

export type Screen = 'title' | 'create' | 'hub' | 'select' | 'missions' | 'shop' | 'play' | 'about' | 'fallen';
export interface GameApi {
  s: GameState;
  act: (fn: (s: GameState, ev: FxEvent[]) => void) => void;
  refresh: () => void;
  go: (sc: Screen) => void;
  save: (slot: SlotId) => boolean;
  load: (slot: SlotId) => boolean;
  settings: Settings;
  setSettings: (x: Settings) => void;
  /** Permadeath: archive the dead hero and go to hero creation. */
  endHero: () => void;
}

export function App() {
  const [screen, setScreen] = useState<Screen>('title');
  const game = useRef<GameState | null>(null);
  const [, force] = useReducer((x: number) => x + 1, 0);
  const [settings, setSettingsState] = useState<Settings>(loadSettings);
  const fx = useFx();
  const [shakeKey, setShakeKey] = useState(0);
  useEffect(() => { if (fx.shake) { setShakeKey(fx.shake); } }, [fx.shake]);
  useEffect(() => { setFxOptions({ fast: settings.fxSpeed === 'fast', shake: settings.shake }); }, [settings]);
  useEffect(() => { const l = dmLine('greeting'); if (l) setDm(l.text, l.mood); }, []);
  useEffect(() => {
    const mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    if (!mq) return;
    const upd = () => setReducedMotion(mq.matches); upd();
    mq.addEventListener?.('change', upd); return () => mq.removeEventListener?.('change', upd);
  }, []);

  const act = useCallback((fn: (s: GameState, ev: FxEvent[]) => void) => {
    const s = game.current; if (!s) return;
    const before = hpSnapshot(s);
    const node = s.node;
    const wasDead = !!s.dead;
    const ev: FxEvent[] = [];
    fn(s, ev);
    if (s.node !== node) resetBanter();
    saveGame(s, 'auto');
    // death (and a Redo out of it) applies to every save slot of this hero: no reloading around permadeath
    if (s.dead || wasDead) for (const slot of SLOTS) if (slot !== 'auto' && loadGame(slot)?.id === s.id) saveGame(s, slot);
    for (const n of takeSaveNotices()) pushToast(n, 'bad');
    if (!ev.length) { force(); return; }
    play(ev, before);
    onIdle(force);
  }, []);

  // test hook (used by the screenshot script; harmless in production)
  useEffect(() => {
    (window as unknown as { __dbt: unknown }).__dbt = {
      jump: (id: string) => act((s, ev) => { s.combat = undefined; enterNode(s, id, ev); }),
      state: () => game.current,
      xp: (n: number) => act((s, ev) => grantXp(s, n, ev)),
      join: (id: string) => act((s, ev) => joinCompanion(s, id, ev)),
      refresh: force,
      kill: (cause = 'Slain in battle') => act((s, ev) => { const a = s.adventure ? adventure(s.adventure) : undefined; s.combat = undefined; killHero(s, { cause, place: a?.title ?? 'The road', tale: a?.title ?? 'Between tales', taleId: s.adventure ?? '', node: s.node ?? '', mission: a?.kind === 'mission' }, ev); }),
      fight: (ids: string[]) => act((s, ev) => { startCombat(s, { enemies: ids, win: s.node || 'a1_start', lose: s.node || 'a1_start' }, s.node || 'a1_start', ev); }),
      strike: (id: string, amount: number) => act((s, ev) => {
        const u = s.combat?.units.find((x) => x.id === id);
        if (!u) return;
        applyDamage(s, u, amount, 'bludgeoning', ev);
        checkOver(s, ev);
      }),
    };
  }, [act]);

  const api: GameApi | null = game.current ? {
    s: game.current, act, refresh: force, go: setScreen,
    save: (slot) => { const ok = saveGame(game.current!, slot); for (const n of takeSaveNotices()) pushToast(n, 'bad'); return ok; },
    load: (slot) => { const g = loadGame(slot); if (!g) return false; game.current = g; resetBanter(); setScreen((g.adventure && g.node) || g.dead ? 'play' : 'hub'); force(); return true; },
    settings, setSettings: (x) => { setSettingsState(x); saveSettings(x); },
    endHero: () => {
      const g = game.current; if (!g) return;
      archiveFallen(g);
      game.current = null; resetBanter();
      const l = dmLine('newHeroAfterDeath'); if (l) setDm(l.text, l.mood);
      setScreen('create'); force();
    },
  } : null;

  const startGame = (g: GameState) => { game.current = g; saveGame(g, 'auto'); setScreen('hub'); force(); };
  const loadSlot = (slot: SlotId) => { const g = loadGame(slot); if (!g) return false; game.current = g; resetBanter(); setScreen((g.adventure && g.node) || g.dead ? 'play' : 'hub'); force(); return true; };

  return (
    <div className={`app ${fx.busy ? 'fx-busy' : ''}`}>
      <div className={`stage ${shakeKey ? 'shake-' + (shakeKey % 2) : ''}`} key={screen}>
        {screen === 'title' && <Title onNew={() => setScreen('create')} onLoad={loadSlot} onAbout={() => setScreen('about')} onFallen={() => setScreen('fallen')} />}
        {screen === 'create' && <Create onDone={startGame} onBack={() => setScreen('title')} />}
        {screen === 'hub' && api && <Hub api={api} />}
        {screen === 'select' && api && <Select api={api} />}
        {screen === 'missions' && api && <Missions api={api} />}
        {screen === 'shop' && api && <Shop api={api} />}
        {screen === 'play' && api && (api.s.dead ? <Death api={api} /> : <Play api={api} />)}
        {screen === 'fallen' && <Fallen onBack={() => setScreen(game.current ? 'hub' : 'title')} />}
        {screen === 'about' && <About onBack={() => setScreen(game.current ? (game.current.node ? 'play' : 'hub') : 'title')} />}
      </div>
      <SpellFlash />
      <Floats />
      <MiniRoll />
      <DiceOverlay />
      <Toasts />
      <DmWhisper />
      {fx.busy && <div className="fx-skip" onClick={skipFx} aria-hidden />}
    </div>
  );
}
