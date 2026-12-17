import type { CSSProperties } from "react";

const PIECES = [
  { tx: "-74px", ty: "-68px", rot: "-140deg", color: "#10b981", delay: "0ms" },
  { tx: "-44px", ty: "-86px", rot: "110deg", color: "#0d9488", delay: "40ms" },
  { tx: "0px", ty: "-92px", rot: "-90deg", color: "#f59e0b", delay: "20ms" },
  { tx: "46px", ty: "-84px", rot: "130deg", color: "#6366f1", delay: "50ms" },
  { tx: "76px", ty: "-62px", rot: "-155deg", color: "#10b981", delay: "10ms" },
  { tx: "-62px", ty: "-34px", rot: "95deg", color: "#38bdf8", delay: "70ms" },
  { tx: "64px", ty: "-30px", rot: "-115deg", color: "#f43f5e", delay: "60ms" },
  { tx: "-22px", ty: "-72px", rot: "160deg", color: "#a855f7", delay: "30ms" },
  { tx: "24px", ty: "-70px", rot: "-125deg", color: "#14b8a6", delay: "45ms" },
];

export default function MasteryConfetti() {
  if (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return null;
  }

  return (
    <div
      className="pointer-events-none relative h-0 w-full flex justify-center overflow-visible"
      aria-hidden="true"
    >
      {PIECES.map((p, i) => (
        <span
          key={i}
          className="absolute w-2.5 h-2.5 rounded-sm animate-confetti-piece"
          style={
            {
              backgroundColor: p.color,
              animationDelay: p.delay,
              "--tx": p.tx,
              "--ty": p.ty,
              "--rot": p.rot,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
