import { useLayoutEffect, useRef } from "react";
import { useLang } from "../../services/LanguageContext.jsx";
import Confetti from "../../components/Shared/Confetti.jsx";
import Pager from "../../components/Shared/Pager.jsx";

const pageSizeOf = (p) => Math.max(1, Number(p?.page_size) || 25); // "Số người hiển thị mỗi trang" của giải

// Màn hình kết quả toàn màn hình: MÃ dự thưởng + họ tên nhân viên (names[i] ứng với codes[i]; mã phát trực tiếp không có tên thì chỉ hiển thị mã).
//  mode 'result': vừa quay / vừa công bố (1 mã: hiển thị cỡ lớn; nhiều mã: lưới mã có phân trang)
//     - actions : nút Xác nhận / Bỏ qua (lượt quay tự động chờ xác nhận)
//     - onClose : nút Đóng (giải thủ công công bố ngay, giữ nguyên tới khi bấm Đóng)
//  mode 'view'  : xem lại toàn bộ kết quả của một giải (kể cả các lượt trước), có nút đóng
export default function ResultsOverlay({
  prize,
  codes,
  names = [],
  departments = [], // chỉ dùng ở màn hình 1 người
  mode,
  page,
  onPage,
  actions,
  onConfirm,
  onSkip,
  onClose,
  bgStyle,
}) {
  const { t } = useLang();
  const gridRef = useRef(null);
  const isView = mode === "view";
  const size = pageSizeOf(prize);
  const pages = Math.max(1, Math.ceil(codes.length / size));
  const cur = Math.min(page, pages - 1);
  const slice = codes.slice(cur * size, cur * size + size);
  const single = !isView && codes.length === 1;
  const multi = codes.length > 1;

  // lưới mã: số cột/hàng tính theo số mã của trang để luôn vừa khung hình
  const n = slice.length;
  const cols0 = Math.min(12, Math.max(1, Math.ceil(Math.sqrt(n * 2.2))));
  const rows = Math.max(1, Math.ceil(n / cols0));
  const cols = Math.max(1, Math.min(n || 1, Math.ceil(n / rows))); // cân đối các hàng, không để cột trống (vd 2 mã → 2 cột, 4 mã → 2x2)
  const len = slice.reduce((m, c) => Math.max(m, String(c).length), 1);
  const a = (i) => (!isView && !multi ? ` cf cf${i}` : ""); // hiệu ứng xuất hiện lần lượt chỉ dùng cho màn hình 1 mã lớn

  // Bảo đảm mã không bao giờ tràn ra khỏi ô: ô nào chữ còn rộng hơn ô thì tự thu nhỏ chữ
  const sig = slice.join("|") + names.slice(cur * size, cur * size + size).join("|");
  useLayoutEffect(() => {
    const fit = () => {
      const g = gridRef.current;
      if (!g) return;
      g.querySelectorAll(".cchip").forEach((el) => {
        el.style.fontSize = "";
        let fs = parseFloat(getComputedStyle(el).fontSize);
        for (
          let i = 0;
          i < 40 && el.scrollWidth > el.clientWidth && fs > 8;
          i++
        ) {
          fs *= 0.93;
          el.style.fontSize = fs + "px";
        }
        // Tên dài xuống nhiều hàng: thu nhỏ chữ tên cho vừa chiều cao ô
        const name = el.querySelector(".cname");
        el.style.height = "";
        if (!name) return;
        name.style.fontSize = "";
        let ns = parseFloat(getComputedStyle(name).fontSize);
        for (let i = 0; i < 20 && el.scrollHeight > el.clientHeight && ns > 10; i++) {
          ns *= 0.93;
          name.style.fontSize = ns + "px";
        }
        // vẫn không vừa (ô quá thấp): cho ô cao thêm, không cắt tên
        if (el.scrollHeight > el.clientHeight) el.style.height = "auto";
      });
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [sig, cols, rows, len]);

  const desc = prize.description && (
    <div className={"cfdesc cfclamp" + a(3)}>{prize.description}</div>
  );
  const label = isView ? t("game.results") : t("game.congratsTitle");
  const showConfirm = !!actions;
  const showClose = !showConfirm && (isView || !!onClose);

  return (
    <div className="cfull" style={bgStyle} role="dialog" aria-modal="true">
      {!isView && <Confetti />}
      {onClose && (
        <button
          className="cclose"
          onClick={onClose}
          aria-label={t("game.close")}
        >
          ×
        </button>
      )}

      <div className="cfull-body">
        <div className={"cf1" + a(1)}>{label}</div>

        {single ? (
          <>
            <div className={"cfcode" + a(2)}>{codes[0]}</div>
            {names[0] && <div className={"cfname" + a(3)}>{names[0]}</div>}
            {departments[0] && (
              <div className={a(4)}>{departments[0]}</div>
            )}
            <div className={"cfwon" + a(5)}>{t("game.won")}</div>
            <div className={"cfprize" + a(6)}>{prize.name}</div>
            {desc}
          </>
        ) : (
          <>
            <div className={"cfprize" + a(2)}>{prize.name}</div>
            {desc}
            {isView && (
              <div className="cfwon">
                {t("game.drawn", { n: codes.length, total: prize.total_qty })}
              </div>
            )}
            {slice.length ? (
              <div
                ref={gridRef}
                className={"cgrid" + (rows === 1 ? " one" : "")}
                style={{ "--cols": cols, "--rows": rows, "--len": len }}
              >
                {slice.map((c, i) => {
                  const nm = names[cur * size + i];
                  return nm ? (
                    <div key={cur * size + i} className="cchip hasname">
                      <span className="ccode">{c}</span>
                      <span className="cname" title={nm}>
                        {nm}
                      </span>
                    </div>
                  ) : (
                    <div key={cur * size + i} className="cchip">
                      {c}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="cfdesc">{t("game.noResults")}</div>
            )}
            <Pager
              page={cur}
              pages={pages}
              total={codes.length}
              onChange={onPage}
            />
          </>
        )}
      </div>

      {(showConfirm || showClose) && (
        <div
          className={
            "cfull-actions" +
            (showConfirm ? (multi ? " cf cf1" : " cf cf7") : "")
          }
        >
          {showConfirm ? (
            <>
              <button className="gold" onClick={onConfirm}>
                {t("game.confirm")}
              </button>
              <button className="ghostg" onClick={onSkip}>
                {t("game.skip")}
              </button>
            </>
          ) : (
            <button className="ghostg" onClick={onClose}>
              {t("game.close")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
