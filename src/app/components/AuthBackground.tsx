import { useEffect, useRef } from "react";

interface AuthBackgroundProps {
  dark: boolean;
}

interface RibbonConfig {
  yBase: number;
  amp: number;
  freq: number;
  speed: number;
  phase: number;
  width: number;
  fillAlpha: number;
  strokeAlpha: number;
  hue: "teal" | "indigo" | "emerald";
}

const SILK_RIBBONS: RibbonConfig[] = [
  { yBase: 0.18, amp: 34, freq: 0.0026, speed: 0.00055, phase: 0.0, width: 1.8, fillAlpha: 0.06, strokeAlpha: 0.22, hue: "teal" },
  { yBase: 0.30, amp: 44, freq: 0.0021, speed: -0.00042, phase: 1.3, width: 1.4, fillAlpha: 0.05, strokeAlpha: 0.18, hue: "indigo" },
  { yBase: 0.46, amp: 38, freq: 0.0029, speed: 0.00048, phase: 2.5, width: 2.0, fillAlpha: 0.07, strokeAlpha: 0.26, hue: "emerald" },
  { yBase: 0.62, amp: 48, freq: 0.0019, speed: -0.00038, phase: 3.7, width: 1.5, fillAlpha: 0.05, strokeAlpha: 0.19, hue: "teal" },
  { yBase: 0.78, amp: 36, freq: 0.0024, speed: 0.00052, phase: 4.9, width: 1.7, fillAlpha: 0.06, strokeAlpha: 0.22, hue: "indigo" },
  { yBase: 0.90, amp: 28, freq: 0.0031, speed: -0.00046, phase: 5.8, width: 1.3, fillAlpha: 0.05, strokeAlpha: 0.16, hue: "emerald" },
];

function getRibbonRgb(hue: RibbonConfig["hue"]): [number, number, number] {
  if (hue === "emerald") return [4, 120, 87];
  if (hue === "indigo") return [67, 56, 202];
  return [15, 118, 110];
}

