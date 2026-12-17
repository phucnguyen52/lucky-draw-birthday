import { useEffect, useMemo, useState } from "react";
import { useLang } from "../../services/LanguageContext.jsx";
import { useDraw } from "../../services/DrawContext.jsx";
import EventHeader from "../../components/Shared/EventHeader.jsx";
import { img } from "../../helpers/url.js";

const STRIP = 14; // số ký tự trong mỗi cuộn

// Tiêu đề giải + mũi tên chuyển giải
export function PrizeTitle({ prize, onSwitch, canSwitch }) {
  return (
    <div className="ptitle">
      {canSwitch && (
        <button
          className="arrow"
          onClick={() => onSwitch(-1)}
          aria-label="prev"
        >
          ‹
        </button>
      )}
      <h2>{prize.name}</h2>
      {canSwitch && (
        <button className="arrow" onClick={() => onSwitch(1)} aria-label="next">
          ›
        </button>
      )}
    </div>
  );
}

const makeStrip = (charset) => {
  const out = [];
  for (let i = 0; i < STRIP; i++) {
    let c = charset[Math.floor(Math.random() * charset.length)];
    for (let g = 0; g < 5 && c === out[i - 1] && charset.length > 1; g++)
      c = charset[Math.floor(Math.random() * charset.length)];
    out.push(c);
  }
  return out;
};

// Hàng ô "?": mỗi ô là 1 ký tự của mã, số ô = độ dài mã dài nhất trong danh sách
//  idle : tất cả là "?"
//  spin : mỗi ô là một cuộn ký tự chạy dọc, lần lượt dừng từ trái sang phải (ô cuối dừng đúng lúc hết thời lượng quay)
//  roll : mọi ô chạy liên tục, KHÔNG dừng ở mã nào (lượt quay nhiều người: hết thời lượng là chuyển thẳng sang màn hình kết quả)
//  done : hiển thị mã trúng thưởng
export function SlotRow({ len, charset, mode, target = "", duration = 0 }) {
  const [locked, setLocked] = useState(0);
  const key = charset.join("");
  const strips = useMemo(
    () =>
      Array.from({ length: len }, () => ({
        chars: makeStrip(charset),
        dur: 0.7 + Math.random() * 0.35,
        delay: -Math.random() * 0.8,
      })),
    // eslint-disable-next-line
    [len, key, mode, target],
  );

  useEffect(() => {
    setLocked(0);
    if (mode !== "spin") return undefined; // 'roll' không có ô nào dừng
    const timers = Array.from({ length: len }, (_, i) =>
      setTimeout(
        () => setLocked(i + 1),
        duration * (0.45 + 0.55 * ((i + 1) / len)),
      ),
    );
    return () => timers.forEach(clearTimeout);
  }, [mode, target, duration, len]);

  return (
    <div className="slots" style={{ "--n": len }}>
      {Array.from({ length: len }, (_, i) => {
        if (mode === "idle")
          return (
            <div key={i} className="slot idle">
              ?
            </div>
          );
        const ch = target[i];
        if (mode === "done" || i < locked) {
          return (
            <div
              key={i}
              className={
                "slot " +
                (ch ? "locked" : "blank") +
                (mode === "spin" ? " flash" : "")
              }
            >
              {ch || ""}
            </div>
          );
        }
        const s = strips[i];
        return (
          <div key={i} className="slot rolling">
            <div
              className="strip"
              style={{
                "--k": STRIP,
                "--dur": s.dur + "s",
                "--delay": s.delay + "s",
              }}
            >
              {[...s.chars, s.chars[0]].map((c, j) => (
                <span key={j}>{c}</span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Khu vực quay (bố cục CỐ ĐỊNH theo từng hàng, không nhảy khi đổi giải / trạng thái):
//  1 logo + 2 dòng chữ sự kiện, 2 tên giải, 3 ảnh giải, 4 mô tả, 5 thông tin số lượng, 6 hàng ô "?", 7 nút điều khiển, 8 đã quay
export default function PrizeStage({
  prize,
  len,
  charset,
  mode,
  target,
  duration,
  count,
  onSwitch,
  canSwitch,
  children,
}) {
  const { t } = useLang();
  const { state } = useDraw();
  const s = state.settings;
  return (
    <div className="pstage">
      <EventHeader
        logo1={s.event_logo1}
        logo2={s.event_logo2}
        title1={s.event_title1}
        title2={s.event_title2}
      />
      <PrizeTitle prize={prize} onSwitch={onSwitch} canSwitch={canSwitch} />
      <div className="pimgwrap">
        {prize.image && <img src={img(prize.image)} alt="" />}
      </div>
      {prize.description && <p className="pdesc">{prize.description}</p>}
      <p className="pinfo">
        {t("game.remainInfo", {
          n: prize.remaining,
          per: Math.min(prize.per_draw, prize.remaining),
        })}
      </p>
      <SlotRow
        len={len}
        charset={charset}
        mode={mode}
        target={target}
        duration={duration}
      />
      <div className="pctl">{children}</div>
      {/* <p className="pcount">{t('game.drawn', { n: count, total: prize.total_qty })}</p> */}
    </div>
  );
}
