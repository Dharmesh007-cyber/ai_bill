import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ArrowRight, LockKeyhole, Mail, ShieldCheck, UserPlus, X } from "lucide-react";
import { cn } from "../../lib/utils";

function AppInput({ icon: Icon, label, placeholder, className = "", ...props }) {
  return (
    <label className="block w-full text-left">
      {label ? <span className="mb-2 block text-sm font-medium text-white/70">{label}</span> : null}
      <div className="relative">
        <input
          className={cn(
            "w-full rounded-full border border-white/10 bg-white/[0.04] px-5 py-3 pr-11 text-sm text-white",
            "outline-none backdrop-blur-[2px] transition placeholder:text-white/35 focus:border-white/25 focus:bg-white/[0.07]",
            className
          )}
          placeholder={placeholder}
          {...props}
        />
        {Icon ? (
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-white/45">
            <Icon size={17} />
          </span>
        ) : null}
      </div>
    </label>
  );
}

function ShaderPlane({ fragmentShader, uniforms }) {
  const meshRef = useRef(null);
  const { size } = useThree();

  const material = useMemo(() => {
    const nextUniforms = {
      u_time: { value: 0 },
      u_resolution: { value: new THREE.Vector2(size.width * 2, size.height * 2) },
      ...uniforms,
    };

    return new THREE.ShaderMaterial({
      vertexShader: `
        varying vec2 vUv;
        uniform vec2 u_resolution;
        void main() {
          vUv = uv;
          gl_Position = vec4(position, 1.0);
        }
      `,
      fragmentShader,
      uniforms: nextUniforms,
      transparent: true,
      glslVersion: THREE.GLSL3,
      blending: THREE.CustomBlending,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneFactor,
    });
  }, [fragmentShader, uniforms, size.height, size.width]);

  useEffect(() => {
    if (material.uniforms.u_resolution) {
      material.uniforms.u_resolution.value = new THREE.Vector2(size.width * 2, size.height * 2);
    }
  }, [material, size.height, size.width]);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    meshRef.current.material.uniforms.u_time.value = clock.getElapsedTime();
  });

  return (
    <mesh ref={meshRef}>
      <planeGeometry args={[2, 2]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}

function DotMatrix({ colors = [[255, 255, 255]], opacities, totalSize = 20, dotSize = 3, reverse = false }) {
  const normalizedColors = useMemo(() => {
    const base = colors.length === 1 ? [colors[0], colors[0], colors[0], colors[0], colors[0], colors[0]] : colors;
    const padded = [...base];
    while (padded.length < 6) padded.push(padded[padded.length - 1]);
    return padded.slice(0, 6).map((color) => new THREE.Vector3(color[0] / 255, color[1] / 255, color[2] / 255));
  }, [colors]);

  const uniforms = useMemo(
    () => ({
      u_colors: { value: normalizedColors },
      u_opacities: { value: opacities || [0.04, 0.06, 0.08, 0.12, 0.18, 0.28, 0.4, 0.55, 0.75, 1] },
      u_total_size: { value: totalSize },
      u_dot_size: { value: dotSize },
      u_reverse: { value: reverse ? 1 : 0 },
    }),
    [dotSize, normalizedColors, opacities, reverse, totalSize]
  );

  const fragmentShader = `
    precision mediump float;
    uniform float u_time;
    uniform float u_opacities[10];
    uniform vec3 u_colors[6];
    uniform float u_total_size;
    uniform float u_dot_size;
    uniform vec2 u_resolution;
    uniform int u_reverse;
    out vec4 fragColor;

    float PHI = 1.61803398874989484820459;

    float random(vec2 xy) {
      return fract(tan(distance(xy * PHI, xy) * 0.5) * xy.x);
    }

    void main() {
      vec2 fragCoord = gl_FragCoord.xy;
      vec2 st = fragCoord.xy;
      st.x -= abs(floor((mod(u_resolution.x, u_total_size) - u_dot_size) * 0.5));
      st.y -= abs(floor((mod(u_resolution.y, u_total_size) - u_dot_size) * 0.5));

      float opacity = step(0.0, st.x) * step(0.0, st.y);
      vec2 grid = vec2(int(st.x / u_total_size), int(st.y / u_total_size));

      float frequency = 5.0;
      float seed = random(grid);
      float rand = random(grid * floor((u_time / frequency) + seed + frequency));
      opacity *= u_opacities[int(rand * 10.0)];
      opacity *= 1.0 - step(u_dot_size / u_total_size, fract(st.x / u_total_size));
      opacity *= 1.0 - step(u_dot_size / u_total_size, fract(st.y / u_total_size));

      vec3 color = u_colors[int(seed * 6.0)];
      vec2 centerGrid = u_resolution / 2.0 / u_total_size;
      float distFromCenter = distance(centerGrid, grid);
      float intro = distFromCenter * 0.01 + (random(grid) * 0.15);
      float maxGridDist = distance(centerGrid, vec2(0.0, 0.0));
      float outro = (maxGridDist - distFromCenter) * 0.02 + (random(grid + 42.0) * 0.2);
      float t = u_time * 0.55;

      if (u_reverse == 1) {
        opacity *= 1.0 - step(outro, t);
      } else {
        opacity *= step(intro, t);
      }

      fragColor = vec4(color, opacity);
      fragColor.rgb *= fragColor.a;
    }
  `;

  return (
    <Canvas className="absolute inset-0 h-full w-full">
      <ShaderPlane fragmentShader={fragmentShader} uniforms={uniforms} />
    </Canvas>
  );
}

function CanvasRevealEffect({ reverse = false }) {
  return (
    <div className="relative h-full w-full bg-black">
      <DotMatrix
        colors={[
          [255, 255, 255],
          [222, 228, 234],
          [199, 209, 219],
        ]}
        dotSize={6}
        totalSize={22}
        reverse={reverse}
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,0,0,0.2)_0%,rgba(0,0,0,0.92)_74%)]" />
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black via-black/70 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black via-black/80 to-transparent" />
    </div>
  );
}

