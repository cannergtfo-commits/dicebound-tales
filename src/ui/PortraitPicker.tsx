import { useRef, useState } from 'react';
import { art, Modal } from './common';
import { checkUpload, encodeUnderCap, isCustomPortrait, PORTRAIT_SIZE, squareCrop, UPLOAD_ACCEPT } from '../engine/portrait';

/** Decode a picked file, center-crop it to a square and shrink it to a small data URL. All local. */
async function processFile(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('decode'));
      i.src = url;
    });
    const w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) throw new Error('decode');
    const { sx, sy, size } = squareCrop(w, h);
    const canvas = document.createElement('canvas');
    canvas.width = PORTRAIT_SIZE; canvas.height = PORTRAIT_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas');
    ctx.fillStyle = '#16121b'; ctx.fillRect(0, 0, PORTRAIT_SIZE, PORTRAIT_SIZE); // transparent PNGs get a dark backdrop
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, size, size, 0, 0, PORTRAIT_SIZE, PORTRAIT_SIZE);
    const out = encodeUnderCap((type, q) => canvas.toDataURL(type, q));
    if (!out) throw new Error('size');
    return out;
  } finally { URL.revokeObjectURL(url); }
}

/** Sample portraits plus an "Upload your own" tile (with preview and Use/Cancel). */
export function PortraitPicker({ value, onChange, samples }: { value: string; onChange: (p: string) => void; samples: string[] }) {
  const input = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [lastCustom, setLastCustom] = useState<string | null>(isCustomPortrait(value) ? value : null);
  const pick = async (f: File | undefined) => {
    if (input.current) input.current.value = '';
    if (!f) return;
    const e = checkUpload(f);
    if (e) { setErr(e); return; }
    setErr(null); setBusy(true);
    try { setPreview(await processFile(f)); }
    catch (x) { setErr((x as Error).message === 'size' ? 'That image could not be made small enough. Try a simpler picture.' : 'That file could not be read as an image. Try a PNG or JPEG.'); }
    finally { setBusy(false); }
  };
  const custom = isCustomPortrait(value) ? value : lastCustom;
  return (
    <div className="portrait-picker">
      <div className="portrait-grid">
        {samples.map((p) => <button key={p} className={`pg ${p === value ? 'on' : ''}`} onClick={() => onChange(p)}><img src={art(p)} alt={p} /></button>)}
        {custom && <button className={`pg custom ${custom === value ? 'on' : ''}`} onClick={() => onChange(custom)} data-testid="custom-portrait"><img src={custom} alt="Your portrait" /><span className="pg-tag">Yours</span></button>}
        <button className="pg upload" onClick={() => input.current?.click()} disabled={busy} data-testid="upload-portrait">
          <span className="up-icon">{busy ? '⏳' : '＋'}</span><span className="up-label">{busy ? 'Working…' : 'Upload your own'}</span>
        </button>
      </div>
      <input ref={input} type="file" accept={UPLOAD_ACCEPT} hidden onChange={(e) => pick(e.target.files?.[0])} data-testid="portrait-file" />
      {err && <p className="upload-error" role="alert" data-testid="upload-error">⚠ {err}</p>}
      <p className="hint small">PNG, JPEG or WebP up to 5 MB. It is cropped to a square, shrunk to {PORTRAIT_SIZE}×{PORTRAIT_SIZE} and kept only on this device. Nothing is uploaded anywhere.</p>
      {preview && (
        <Modal title="Your portrait" onClose={() => setPreview(null)}>
          <div className="portrait-preview" data-testid="portrait-preview">
            <div className="pp-row">
              <img className="pp-square" src={preview} alt="Square preview" />
              <img className="pp-round" src={preview} alt="Round preview" />
            </div>
            <p className="small center-text">Cropped to the center · {PORTRAIT_SIZE}×{PORTRAIT_SIZE} · {Math.ceil((preview.length * 3) / 4 / 1024)} KB stored on this device</p>
            <div className="ending-buttons">
              <button className="btn primary" onClick={() => { setLastCustom(preview); onChange(preview); setPreview(null); }} data-testid="portrait-use">Use this portrait</button>
              <button className="btn ghost" onClick={() => setPreview(null)} data-testid="portrait-cancel">Cancel</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
