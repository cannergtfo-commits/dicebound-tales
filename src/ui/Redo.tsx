import { useState } from 'react';
import type { GameApi } from './App';
import { Modal } from './common';
import { useFx, setDm } from './fx';
import { canRedo, canRedoNow, MAX_REDO, redoCount, spendRedo } from '../engine/redo';
import { dmLine } from '../dm/dm';

/** Hourglass icons, one per charge (filled / empty). */
export function RedoPips({ n, big }: { n: number; big?: boolean }) {
  return <span className={`redo-pips ${big ? 'big' : ''}`} aria-label={`${n} of ${MAX_REDO} Redo charges`}>{Array.from({ length: MAX_REDO }).map((_, i) => <i key={i} className={i < n ? 'on' : ''}>⏳</i>)}</span>;
}

let rewindTimer = 0;
/** Play the rewind animation over the whole app. */
export function rewindFx() {
  const el = document.querySelector('.app'); if (!el) return;
  el.classList.remove('rewinding'); void (el as HTMLElement).offsetWidth; el.classList.add('rewinding');
  window.clearTimeout(rewindTimer); rewindTimer = window.setTimeout(() => el.classList.remove('rewinding'), 1300);
}

export function doRedo(api: GameApi) {
  rewindFx();
  window.setTimeout(() => api.act((g, ev) => { spendRedo(g, ev); }), 350);
}

/** The Redo button shown in the story / combat UI, with a confirm prompt. */
export function RedoBar({ api }: { api: GameApi }) {
  const s = api.s; const fx = useFx();
  const [ask, setAsk] = useState(false);
  const n = redoCount(s); const ok = canRedoNow(s);
  return (
    <>
      <button className={`redo-btn ${ok ? '' : 'off'}`} disabled={!ok || fx.busy} onClick={() => setAsk(true)} data-testid="redo-btn"
        title={n === 0 ? 'No Redo charges left' : ok ? `Rewind to ${s.redoPoint!.label}` : 'Nothing to rewind yet'}>
        <span>⏪ Redo</span><RedoPips n={n} />
      </button>
      {ask && (
        <Modal title="Use a Redo?" onClose={() => setAsk(false)}>
          <div className="redo-confirm" data-testid="redo-confirm">
            <div className="redo-hourglass">⏳</div>
            <p>Turn the hourglass and rewind to <b>{s.redoPoint?.label}</b>. You can choose again, and the dice roll again.</p>
            <p className="small">Uses 1 of your {n} Redo charge{n === 1 ? '' : 's'}. You can hold up to {MAX_REDO}. Recharge at the Outfitters, by finishing a tale well, or with guild favour (every 3rd mission).</p>
            <div className="ending-buttons">
              <button className="btn primary" onClick={() => { setAsk(false); const l = dmLine('redoUsed'); if (l) setDm(l.text, l.mood); doRedo(api); }} data-testid="redo-yes">⏪ Rewind ({n - 1} left after)</button>
              <button className="btn ghost" onClick={() => setAsk(false)}>Keep what happened</button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
