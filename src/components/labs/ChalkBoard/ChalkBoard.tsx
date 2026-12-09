"use client";

import { useEffect, useRef, useState } from "react";
import styles from "@/components/labs/ChalkBoard/ChalkBoard.module.scss";

const CHALK = "229, 223, 209"; // beige ($bg) — the board is always black, in both themes
const WIDTH = 7; // stroke width in CSS px (one size)
const WIPE_MS = 550;
const EXPORT_MAX_W = 1600; // px — keeps the emailed PNG small

type SendState = "idle" | "form" | "sending" | "sent" | "error";

type Point = { x: number; y: number };

/**
 * LAB 03 — a black chalkboard. Draw with mouse, pen or finger; "Wipe" clears it with a
 * sweep. Drawings stay in this browser only (nothing is uploaded).
 *
 * Chalk look: each segment is a solid beige line, then tiny holes are punched along it
 * (clearRect) and faint dust is sprinkled at the edges, so the stroke reads grainy.
 * Coordinates use offsetX/offsetY and offsetWidth, which ignore CSS transforms — so it
 * keeps working while the menu has scaled the site down.
 *
 * On touch screens the board starts locked so swiping over it still scrolls the page:
 * tap "Doodle" to draw, "Done" to hand scrolling back.
 *
 * "Send" asks for an optional name and posts the drawing (PNG on the black board) to
 * /api/doodle, which emails it to Linda.
 */
