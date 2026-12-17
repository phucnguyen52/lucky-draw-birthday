import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useDraw } from "../../services/DrawContext.jsx";
import { useLang } from "../../services/LanguageContext.jsx";
import { PrizeService, DrawService } from "../../services/Services.jsx";
import LangSwitch from "../../components/Shared/LangSwitch.jsx";
import PrizeStage from "./PrizeStage.jsx";
import ResultsOverlay from "./ResultsOverlay.jsx";
import { img, snd } from "../../helpers/url.js";
import { sleep } from "../../helpers/time.js";
import { useConfirm } from "../../components/Shared/ConfirmDialog.jsx";
import {
  eligibleList,
  allWins,
  slotCode,
  slotLen,
  charsetOf,
} from "../../helpers/draw.js";

const byTime = (a, b) =>
  String(a.won_at || "").localeCompare(String(b.won_at || "")) || a.id - b.id;
const pageSizeOf = (p) => Math.max(1, Number(p?.page_size) || 25); // số người hiển thị mỗi trang (đặt theo từng giải)

export default function GamePage() {
  const { state, online, socket, notify, warn } = useDraw();
  const { t } = useLang();
  const ask = useConfirm();
  const [ready, setReady] = useState(false);
  const [muted, setMuted] = useState(
    () => localStorage.getItem("muted") === "1",
  );
  const [show, setShow] = useState(null); // { prize, winners, duration, phase: 'spin' | 'reveal' }
  const [hidden, setHidden] = useState([]); // đã trúng (đã xác nhận) nhưng chưa tới lúc công bố
  const [selId, setSelId] = useState(null); // giải đang chọn để quay
  const [page, setPage] = useState(0); // trang đang xem của kết quả vừa quay
  const [viewId, setViewId] = useState(null); // giải đang xem lại toàn bộ kết quả (bấm ở cột trái)
  const [vPage, setVPage] = useState(0);
  const ref = useRef();
  ref.current = { state, muted };
  const queue = useRef([]);
  const busy = useRef(false);
  const playing = useRef(new Set());
  const alive = useRef(true); // false = đã rời màn hình quay, không được phát thêm âm thanh
  const closeRef = useRef(null); // hàm kết thúc màn hình kết quả (giải thủ công): khi bấm Đóng hoặc khi có lượt mới

  /* ---------- âm thanh: chỉ phát trong lúc đang quay, hết lượt là dừng hẳn ---------- */
  const play = (id, loop) => {
    const { state: s, muted: m } = ref.current;
    const sound = s.sounds.find((x) => x.id === +id);
    if (!sound || m || !alive.current) return null;
    const a = new Audio(snd(sound.file));
    a.loop = !!loop;
    playing.current.add(a);
    a.onended = () => playing.current.delete(a);
    a.play().catch(() => {});
    return a;
  };
  const stopAll = () => {
    playing.current.forEach((a) => a.pause());
    playing.current.clear();
  };

  const toggleMute = () => {
    const next = !muted;
    localStorage.setItem("muted", next ? "1" : "0");
    ref.current.muted = next; // có hiệu lực ngay, không chờ render lại
    if (next) stopAll();
    setMuted(next);
  };

  const run = async ({ prize, winners, duration, pending }) => {
    const st = () => ref.current.state.settings;
    stopAll(); // lượt mới bắt đầu: không để âm thanh của lượt trước còn lại
    setPage(0);
    setViewId(null);
    setSelId(prize.id);
    const multi = winners.length > 1;
    if (duration > 0) {
      setShow({ prize, winners, duration, phase: "spin" });
      play(st().sound_start);
      play(st().sound_spin, true);
      await sleep(duration * 1000);
      stopAll(); // hết hiệu ứng quay thì tắt âm thanh quay
    }
    setHidden((h) => h.filter((k) => !winners.some((w) => k === `${w.id}:${prize.id}`)));
    play(prize.sound_id || st().sound_result);
    // 1 người: giữ các ô đã dừng một lúc rồi mới hiện kết quả. Nhiều người: hàng ô không dừng ở mã nào, chuyển thẳng sang kết quả
    if (duration > 0 && !multi) await sleep(1300);
    if (pending) {
      // chờ dữ liệu lượt chờ xác nhận về tới màn hình rồi mới chuyển, tránh nhấp nháy
      for (let i = 0; i < 30; i++) {
        const emps = ref.current.state.employees;
        if (
          winners.every((w) =>
            allWins(emps).some((e) => e.id === w.id && e.prize_id === prize.id && !e.confirmed),
          )
        )
          break;
        await sleep(100);
      }
      setShow(null);
      return;
    }
    // công bố ngay (giải thủ công): giữ màn hình kết quả cho tới khi bấm Đóng hoặc admin công bố / gán giải tiếp theo
    setShow({ prize, winners, duration, phase: "reveal" });
    await new Promise((resolve) => {
      closeRef.current = resolve;
      if (queue.current.length) resolve(); // đã có lượt mới đang chờ: chuyển tiếp luôn
    });
    closeRef.current = null;
    stopAll();
    if (!queue.current.length) play(st().sound_end); // tự chuyển sang lượt mới thì không phát âm kết thúc
    setShow(null);
  };

  const pump = async () => {
    if (busy.current) return;
    busy.current = true;
    while (queue.current.length) {
      await run(queue.current.shift());
      await sleep(400);
    }
    busy.current = false;
  };

  useEffect(() => {
    const on = (job) => {
      if (!job.pending)
        setHidden((h) => [...h, ...job.winners.map((w) => `${w.id}:${job.prize.id}`)]);
      queue.current.push(job);
      if (closeRef.current) closeRef.current(); // đang mở màn hình kết quả cũ: tự đóng để hiện kết quả mới
      pump();
    };
    const confirmed = () => {
      stopAll();
      play(ref.current.state.settings.sound_end);
    }; // kết thúc lượt: dừng nhạc công bố
    const skipped = () => stopAll();
    const reset = () => {
      queue.current = [];
      stopAll();
      setHidden([]);
      setShow(null);
      setViewId(null);
      if (closeRef.current) closeRef.current();
    };
    const esc = (e) => {
      if (e.key === "Escape") {
        setViewId(null);
        if (closeRef.current) closeRef.current();
      }
    };
    // Mũi tên trái/phải: chuyển giải đang hiển thị (không áp dụng khi đang quay, đang mở màn hình kết quả / hộp thoại, hoặc đang gõ ở ô nhập)
    const arrows = (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const tag = e.target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "SELECT" ||
        tag === "TEXTAREA" ||
        e.target?.isContentEditable
      )
        return;
      if (document.querySelector(".dlg-backdrop")) return;
      const nav = ref.current.nav;
      if (!nav?.can) return;
      e.preventDefault();
      nav.go(e.key === "ArrowRight" ? 1 : -1);
    };
    // tắt / bật tiếng ở một tab thì các tab khác cùng trình duyệt làm theo
    const syncMute = (e) => {
      if (e.key !== "muted") return;
      const next = e.newValue === "1";
      ref.current.muted = next;
      if (next) stopAll();
      setMuted(next);
    };
    alive.current = true;
    window.addEventListener("storage", syncMute);
    socket.on("draw:start", on);
    socket.on("draw:manual", on);
    socket.on("draw:confirmed", confirmed);
    socket.on("draw:skipped", skipped);
    socket.on("draw:reset", reset);
    window.addEventListener("keydown", esc);
    window.addEventListener("keydown", arrows);
    return () => {
      // rời màn hình quay: dừng hẳn âm thanh, nếu không nó vẫn phát và nút Tắt ở lần vào sau không điều khiển được
      alive.current = false;
      stopAll();
      window.removeEventListener("storage", syncMute);
      socket.off("draw:start", on);
      socket.off("draw:manual", on);
      socket.off("draw:confirmed", confirmed);
      socket.off("draw:skipped", skipped);
      socket.off("draw:reset", reset);
      window.removeEventListener("keydown", esc);
      window.removeEventListener("keydown", arrows);
    };
    // eslint-disable-next-line
  }, []);

  /* ---------- dữ liệu hiển thị: chỉ hiển thị MÃ (mã dự thưởng), các thông tin khác vẫn lưu trong hệ thống ---------- */
  const { prizes, employees, backgrounds = [], settings } = state;
  const source = settings.slot_source === "employee" ? "employee" : "ticket";
  const codeOf = (e) => slotCode(e, source);
  const nameOf = (e) => String((e && e.name) || "").trim(); // mã phát trực tiếp không có tên -> '' (chỉ hiển thị mã)
  const slotCfg = {
    len: slotLen(employees, source),
    charset: charsetOf(employees, source),
  };
  const eligible = eligibleList(employees);
  const wins = allWins(employees);
  const pendingEmps = wins.filter((e) => !e.confirmed);
  const pendingPrize = pendingEmps.length
    ? prizes.find((p) => p.id === pendingEmps[0].prize_id)
    : null;
  const pendingSig = pendingEmps.map((e) => e.id).join(",");
  useEffect(() => {
    setPage(0);
  }, [pendingSig]); // có lượt chờ xác nhận mới: về trang 1

  const winnersOf = (pid) =>
    wins
      .filter(
        (e) => e.prize_id === pid && e.confirmed && !hidden.includes(`${e.id}:${pid}`),
      )
      .sort(byTime);
  const autoPrizes = prizes.filter((p) => p.mode === "auto");
  // Có thể chuyển qua xem mọi giải (kể cả giải thủ công); mặc định ưu tiên giải quay tự động còn lượt
  const sel =
    prizes.find((p) => p.id === selId) ||
    autoPrizes.find((p) => p.remaining > 0) ||
    prizes.find((p) => p.remaining > 0) ||
    prizes[0] ||
    null;
  const idlePrize = sel;
  const isBusy = !!show || pendingEmps.length > 0;
  const bg = backgrounds.find((b) => b.is_active);

  const switchPrize = (dir) => {
    if (prizes.length < 2 || !sel) return;
    const i = prizes.findIndex((p) => p.id === sel.id);
    setSelId(prizes[(i + dir + prizes.length) % prizes.length].id);
  };
  ref.current.nav = {
    go: switchPrize,
    can: ready && !show && !pendingEmps.length && !viewId && prizes.length > 1,
  };
  const openView = (id) => {
    if (isBusy) return;
    setVPage(0);
    setViewId(id);
  };
  const act = async (fn) => {
    try {
      await fn();
    } catch (e) {
      notify(e.message, true);
    }
  };
  const onStart = (p) => act(() => PrizeService.draw(p.id));
  const onConfirm = () => act(() => DrawService.confirm());
  const onSkip = async () => {
    if (await ask(t("game.skipConfirm"))) act(() => DrawService.skip());
  };
  const fullscreen = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();

  const startControl = (p) => {
    if (!p) return null;
    if (p.mode !== "auto") {
      // aria-disabled (không dùng disabled) để vẫn bắt được cú bấm và hiện cảnh báo
      return (
        <button
          type="button"
          className="gold start is-disabled"
          aria-disabled="true"
          title={t("game.manualHint")}
          onClick={() => warn(t("game.manualWarn"))}
        >
          {t("game.start")}
        </button>
      );
    }
    if (p.remaining <= 0) return <p className="wait">{t("game.prizeDone")}</p>;
    return (
      <button
        className="gold start"
        disabled={isBusy}
        onClick={() => onStart(p)}
      >
        {t("game.start")}
      </button>
    );
  };

  /* ---------- phần giữa: luôn là MỘT hàng ô "?" ---------- */
  const spinPrize = show
    ? prizes.find((p) => p.id === show.prize.id) || show.prize
    : null;
  let center;
  if (show?.phase === "spin") {
    // Mọi lượt đều quay trên MỘT hàng ô "?". 1 người: các ô lần lượt dừng ở mã trúng; nhiều người: chạy liên tục rồi chuyển thẳng sang kết quả
    const multi = show.winners.length > 1;
    center = (
      <PrizeStage
        prize={spinPrize}
        {...slotCfg}
        mode={multi ? "roll" : "spin"}
        target={multi ? "" : codeOf(show.winners[0])}
        duration={show.duration * 1000}
        count={winnersOf(spinPrize.id).length}
      >
        <button className="gold start" disabled>
          {t("game.spinning")}
        </button>
      </PrizeStage>
    );
  } else if (!idlePrize) {
    center = (
      <div className="idle">
        <h2>{t("game.finished")}</h2>
        <p>{t("game.finishedSub")}</p>
      </div>
    );
  } else {
    center = (
      <PrizeStage
        prize={idlePrize}
        {...slotCfg}
        mode="idle"
        count={winnersOf(idlePrize.id).length}
        onSwitch={switchPrize}
        canSwitch={prizes.length > 1}
      >
        {startControl(idlePrize)}
      </PrizeStage>
    );
  }

  /* ---------- màn hình kết quả toàn màn hình ---------- */
  let ov = null;
  if (show?.phase === "reveal") {
    const revealed = show.winners.map(
      (w) => employees.find((e) => e.id === w.id) || w,
    );
    ov = {
      prize: spinPrize,
      codes: revealed.map(codeOf),
      names: revealed.map(nameOf),
      departments: revealed.map((e) => e?.department || ""),
      mode: "result",
      page,
      onPage: setPage,
      onClose: () => closeRef.current && closeRef.current(),
    };
  } else if (!show && pendingEmps.length && pendingPrize) {
    ov = {
      prize: pendingPrize,
      codes: pendingEmps.map(codeOf),
      names: pendingEmps.map(nameOf),
      departments: pendingEmps.map((e) => e?.department || ""),
      mode: "result",
      actions: true,
      page,
      onPage: setPage,
    };
  } else if (!show && viewId) {
    const vp = prizes.find((p) => p.id === viewId);
    if (vp) {
      const ws = winnersOf(vp.id);
      ov = {
        prize: vp,
        codes: ws.map(codeOf),
        names: ws.map(nameOf),
        departments: ws.map((e) => e?.department || ""),
        mode: "view",
        page: vPage,
        onPage: setVPage,
        onClose: () => setViewId(null),
      };
    }
  }

  const bgStyle = bg
    ? {
        backgroundImage: `linear-gradient(rgba(40,5,12,.45), rgba(40,5,12,.72)), url(${img(bg.image)})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }
    : undefined;

  return (
    <div className="game" style={bgStyle}>
      {!ready && (
        <div className="gate">
          <h1>{t("app.title")}</h1>
          <p>{t("game.gateText")}</p>
          <button className="gold" onClick={() => setReady(true)}>
            {t("game.gateBtn")}
          </button>
          <div style={{ marginTop: "1em" }}>
            <LangSwitch />
          </div>
        </div>
      )}

      <header>
        <h1>{t("app.title")}</h1>
        <div className="tools">
          <span
            className={"dot " + (online ? "on" : "off")}
            title={online ? t("game.connected") : t("game.disconnected")}
          />
          <span className="count">
            {t("game.eligible", {
              n: eligible.length,
              total: employees.length,
            })}
          </span>
          <LangSwitch />
          <button
            type="button"
            className={muted ? "off" : ""}
            aria-pressed={muted}
            onClick={toggleMute}
          >
            <svg
              width="1.1em"
              height="1.1em"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M11 5 6 9H3v6h3l5 4V5z" />
              {muted ? (
                <path d="m16 9 5 6m0-6-5 6" />
              ) : (
                <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
              )}
            </svg>{" "}
            {t("game.sound")}: {muted ? t("game.off") : t("game.on")}
          </button>
          <button type="button" onClick={fullscreen}>
            {t("game.fullscreen")}
          </button>
          <Link to="/admin">{t("game.admin")}</Link>
        </div>
      </header>

      <main className="two">
        <aside className="col">
          <h2>{t("game.prizes")}</h2>
          <div className="colbody">
            {prizes.map((p) => {
              const pct = p.total_qty
                ? Math.round((p.remaining / p.total_qty) * 100)
                : 0;
              return (
                <div
                  key={p.id}
                  title={t("game.viewResults")}
                  className={
                    "prize " +
                    (p.remaining <= 0 ? "done " : "") +
                    (idlePrize?.id === p.id && !show ? "live" : "")
                  }
                  onClick={() => openView(p.id)}
                >
                  <b>{p.name}</b>
                  <span>
                    {t("game.remain", { n: p.remaining, total: p.total_qty })}
                  </span>
                  <i className="pbar">
                    <u style={{ width: pct + "%" }} />
                  </i>
                </div>
              );
            })}
            {!prizes.length && <p className="empty">{t("game.noPrizes")}</p>}
          </div>
        </aside>

        <section className="center">
          <div className="cwrap">{center}</div>
        </section>
      </main>

      {ov && (
        <ResultsOverlay
          {...ov}
          bgStyle={bgStyle}
          onConfirm={onConfirm}
          onSkip={onSkip}
        />
      )}
    </div>
  );
}