function AnimatedNavLink({ href, children }) {
  return (
    <a href={href} className="group relative inline-block h-5 overflow-hidden text-sm text-white/70">
      <div className="flex flex-col transition-transform duration-300 ease-out group-hover:-translate-y-1/2">
        <span>{children}</span>
        <span className="text-white">{children}</span>
      </div>
    </a>
  );
}

function MiniNavbar({ onModeChange, mode }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="fixed left-1/2 top-6 z-20 flex w-[calc(100%-2rem)] max-w-4xl -translate-x-1/2 flex-col rounded-2xl border border-white/10 bg-[#1f1f1f57] px-6 py-3 backdrop-blur-sm sm:w-auto sm:rounded-full">
      <div className="flex items-center justify-between gap-6 sm:gap-8">
        <div className="flex items-center gap-3">
          <div className="relative h-5 w-5">
            <span className="absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-gray-200 opacity-80" />
            <span className="absolute left-0 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-gray-200 opacity-80" />
            <span className="absolute right-0 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-gray-200 opacity-80" />
            <span className="absolute bottom-0 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-gray-200 opacity-80" />
          </div>
          <span className="text-sm font-semibold tracking-[0.18em] text-white">MomentextBill</span>
        </div>

        <nav className="hidden items-center space-x-6 sm:flex">
          <AnimatedNavLink href="#auth">Auth</AnimatedNavLink>
          <AnimatedNavLink href="#security">Security</AnimatedNavLink>
          <AnimatedNavLink href="#billing">Billing</AnimatedNavLink>
        </nav>

        <div className="hidden items-center gap-3 sm:flex">
          <button
            type="button"
            onClick={() => onModeChange("login")}
            className={cn(
              "rounded-full border px-4 py-2 text-sm transition-colors",
              mode === "login"
                ? "border-white/40 bg-white/10 text-white"
                : "border-white/10 bg-[rgba(31,31,31,0.62)] text-gray-300 hover:text-white"
            )}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => onModeChange("register")}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-semibold transition-all",
              mode === "register"
                ? "bg-gradient-to-br from-gray-100 to-gray-300 text-black"
                : "bg-white/5 text-white/75 hover:bg-white/10 hover:text-white"
            )}
          >
            Register
          </button>
        </div>

        <button
          type="button"
          className="flex h-8 w-8 items-center justify-center text-gray-300 sm:hidden"
          onClick={() => setIsOpen((v) => !v)}
          aria-label={isOpen ? "Close menu" : "Open menu"}
        >
          {isOpen ? "×" : "☰"}
        </button>
      </div>

      <div className={cn("overflow-hidden transition-all duration-300 sm:hidden", isOpen ? "max-h-52 pt-4 opacity-100" : "max-h-0 opacity-0")}>
        <div className="flex flex-col gap-3">
          <button type="button" onClick={() => onModeChange("login")} className="rounded-full border border-white/10 px-4 py-2 text-sm text-white/80">
            Sign In
          </button>
          <button type="button" onClick={() => onModeChange("register")} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-black">
            Register
          </button>
        </div>
      </div>
    </header>
  );
}

