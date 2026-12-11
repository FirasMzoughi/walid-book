"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { readingKey } from "@/lib/format";
import { Icon } from "./icons";
import { useUI } from "./UIProvider";

type View = { scale: number; x: number; y: number };

const PAD = 20; // space around the page when it is fitted
const DOCK = 76; // room kept free under the page for the floating toolbar
const ZOOM_RANGE = [1, 5] as const; // relative to "fit page": never smaller than the screen allows
const WHEEL_TURN_MS = 450; // at fit size, one wheel flick turns one page
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Pages arrive from the server as watermarked pictures and are painted on a canvas:
 * the PDF itself never reaches the browser.
 */
export function Reader({
  userId,
  bookId,
  title,
  pages,
  back,
}: {
  userId: number;
  bookId: number;
  title: string;
  pages: number;
  /** Where the back arrow leads: the reader's books, or the admin's class page. */
  back: string;
}) {
  const { t, locale } = useUI();
  const rtl = locale === "ar";

  const [page, setPage] = useState<number | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [painted, setPainted] = useState(false);
  const [view, setView] = useState<View>({ scale: 1, x: 0, y: 0 });
  const [fitScale, setFitScale] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [immersive, setImmersive] = useState(false);

  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const cache = useRef(new Map<number, Promise<Blob>>());
  const lastWheelTurn = useRef(0);

  // Open where this reader stopped last time, then keep remembering.
  useEffect(() => {
    const saved = Number(localStorage.getItem(readingKey(userId, bookId)));
    setPage(Number.isInteger(saved) && saved > 0 ? clamp(saved, 1, pages) : 1);
  }, [userId, bookId, pages]);

  useEffect(() => {
    if (page) localStorage.setItem(readingKey(userId, bookId), String(page));
  }, [userId, bookId, page]);

  const goTo = useCallback((target: number) => setPage(clamp(Math.round(target) || 1, 1, pages)), [pages]);

  /**
   * Keeps the page on screen. Along each axis, a page smaller than the reading area stays
   * centred; a larger one can move only until its edge meets the area's edge.
   */
  const constrain = useCallback((view: View): View => {
    const area = stage.current;
    const sheet = canvas.current;
    if (!area || !sheet?.width) return view;
    const axis = (position: number, size: number, room: number) =>
      size <= room - 2 * PAD ? (room - size) / 2 : clamp(position, room - size - PAD, PAD);
    return {
      scale: view.scale,
      x: axis(view.x, sheet.width * view.scale, area.clientWidth),
      y: axis(view.y, sheet.height * view.scale, area.clientHeight - DOCK),
    };
  }, []);

  const fit = useCallback(() => {
    const area = stage.current;
    const sheet = canvas.current;
    if (!area || !sheet?.width) return;
    const room = { w: area.clientWidth - 2 * PAD, h: area.clientHeight - 2 * PAD - DOCK };
    const scale = Math.min(room.w / sheet.width, room.h / sheet.height);
    setFitScale(scale);
    setView({
      scale,
      x: (area.clientWidth - sheet.width * scale) / 2,
      y: PAD + (room.h - sheet.height * scale) / 2,
    });
  }, []);

  /** Zoom by `factor`, keeping the stage point (px, py) still — the centre by default. */
  const zoomAt = useCallback(
    (factor: number, px?: number, py?: number) => {
      const area = stage.current;
      if (!area) return;
      const cx = px ?? area.clientWidth / 2;
      const cy = py ?? area.clientHeight / 2;
      setView((current) => {
        const scale = clamp(current.scale * factor, fitScale * ZOOM_RANGE[0], fitScale * ZOOM_RANGE[1]);
        const ratio = scale / current.scale;
        return constrain({ scale, x: cx - (cx - current.x) * ratio, y: cy - (cy - current.y) * ratio });
      });
    },
    [fitScale, constrain],
  );

  const pan = useCallback(
    (dx: number, dy: number) => setView((current) => constrain({ ...current, x: current.x + dx, y: current.y + dy })),
    [constrain],
  );

  const load = useCallback(
    (n: number) => {
      let request = cache.current.get(n);
      if (!request) {
        request = fetch(`/api/books/${bookId}/page/${n}`, { headers: { "x-reader": "1" }, cache: "no-store" }).then(
          (response) => {
            if (!response.ok) throw new Error(`page ${n}: ${response.status}`);
            return response.blob();
          },
        );
        request.catch(() => cache.current.delete(n));
        cache.current.set(n, request);
      }
      return request;
    },
    [bookId],
  );

  useEffect(() => {
    if (page === null) return;
    let cancelled = false;
    setStatus("loading");
    load(page)
      .then((blob) => createImageBitmap(blob))
      .then((bitmap) => {
        const sheet = canvas.current;
        if (cancelled || !sheet) return bitmap.close();
        sheet.width = bitmap.width;
        sheet.height = bitmap.height;
        sheet.getContext("2d")?.drawImage(bitmap, 0, 0);
        bitmap.close();
        fit();
        setPainted(true);
        setStatus("ready");
      })
      .catch(() => !cancelled && setStatus("error"));

    // Fetch the neighbours ahead of time; forget pages that are far away.
    for (const n of [page + 1, page - 1]) if (n >= 1 && n <= pages) load(n).catch(() => {});
    for (const n of cache.current.keys()) if (Math.abs(n - page) > 2) cache.current.delete(n);

    return () => {
      cancelled = true;
    };
  }, [page, attempt, pages, load, fit]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && (key === "s" || key === "p")) {
        event.preventDefault();
        return;
      }
      if (event.target instanceof HTMLInputElement || page === null) return;
      const forward = rtl ? "arrowleft" : "arrowright";
      const backward = rtl ? "arrowright" : "arrowleft";
      if (key === forward || key === "pagedown" || key === " ") goTo(page + 1);
      else if (key === backward || key === "pageup") goTo(page - 1);
      else if (key === "home") goTo(1);
      else if (key === "end") goTo(pages);
      else if (key === "+" || key === "=") zoomAt(1.2);
      else if (key === "-") zoomAt(1 / 1.2);
      else if (key === "0") fit();
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", fit);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", fit);
    };
  }, [page, pages, rtl, goTo, zoomAt, fit]);

  const zoomedIn = view.scale > fitScale * 1.01;

  // Ctrl + wheel (and trackpad pinch) zooms. Otherwise the wheel scrolls a zoomed page,
  // or turns the page when it already fits. Needs a non-passive listener.
  useEffect(() => {
    const area = stage.current;
    if (!area) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      if (event.ctrlKey) {
        const box = area.getBoundingClientRect();
        zoomAt(Math.exp(-event.deltaY / 300), event.clientX - box.left, event.clientY - box.top);
      } else if (zoomedIn) {
        pan(-event.deltaX, -event.deltaY);
      } else if (Math.abs(event.deltaY) > 20 && event.timeStamp - lastWheelTurn.current > WHEEL_TURN_MS) {
        lastWheelTurn.current = event.timeStamp;
        setPage((current) => current && clamp(current + Math.sign(event.deltaY), 1, pages));
      }
    };
    area.addEventListener("wheel", onWheel, { passive: false });
    return () => area.removeEventListener("wheel", onWheel);
  }, [zoomAt, pan, zoomedIn, pages]);

  function onPointerDown(event: React.PointerEvent) {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    swipe.current = pointers.current.size === 1 ? { x: event.clientX, y: event.clientY } : null;
  }

  function onPointerMove(event: React.PointerEvent) {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    const next = { x: event.clientX, y: event.clientY };
    const other = [...pointers.current].find(([id]) => id !== event.pointerId)?.[1];
    pointers.current.set(event.pointerId, next);

    if (other) {
      // Two fingers: pinch around their midpoint.
      const before = Math.hypot(previous.x - other.x, previous.y - other.y);
      const after = Math.hypot(next.x - other.x, next.y - other.y);
      const box = event.currentTarget.getBoundingClientRect();
      if (before > 0) zoomAt(after / before, (next.x + other.x) / 2 - box.left, (next.y + other.y) / 2 - box.top);
    } else if (zoomedIn) {
      pan(next.x - previous.x, next.y - previous.y);
    }
  }

  function onPointerUp(event: React.PointerEvent) {
    pointers.current.delete(event.pointerId);
    const start = swipe.current;
    swipe.current = null;
    // At fit size the page doesn't move; a horizontal swipe or drag turns it, in the reading direction.
    if (!start || page === null || zoomedIn) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) goTo(page + ((dx < 0) !== rtl ? 1 : -1));
  }

  /**
   * Hides the top bar so the page gets the whole window, and also asks for real
   * full screen. Some browsers (iPhone, embedded ones) refuse or ignore that
   * request, so the button must still do something without it.
   */
  const toggleFullscreen = () => {
    if (immersive) {
      setImmersive(false);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } else {
      setImmersive(true);
      root.current?.requestFullscreen?.().catch(() => {});
    }
  };

  // Leaving real full screen (Esc, system gesture) brings the top bar back.
  useEffect(() => {
    const onChange = () => !document.fullscreenElement && setImmersive(false);
    const onEscape = (event: KeyboardEvent) => event.key === "Escape" && setImmersive(false);
    document.addEventListener("fullscreenchange", onChange);
    window.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      window.removeEventListener("keydown", onEscape);
    };
  }, []);

  // The reading area changes height with the top bar: fit the page again.
  useEffect(() => fit(), [immersive, fit]);

  const tool = (label: string, icon: React.ReactNode, onClick: () => void, disabled = false) => (
    <button type="button" className="icon-btn" title={label} aria-label={label} onClick={onClick} disabled={disabled}>
      {icon}
    </button>
  );

  const block = (event: React.SyntheticEvent) => event.preventDefault();

  return (
    <div ref={root} className={immersive ? "reader immersive" : "reader"} onContextMenu={block} onDragStart={block}>
      <header className="reader-top">
        <Link href={back} className="icon-btn" aria-label={t.back} title={t.back}>
          <Icon.ArrowBack />
        </Link>
        <div className="reader-title">
          <strong dir="auto">{title}</strong>
          <small>
            {t.page} {page ?? "–"} {t.of} {pages}
          </small>
        </div>
        <span className="reader-lock" title={t.protectedHint}>
          <Icon.Lock />
          <span>{t.protectedNote}</span>
        </span>
        {tool(t.fullscreen, <Icon.Expand />, toggleFullscreen)}
        <div className="reader-progress" style={{ width: `${((page ?? 0) / pages) * 100}%` }} />
      </header>

      <div className="reader-body">
        {immersive && (
          <button
            type="button"
            className="icon-btn reader-exit"
            title={t.dismiss}
            aria-label={t.dismiss}
            onClick={toggleFullscreen}
          >
            <Icon.X />
          </button>
        )}
        <div
          ref={stage}
          className="stage"
          dir="ltr"
          data-busy={painted && status === "loading"}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onDoubleClick={fit}
        >
          <canvas
            ref={canvas}
            style={{
              transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
              visibility: painted ? "visible" : "hidden",
            }}
          />
        </div>

        {status === "loading" && !painted && (
          <div className="stage-status">
            <span className="spinner large" />
          </div>
        )}
        {status === "error" && (
          <div className="stage-status">
            <p>{t.pageError}</p>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                if (page) cache.current.delete(page);
                setAttempt((n) => n + 1);
              }}
            >
              {t.retry}
            </button>
          </div>
        )}

        <div className="dock">
          {tool(t.previous, <Icon.ChevronStart />, () => page && goTo(page - 1), !page || page <= 1)}
          <label className="dock-page">
            <input
              key={page}
              type="number"
              inputMode="numeric"
              min={1}
              max={pages}
              defaultValue={page ?? ""}
              aria-label={t.page}
              onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
              onBlur={(event) => goTo(Number(event.currentTarget.value))}
            />
            <span>/ {pages}</span>
          </label>
          {tool(t.next, <Icon.ChevronEnd />, () => page && goTo(page + 1), !page || page >= pages)}
          <span className="dock-sep" />
          {tool(t.zoomOut, <Icon.ZoomOut />, () => zoomAt(1 / 1.25), !zoomedIn)}
          <span className="dock-zoom">{Math.round((view.scale / fitScale) * 100)}%</span>
          {tool(t.zoomIn, <Icon.ZoomIn />, () => zoomAt(1.25), view.scale >= fitScale * ZOOM_RANGE[1] * 0.999)}
          {tool(t.fit, <Icon.Fit />, fit, !zoomedIn)}
        </div>
      </div>
    </div>
  );
}
