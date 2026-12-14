import { useDraw } from '../../services/DrawContext.jsx';
import PrizeCard from './PrizeCard.jsx';

export default function PrizesPage() {
  const { state, notify } = useDraw();
  return (
    <>
      {/* key đổi theo tổng số lượng + mô tả để form nạp lại dữ liệu mới sau khi lưu */}
      {state.prizes.map((p) => <PrizeCard key={p.id + '-' + p.total_qty + '-' + (p.description || '').length} prize={p} state={state} notify={notify} />)}
      <PrizeCard prize={null} state={state} notify={notify} />
    </>
  );
}