export default function LoginOne({
  mode = "login",
  email,
  password,
  busy,
  error,
  onClose,
  onEmailChange,
  onPasswordChange,
  onModeChange,
  onSubmit,
}) {
  const title = mode === "register" ? "Create your MomentextBill account" : "Sign in to MomentextBill";
  const subtitle = "";

  return (
    <div className="auth-overlay" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0">
        <CanvasRevealEffect reverse={false} />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">
        <MiniNavbar onModeChange={onModeChange} mode={mode} />

        <div className="flex flex-1 items-center justify-center px-4 pb-8 pt-28 sm:px-6 lg:px-8">
          <div className="grid w-full max-w-6xl gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
            <motion.div
              initial={{ opacity: 0, x: -40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="hidden lg:block"
            >
              <div className="max-w-xl">
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/80 backdrop-blur-sm">
                  <ShieldCheck size={16} />
                  Secure auth flow
                </div>
                <h2 className="text-5xl font-bold leading-tight tracking-tight text-white">
                  MomentextBill
                </h2>
              </div>
            </motion.div>

            <div id="auth" className="flex justify-center">
              <div className="relative w-full max-w-md overflow-hidden rounded-[32px] border border-white/10 bg-black/45 p-6 shadow-[0_30px_100px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:p-8">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close authentication dialog"
                  className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/70 transition hover:bg-white/10 hover:text-white"
                >
                  <X size={18} />
                </button>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={mode}
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -24 }}
                    transition={{ duration: 0.28, ease: "easeOut" }}
                  >
                    <div className="space-y-2 text-center">
                      <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.24em] text-white/60">
                        {mode === "register" ? <UserPlus size={14} /> : <ShieldCheck size={14} />}
                        {mode === "register" ? "Registration" : "Sign In"}
                      </div>
                      <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight text-white">{title}</h1>
                      {subtitle ? <p className="mx-auto max-w-sm text-sm leading-6 text-white/55">{subtitle}</p> : null}
                    </div>

                    <div className="mt-6 space-y-4">
                      <div className="flex items-center gap-4">
                        <div className="h-px flex-1 bg-white/10" />
                        <span className="text-xs uppercase tracking-[0.24em] text-white/35">
                          {mode === "register" ? "Register" : "Login"}
                        </span>
                        <div className="h-px flex-1 bg-white/10" />
                      </div>

                      <form onSubmit={onSubmit} className="space-y-4">
                        <AppInput
                          label="Email"
                          icon={Mail}
                          type="email"
                          placeholder="info@gmail.com"
                          value={email}
                          onChange={(e) => onEmailChange(e.target.value)}
                          autoComplete="email"
                          required
                        />
                        <AppInput
                          label="Password"
                          icon={LockKeyhole}
                          type="password"
                          placeholder={mode === "register" ? "Create a password" : "Enter your password"}
                          value={password}
                          onChange={(e) => onPasswordChange(e.target.value)}
                          autoComplete={mode === "register" ? "new-password" : "current-password"}
                          required
                        />

                        {error ? (
                          <div className="rounded-3xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                            {error}
                          </div>
                        ) : null}

                        <button
                          type="submit"
                          disabled={busy}
                          className={cn(
                            "group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-full",
                            "border border-white/15 bg-white px-5 py-3 font-semibold text-black transition",
                            "hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-60"
                          )}
                        >
                          <span>{busy ? "Please wait..." : mode === "register" ? "Create account" : "Sign in"}</span>
                          <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
                        </button>
                      </form>

                      <button
                        type="button"
                        onClick={() => onModeChange(mode === "register" ? "login" : "register")}
                        className="w-full rounded-full border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-medium text-white/80 transition hover:bg-white/[0.08] hover:text-white"
                      >
                        {mode === "register" ? "Already have an account? Sign in" : "Need an account? Register"}
                      </button>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
