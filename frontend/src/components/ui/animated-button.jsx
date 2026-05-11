import React, { useEffect, useRef } from "react";

export function AnimatedButton({ label = "Get Started", href = "#", onClick }) {
  const glowRef = useRef(null);

  useEffect(() => {
    const glow = glowRef.current;
    if (!glow) return;

    const onMove = (e) => {
      const x = (e.clientX / window.innerWidth) * 100;
      const y = (e.clientY / window.innerHeight) * 100;
      glow.style.transform = `translate(-${50 - (x - 50) / 5}%, -${50 - (y - 50) / 5}%)`;
    };

    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  const handleClick = (e) => {
    if (onClick) {
      e.preventDefault();
      onClick();
    }
  };

  const baseClass =
    "relative inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-xl border border-white/25 shadow-[0_10px_30px_rgba(0,0,0,0.25)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/20 hover:border-white/40 focus:outline-none focus:ring-2 focus:ring-sky-200/60";

  return (
    <div className="relative inline-flex items-center justify-center group">
      <style>{`
        @keyframes subtlePulse {
          0%, 100% { opacity: 0.35; }
          50% { opacity: 0.55; }
        }
      `}</style>
      <div
        ref={glowRef}
        className="pointer-events-none absolute w-[220%] h-[220%] rounded-full bg-gradient-to-r from-indigo-500 via-sky-400 to-emerald-400 blur-3xl opacity-50"
        style={{
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          transition: "transform 150ms ease-out",
          animation: "subtlePulse 6s ease-in-out infinite",
        }}
      />
      {onClick ? (
        <button type="button" className={baseClass} onClick={handleClick}>
          {label}
        </button>
      ) : (
        <a role="button" className={baseClass} href={href}>
          {label}
        </a>
      )}
    </div>
  );
}
