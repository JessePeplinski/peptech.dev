import { useEffect, useRef } from "react";
import s from "./wrapped.module.css";

export function Count({ value, duration = 1100 }: { value: number; duration?: number }) {
  const node = useRef<HTMLSpanElement>(null);
  const label = value.toLocaleString("en-US");
  useEffect(() => {
    const el = node.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now() + 240;
    let frame = 0;
    function tick(now: number) {
      const t = Math.max(0, Math.min(1, (now - start) / duration));
      const progress = duration > 2000 ? t * (2 - t) : 1 - (1 - t) ** 3;
      if (el) el.textContent = Math.floor(value * progress).toLocaleString("en-US");
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    tick(start);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);
  return (
    <span className={s.counter}>
      <span className={s.reserve}>{label}</span>
      <span ref={node} aria-hidden="true">{label}</span>
    </span>
  );
}

export function Confetti({ delay = 1.45 }: { delay?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const scale = Math.min(devicePixelRatio, 2);
    el.width = w * scale;
    el.height = h * scale;
    ctx.scale(scale, scale);
    const colors = ["#ffb33e", "#fff4c4", "#ba99ff", "#8f60ff", "#62e1dc", "#ff87bd"];
    const pieces = Array.from({ length: 150 }, (_, i) => ({
      side: i % 2,
      color: colors[i % colors.length],
      delay: delay + Math.random() * 0.45,
      speed: 0.09 + Math.random() * 0.52,
      lift: 1.1 + Math.random() * 0.68,
      spin: Math.random() * 10 + 4,
      size: 4 + Math.random() * 6,
    }));
    const start = performance.now();
    let frame = 0;
    const draw = (now: number) => {
      ctx.clearRect(0, 0, w, h);
      const elapsed = (now - start) / 1000;
      for (const p of pieces) {
        const t = elapsed - p.delay;
        if (t < 0) continue;
        const x = w * (p.side + (p.side ? -1 : 1) * p.speed * (1 - Math.exp(-t * 1.6)));
        const y = h * (0.86 - p.lift * t + 0.65 * t * t);
        ctx.save();
        ctx.translate(x + Math.sin(t * p.spin) * 12, y);
        ctx.rotate(t * p.spin);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -2, p.size, Math.cos(t * p.spin) * 5);
        ctx.restore();
      }
      if (elapsed < delay + 3.75) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [delay]);
  return <canvas className={s.confetti} ref={canvas} aria-hidden="true" />;
}

export function ParticleHeart() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const particles = Array.from({ length: 840 }, (_, i) => {
      const angle = i * Math.PI * 2 / 840;
      const radius = i % 3 ? 0.91 + Math.random() * .1 : Math.sqrt(Math.random());
      return {
        x: 400 + 330 * radius * Math.sin(angle) ** 3,
        y: 352 - 20 * radius * (13 * Math.cos(angle) - 5 * Math.cos(2 * angle)
          - 2 * Math.cos(3 * angle) - Math.cos(4 * angle)),
        dx: (Math.random() - .5) * 1000,
        dy: (Math.random() - .5) * 1000,
        size: 1.7 + Math.random() * 4.2,
        delay: Math.random() * .5,
      };
    });
    const start = performance.now();
    let frame = 0;
    const draw = (now: number) => {
      const elapsed = reduced ? 3 : (now - start) / 1000;
      ctx.clearRect(0, 0, 800, 800);
      particles.forEach((p, i) => {
        const t = Math.max(0, Math.min(1, (elapsed - p.delay) / 1.15));
        const distance = (1 - t) ** 3;
        ctx.globalAlpha = Math.min(1, t * 3) * (.8 + .2 * Math.cos(i + elapsed * 5));
        ctx.fillStyle = ["#ffb849", "#ff75bf", "#ffdef8", "#af8aff"][i % 4];
        ctx.beginPath();
        ctx.arc(p.x + p.dx * distance, p.y + p.dy * distance, p.size, 0, 2 * Math.PI);
        ctx.fill();
      });
      if (elapsed < 2.8) frame = requestAnimationFrame(draw);
    };
    draw(start);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas ref={canvas} width={800} height={800} className={s.particleHeart} aria-hidden />;
}

export function RollingValue({ value }: { value: string }) {
  return (
    <span className={s.rolling} aria-hidden="true">
      {Array.from(value, (char, i) => /\d/.test(char) ? (
        <i key={i}>
          <b style={{ animationDelay: i * 32 + "ms" }}>
            {(Number(char) + 4) % 10}<br />{(Number(char) + 7) % 10}<br />{char}
          </b>
        </i>
      ) : char)}
    </span>
  );
}
