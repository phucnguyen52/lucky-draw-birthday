import { useEffect, useState } from 'react';

// Dòng gọn (không ảnh) dùng khi có nhiều người trúng mỗi lượt: mã dự thưởng, họ tên, mã nhân viên
export function CompactItem({ p, mode }) {
  return (
    <div className={'citem ' + (mode || '')}>
      <span className="ct">{p.ticket_code || '—'}</span>
      <span className="cn">{p.name || '—'}</span>
      <span className="cc">{p.code || '—'}</span>
    </div>
  );
}

export default function CompactList({ people, mode }) {
  return <div className="clist">{people.map((p) => <CompactItem key={p.id} p={p} mode={mode} />)}</div>;
}

// Hiệu ứng quay dạng danh sách gọn
export function RollingCompact({ count, pool, fallback }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((x) => x + 1), 90);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="clist">
      {Array.from({ length: count }, (_, i) => (
        <CompactItem key={i} mode="rolling" p={pool.length ? pool[Math.floor(Math.random() * pool.length)] : fallback[i]} />
      ))}
    </div>
  );
}
