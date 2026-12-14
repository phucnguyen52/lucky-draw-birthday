import { useMemo } from 'react';

// Hoa giấy: xu vàng (tròn) và dải ruy băng
export default function Confetti() {
  const bits = useMemo(
    () => Array.from({ length: 60 }, (_, i) => ({
      left: Math.random() * 100, delay: Math.random() * 1.6, dur: 2.8 + Math.random() * 2.6,
      hue: [45, 40, 8, 350, 30][Math.floor(Math.random() * 5)], rot: Math.random() * 360, coin: i % 2 === 0,
    })), []);
  return (
    <div className="confetti" aria-hidden>
      {bits.map((b, i) => (
        <i key={i} className={b.coin ? 'coin' : ''} style={{ left: b.left + '%', animationDelay: b.delay + 's', animationDuration: b.dur + 's',
          background: `hsl(${b.hue} 88% 58%)`, transform: `rotate(${b.rot}deg)` }} />
      ))}
    </div>
  );
}