export function AuthBackground({ dark }: AuthBackgroundProps) {
  const wavesCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const constellationCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const aurora1Ref = useRef<HTMLDivElement | null>(null);
  const aurora2Ref = useRef<HTMLDivElement | null>(null);
  const aurora3Ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (dark) {
      const canvas = constellationCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      let width = window.innerWidth;
      let height = window.innerHeight;
      let dpr = Math.min(window.devicePixelRatio || 1, 2);

      const resize = () => {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();

      const mouse = { x: -9999, y: -9999 };
      const nodes = Array.from({ length: 42 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        r: Math.random() * 1.8 + 1.2,
      }));

      const onMouseMove = (e: MouseEvent) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
      };
      const onMouseLeave = () => {
        mouse.x = -9999;
        mouse.y = -9999;
      };

      window.addEventListener("resize", resize);
      window.addEventListener("mousemove", onMouseMove, { passive: true });
      window.addEventListener("mouseleave", onMouseLeave);

      let rafId = 0;
      const draw = () => {
        ctx.clearRect(0, 0, width, height);
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          if (!reducedMotion) {
            const dxm = mouse.x - n.x;
            const dym = mouse.y - n.y;
            const dm = Math.hypot(dxm, dym);
            if (dm < 180 && dm > 1) {
              n.x += (dxm / dm) * 0.45;
              n.y += (dym / dm) * 0.45;
            }
            n.x += n.vx;
            n.y += n.vy;
            if (n.x < 0 || n.x > width) n.vx *= -1;
            if (n.y < 0 || n.y > height) n.vy *= -1;
          }

          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(94, 234, 212, 0.45)";
          ctx.fill();

          for (let j = i + 1; j < nodes.length; j++) {
            const m = nodes[j];
            const dist = Math.hypot(n.x - m.x, n.y - m.y);
            if (dist < 135) {
              ctx.beginPath();
              ctx.moveTo(n.x, n.y);
              ctx.lineTo(m.x, m.y);
              ctx.strokeStyle = `rgba(94, 234, 212, ${((1 - dist / 135) * 0.18).toFixed(3)})`;
              ctx.lineWidth = 1;
              ctx.stroke();
            }
          }
        }
        if (!reducedMotion) {
          rafId = window.requestAnimationFrame(draw);
        }
      };
      draw();

      return () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        window.removeEventListener("resize", resize);
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseleave", onMouseLeave);
      };
    }

    const canvas = wavesCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const mouse = { x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5, active: false };
    let swell = 0;
    let swellX = 0.5;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const onMouseMove = (e: MouseEvent) => {
      mouse.targetX = e.clientX / Math.max(width, 1);
      mouse.targetY = e.clientY / Math.max(height, 1);
      mouse.active = true;

      if (!reducedMotion && aurora1Ref.current && aurora2Ref.current && aurora3Ref.current) {
        const nx = (mouse.targetX - 0.5) * 2;
        const ny = (mouse.targetY - 0.5) * 2;
        aurora1Ref.current.style.transform = `translate3d(${(nx * 20).toFixed(1)}px, ${(ny * 16).toFixed(1)}px, 0)`;
        aurora2Ref.current.style.transform = `translate3d(${(nx * -24).toFixed(1)}px, ${(ny * 18).toFixed(1)}px, 0)`;
        aurora3Ref.current.style.transform = `translate3d(${(nx * 16).toFixed(1)}px, ${(ny * -20).toFixed(1)}px, 0)`;
      }
    };
    const onMouseLeave = () => {
      mouse.active = false;
    };
    const onClick = (e: MouseEvent) => {
      if (reducedMotion) return;
      swell = 1;
      swellX = e.clientX / Math.max(width, 1);
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("mouseleave", onMouseLeave);
    window.addEventListener("click", onClick);

    let rafId = 0;
    const drawFrame = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      mouse.x += (mouse.targetX - mouse.x) * 0.08;
      mouse.y += (mouse.targetY - mouse.y) * 0.08;
      swell *= 0.94;

      const step = Math.max(16, Math.floor(width / 56));
      for (let r = 0; r < SILK_RIBBONS.length; r++) {
        const rb = SILK_RIBBONS[r];
        const [cr, cg, cb] = getRibbonRgb(rb.hue);
        const baseY = rb.yBase * height;

        const points: Array<{ x: number; y: number }> = [];
        for (let x = -step; x <= width + step; x += step) {
          const xNorm = x / Math.max(width, 1);
          const primaryWave = Math.sin(x * rb.freq + now * rb.speed + rb.phase) * rb.amp;
          const harmonicWave =
            Math.cos(x * rb.freq * 1.75 - now * rb.speed * 1.3 + rb.phase) * (rb.amp * 0.42);

          let cursorPull = 0;
          if (mouse.active) {
            const dx = xNorm - mouse.x;
            const dy = baseY / Math.max(height, 1) - mouse.y;
            const dist = Math.hypot(dx * 1.3, dy);
            if (dist < 0.42) {
              const influence = Math.pow(1 - dist / 0.42, 2);
              cursorPull = (mouse.y * height - baseY) * 0.38 * influence;
            }
          }

          let clickSwell = 0;
          if (swell > 0.02) {
            const dxSwell = Math.abs(xNorm - swellX);
            const envelope = Math.exp(-dxSwell * dxSwell * 14);
            clickSwell = Math.sin((1 - swell) * Math.PI * 3 + r * 0.6) * 42 * swell * envelope;
          }

          points.push({ x, y: baseY + primaryWave + harmonicWave + cursorPull + clickSwell });
        }

        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length - 1; i++) {
          const xc = (points[i].x + points[i + 1].x) / 2;
          const yc = (points[i].y + points[i + 1].y) / 2;
          ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
        }
        const last = points[points.length - 1];
        ctx.lineTo(last.x, last.y);

        const grad = ctx.createLinearGradient(0, baseY - rb.amp, width, baseY + rb.amp);
        grad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${(rb.strokeAlpha * 0.35).toFixed(3)})`);
        grad.addColorStop(0.5, `rgba(${cr}, ${cg}, ${cb}, ${rb.strokeAlpha.toFixed(3)})`);
        grad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, ${(rb.strokeAlpha * 0.35).toFixed(3)})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = rb.width;
        ctx.stroke();

        ctx.lineTo(width + step, height);
        ctx.lineTo(-step, height);
        ctx.closePath();
        const fillGrad = ctx.createLinearGradient(0, baseY - rb.amp, 0, Math.min(height, baseY + 260));
        fillGrad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${rb.fillAlpha.toFixed(3)})`);
        fillGrad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
        ctx.fillStyle = fillGrad;
        ctx.fill();
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(1200);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseleave", onMouseLeave);
      window.removeEventListener("click", onClick);
    };
  }, [dark]);

  return (
    <>
      {!dark && (
        <>
          <canvas
            ref={wavesCanvasRef}
            aria-hidden="true"
            className="fixed inset-0 w-full h-full pointer-events-none z-0"
          />
          <div aria-hidden="true" className="fixed inset-0 overflow-hidden pointer-events-none z-0">
            <div
              ref={aurora1Ref}
              className="aurora-orb -top-24 -left-24 w-[420px] h-[420px] bg-[#0F766E]/15"
            />
            <div
              ref={aurora2Ref}
              className="aurora-orb top-1/3 -right-24 w-[380px] h-[380px] bg-[#4338CA]/10"
            />
            <div
              ref={aurora3Ref}
              className="aurora-orb -bottom-28 left-1/3 w-[440px] h-[440px] bg-[#047857]/12"
            />
          </div>
        </>
      )}
      {dark && (
        <canvas
          ref={constellationCanvasRef}
          aria-hidden="true"
          className="fixed inset-0 w-full h-full pointer-events-none z-0"
        />
      )}
    </>
  );
}
