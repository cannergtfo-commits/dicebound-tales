import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import type { FxEvent, GameState } from '../engine/types';
import { hpSnapshot, play, onIdle, useFx, setDm, setFxOptions, resetBanter, skipFx } from './fx';
import { loadGame, saveGame, loadSettings, saveSettings, type Settings, type SlotId } from '../engine/save';
import { dmLine } from '../dm/dm';
import { DiceOverlay, Floats, MiniRoll, SpellFlash, Toasts } from './Overlays';
import { Title } from './Title';
import { enterNode } from '../engine/story';
import { grantXp, joinCompanion } from '../engine/state';
import { Create } from './Create';
import { Select } from './Select';
import { Play } from './Play';
import { About } from './About';

export type Screen = 'title' | 'create' | 'select' | 'play' | 'about';
export interface GameApi {
  s: GameState;
  act: (fn: (s: GameState, ev: FxEvent[]) => void) => void;
  refresh: () => void;
  go: (sc: Screen) => void;
  save: (slot: SlotId) => boolean;
  load: (slot: SlotId) => boolean;
  settings: Settings;
  setSettings: (x: Settings) => void;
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

  const act = useCallback((fn: (s: GameState, ev: FxEvent[]) => void) => {
    const s = game.current; if (!s) return;
    const before = hpSnapshot(s);
    const node = s.node;
    const ev: FxEvent[] = [];
    fn(s, ev);
    if (s.node !== node) resetBanter();
    saveGame(s, 'auto');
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
    };
  }, [act]);

  const api: GameApi | null = game.current ? {
    s: game.current, act, refresh: force, go: setScreen,
    save: (slot) => saveGame(game.current!, slot),
    load: (slot) => { const g = loadGame(slot); if (!g) return false; game.current = g; resetBanter(); setScreen(g.adventure && g.node ? 'play' : 'select'); force(); return true; },
    settings, setSettings: (x) => { setSettingsState(x); saveSettings(x); },
  } : null;

  const startGame = (g: GameState) => { game.current = g; saveGame(g, 'auto'); setScreen('select'); force(); };
  const loadSlot = (slot: SlotId) => { const g = loadGame(slot); if (!g) return false; game.current = g; resetBanter(); setScreen(g.adventure && g.node ? 'play' : 'select'); force(); return true; };

  return (
    <div className={`app ${fx.busy ? 'fx-busy' : ''}`}>
      <div className={`stage ${shakeKey ? 'shake-' + (shakeKey % 2) : ''}`} key={screen}>
        {screen === 'title' && <Title onNew={() => setScreen('create')} onLoad={loadSlot} onAbout={() => setScreen('about')} />}
        {screen === 'create' && <Create onDone={startGame} onBack={() => setScreen('title')} />}
        {screen === 'select' && api && <Select api={api} />}
        {screen === 'play' && api && <Play api={api} />}
        {screen === 'about' && <About onBack={() => setScreen(game.current ? (game.current.node ? 'play' : 'select') : 'title')} />}
      </div>
      <SpellFlash />
      <Floats />
      <MiniRoll />
      <DiceOverlay />
      <Toasts />
      {fx.busy && <div className="fx-skip" onClick={skipFx} aria-hidden />}
    </div>
  );
}