export function ChalkBoard({
  prompt = "Leave me a doodle",
}: {
  prompt?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [coarse, setCoarse] = useState(false);
  const [active, setActive] = useState(false); // touch: drawing switched on
  const [blank, setBlank] = useState(true);
  const [send, setSend] = useState<SendState>("idle");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const honeypot = useRef<HTMLInputElement>(null);
  const drawing = useRef(false);
  const last = useRef<Point | null>(null);

  const canDraw = !coarse || active;

  // Touch screens start locked (decided on the client, so the server render stays neutral)
  useEffect(() => {
    const query = window.matchMedia("(pointer: coarse)");
    const update = () => setCoarse(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Size the bitmap to the layout size × DPR; keep the drawing when the size changes
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(el.offsetWidth * dpr);
      const h = Math.round(el.offsetHeight * dpr);
      // Hidden (e.g. the page is kept in the background after navigating):
      // keep the bitmap and the drawing as they are
      if (w === 0 || h === 0) return;
      if (w === el.width && h === el.height) return;
      const copy = document.createElement("canvas");
      copy.width = el.width;
      copy.height = el.height;
      if (copy.width && copy.height) copy.getContext("2d")?.drawImage(el, 0, 0);
      el.width = w;
      el.height = h;
      const ctx = el.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (copy.width && copy.height)
        ctx.drawImage(copy, 0, 0, copy.width / dpr, copy.height / dpr);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const chalkSegment = (a: Point, b: Point) => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = WIDTH;
    ctx.strokeStyle = `rgba(${CHALK}, 0.9)`;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    // Grain: punch small holes along the stroke, sprinkle dust at its edges
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.round(dist / 2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t;
      for (let k = 0; k < 2; k++) {
        const s = Math.random() * 1.6 + 0.4;
        ctx.clearRect(
          x + (Math.random() - 0.5) * WIDTH * 1.1,
          y + (Math.random() - 0.5) * WIDTH * 1.1,
          s,
          s,
        );
      }
      if (Math.random() < 0.35) {
        ctx.fillStyle = `rgba(${CHALK}, ${0.15 + Math.random() * 0.2})`;
        const r = WIDTH * (0.6 + Math.random() * 0.5);
        const ang = Math.random() * Math.PI * 2;
        ctx.fillRect(x + Math.cos(ang) * r, y + Math.sin(ang) * r, 1, 1);
      }
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canDraw || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const p = { x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY };
    last.current = p;
    chalkSegment(p, { x: p.x + 0.1, y: p.y + 0.1 }); // a dot on a plain click
    setBlank(false);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || !last.current) return;
    // Coalesced events: every sample the device took between frames, for smooth curves
    const samples = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    for (const s of samples.length ? samples : [e.nativeEvent]) {
      const p = { x: s.offsetX, y: s.offsetY };
      chalkSegment(last.current, p);
      last.current = p;
    }
  };

  const endStroke = () => {
    drawing.current = false;
    last.current = null;
  };

  // Wipe: a sweep from left to right, like a sponge
  const wipe = () => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduce) {
      ctx.clearRect(0, 0, w, h);
      setBlank(true);
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / WIPE_MS);
      const eased = 1 - (1 - t) ** 3;
      ctx.clearRect(0, 0, w * eased + 40, h);
      if (t < 1) requestAnimationFrame(tick);
      else setBlank(true);
    };
    requestAnimationFrame(tick);
  };

  // The drawing on the black board, as a PNG data URL (scaled down if large)
  const exportPng = () => {
    const el = canvas.current;
    if (!el) return null;
    const scale = Math.min(1, EXPORT_MAX_W / el.width);
    const out = document.createElement("canvas");
    out.width = Math.round(el.width * scale);
    out.height = Math.round(el.height * scale);
    const ctx = out.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#0d0d0d";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(el, 0, 0, out.width, out.height);
    return out.toDataURL("image/png");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const image = exportPng();
    if (!image) return;
    setSend("sending");
    setError("");
    try {
      const res = await fetch("/api/doodle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image,
          name,
          website: honeypot.current?.value ?? "",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Couldn't send. Try again.");
      setSend("sent");
      setName("");
      // Show the thank-you for a moment, then clean the board for the next doodle
      window.setTimeout(() => {
        wipe();
        setSend("idle");
      }, 2200);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn't send. Try again.",
      );
      setSend("error");
    }
  };

  return (
    <div className={styles.board} data-active={canDraw || undefined}>
      <canvas
        ref={canvas}
        className={styles.canvas}
        aria-label="Chalkboard — draw with the mouse, a pen or your finger"
        role="img"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endStroke}
        onPointerCancel={endStroke}
        onLostPointerCapture={endStroke}
      />

      <p
        className={styles.prompt}
        data-hidden={(!blank && send !== "sent") || undefined}
        aria-hidden={send !== "sent"}
      >
        {send === "sent" ? "Sent — thanks!" : prompt}
      </p>

      {(send === "form" || send === "sending" || send === "error") && (
        <form className={styles.sendForm} onSubmit={submit}>
          <label className={styles.srOnly} htmlFor="doodle-name">
            Your name (optional)
          </label>
          <input
            id="doodle-name"
            className={styles.input}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name (optional)"
            maxLength={60}
            autoComplete="name"
            autoFocus
          />
          {/* Honeypot — hidden from people, bots fill it in */}
          <input
            ref={honeypot}
            className={styles.honeypot}
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden
          />
          <button
            type="submit"
            className={`${styles.button} ${styles.primary}`}
            disabled={send === "sending"}
          >
            {send === "sending" ? "Sending…" : "Send →"}
          </button>
          <button
            type="button"
            className={styles.button}
            onClick={() => setSend("idle")}
            disabled={send === "sending"}
          >
            Cancel
          </button>
          {send === "error" && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
        </form>
      )}

      {send === "idle" && (
        <div className={styles.controls}>
          {coarse && (
            <button
              type="button"
              className={styles.button}
              onClick={() => setActive((v) => !v)}
              aria-pressed={active}
            >
              {active ? "Done" : "Doodle"}
            </button>
          )}
          <button
            type="button"
            className={styles.button}
            onClick={wipe}
            disabled={blank}
          >
            Wipe
          </button>
          <button
            type="button"
            className={`${styles.button} ${styles.primary}`}
            onClick={() => setSend("form")}
            disabled={blank}
          >
            Send
          </button>
        </div>
      )}
    </div>
  );
}
