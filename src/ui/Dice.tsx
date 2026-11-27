import { useEffect, useState } from 'react';

/** A stylized d20 / d6 face that spins through numbers before landing. */
export function Die({ value, sides = 20, spinning, dim, size = 84, tone }: { value: number; sides?: number; spinning?: boolean; dim?: boolean; size?: number; tone?: 'crit' | 'fumble' | 'ok' | 'bad' }) {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (!spinning) { setShown(value); return; }
    const t = setInterval(() => setShown(1 + Math.floor(Math.random() * sides)), 60);
    return () => clearInterval(t);
  }, [spinning, value, sides]);
  const d20 = sides === 20;
  return (
    <div className={`die ${spinning ? 'spin' : 'landed'} ${dim ? 'dim' : ''} ${tone ?? ''} ${d20 ? 'd20' : 'd6'}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
        {d20 ? (
          <g>
            <polygon points="50,3 93,27 93,73 50,97 7,73 7,27" className="die-body" />
            <polygon points="50,22 78,68 22,68" className="die-face" />
            <g className="die-lines"><line x1="50" y1="3" x2="50" y2="22" /><line x1="93" y1="27" x2="78" y2="68" /><line x1="7" y1="27" x2="22" y2="68" /><line x1="50" y1="97" x2="22" y2="68" /><line x1="50" y1="97" x2="78" y2="68" /><line x1="7" y1="27" x2="50" y2="22" /><line x1="93" y1="27" x2="50" y2="22" /><line x1="7" y1="73" x2="22" y2="68" /><line x1="93" y1="73" x2="78" y2="68" /></g>
          </g>
        ) : (
          <rect x="10" y="10" width="80" height="80" rx="16" className="die-body" />
        )}
        <text x="50" y={d20 ? 60 : 62} textAnchor="middle" className="die-num" fontSize={d20 ? (shown >= 10 ? 22 : 26) : 40}>{shown}</text>
      </svg>
    </div>
  );
}
