import { useEffect, useState } from 'react';
import Person from './Person.jsx';
import { RollingCompact } from './CompactList.jsx';

// Hiệu ứng quay: liên tục đổi người ngẫu nhiên trong danh sách đủ điều kiện
export default function Reel({ count, pool, fallback, compact }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (compact) return undefined;
    const t = setInterval(() => setTick((x) => x + 1), 90);
    return () => clearInterval(t);
  }, [compact]);
  if (compact) return <RollingCompact count={count} pool={pool} fallback={fallback} />;
  return (
    <div className="people">
      {Array.from({ length: count }, (_, i) => {
        const p = pool.length ? pool[Math.floor(Math.random() * pool.length)] : fallback[i];
        return <Person key={i} p={p} mode="rolling" />;
      })}
    </div>
  );
}
