import {
  memo,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type FormEvent,
  type InputHTMLAttributes,
  type LabelHTMLAttributes,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useRef,
  forwardRef,
} from "react";
import {
  motion,
  useAnimation,
  useInView,
  useMotionTemplate,
  useMotionValue,
} from "motion/react";
import {
  Activity,
  ArrowRight,
  Eye,
  EyeOff,
  FileSearch,
  IndianRupee,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserPlus,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

type AuthMode = "login" | "register";

type ModernAnimatedSignInProps = {
  mode?: AuthMode;
  email: string;
  password: string;
  busy?: boolean;
  error?: string;
  onClose: () => void;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onModeChange: (mode: AuthMode) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

const Input = memo(
  forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
    { className, type, ...props },
    ref
  ) {
    const radius = 120;
    const [visible, setVisible] = useState(false);
    const mouseX = useMotionValue(0);
    const mouseY = useMotionValue(0);

    function handleMouseMove({
      currentTarget,
      clientX,
      clientY,
    }: MouseEvent<HTMLDivElement>) {
      const { left, top } = currentTarget.getBoundingClientRect();
      mouseX.set(clientX - left);
      mouseY.set(clientY - top);
    }

    return (
      <motion.div
        style={{
          background: useMotionTemplate`radial-gradient(${
            visible ? `${radius}px` : "0px"
          } circle at ${mouseX}px ${mouseY}px, rgba(56, 189, 248, 0.95), transparent 80%)`,
        }}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setVisible(true)}
        onMouseLeave={() => setVisible(false)}
        className="group/input rounded-2xl p-[2px] transition duration-300"
      >
        <input
          ref={ref}
          type={type}
          className={cn(
            "shadow-input flex h-12 w-full rounded-[calc(var(--radius)+2px)] border-none",
            "bg-slate-950/95 px-4 py-3 text-sm text-white transition duration-300",
            "placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/40",
            "disabled:cursor-not-allowed disabled:opacity-50",
            className
          )}
          {...props}
        />
      </motion.div>
    );
  })
);

Input.displayName = "Input";

type BoxRevealProps = {
  children: ReactNode;
  width?: string;
  boxColor?: string;
  duration?: number;
  overflow?: "hidden" | "visible";
  position?: "relative" | "absolute" | "fixed" | "sticky" | "static";
  className?: string;
};

const BoxReveal = memo(function BoxReveal({
  children,
  width = "fit-content",
  boxColor = "hsl(var(--skeleton))",
  duration = 0.45,
  overflow = "hidden",
  position = "relative",
  className,
}: BoxRevealProps) {
  const mainControls = useAnimation();
  const slideControls = useAnimation();
  const ref = useRef<HTMLElement | null>(null);
  const isInView = useInView(ref, { once: true });

  useEffect(() => {
    if (isInView) {
      void slideControls.start("visible");
      void mainControls.start("visible");
    }
  }, [isInView, mainControls, slideControls]);

  return (
    <section
      ref={ref}
      style={{ position, width, overflow }}
      className={className}
    >
      <motion.div
        variants={{
          hidden: { opacity: 0, y: 28 },
          visible: { opacity: 1, y: 0 },
        }}
        initial="hidden"
        animate={mainControls}
        transition={{ duration, delay: 0.1 }}
      >
        {children}
      </motion.div>
      <motion.div
        variants={{ hidden: { left: 0 }, visible: { left: "100%" } }}
        initial="hidden"
        animate={slideControls}
        transition={{ duration, ease: "easeInOut" }}
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 20,
          background: boxColor,
          borderRadius: 8,
        }}
      />
    </section>
  );
});

type RippleProps = {
  mainCircleSize?: number;
  mainCircleOpacity?: number;
  numCircles?: number;
  className?: string;
};

const Ripple = memo(function Ripple({
  mainCircleSize = 180,
  mainCircleOpacity = 0.22,
  numCircles = 9,
  className = "",
}: RippleProps) {
  return (
    <section
      className={cn(
        "pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden",
        "[mask-image:linear-gradient(to_bottom,black,transparent)]",
        className
      )}
    >
      {Array.from({ length: numCircles }, (_, i) => {
        const size = mainCircleSize + i * 82;
        return (
          <span
            key={i}
            className="absolute animate-ripple rounded-full border border-white/10 bg-white/[0.02]"
            style={{
              width: `${size}px`,
              height: `${size}px`,
              opacity: Math.max(mainCircleOpacity - i * 0.02, 0.04),
              animationDelay: `${i * 0.08}s`,
            }}
          />
        );
      })}
    </section>
  );
});

type OrbitingCirclesProps = {
  className?: string;
  children: ReactNode;
  reverse?: boolean;
  duration?: number;
  delay?: number;
  radius?: number;
  path?: boolean;
};

const OrbitingCircles = memo(function OrbitingCircles({
  className,
  children,
  reverse = false,
  duration = 20,
  delay = 0,
  radius = 50,
  path = true,
}: OrbitingCirclesProps) {
  return (
    <>
      {path ? (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="pointer-events-none absolute inset-0 size-full"
        >
          <circle
            className="stroke-white/10 stroke-1"
            cx="50%"
            cy="50%"
            r={radius}
            fill="none"
          />
        </svg>
      ) : null}
      <section
        style={
          {
            "--duration": duration,
            "--radius": radius,
            "--delay": -delay,
          } as CSSProperties
        }
        className={cn(
          "absolute flex size-full animate-orbit items-center justify-center rounded-full",
          "[animation-delay:calc(var(--delay)*1000ms)]",
          reverse ? "[animation-direction:reverse]" : "",
          className
        )}
      >
        {children}
      </section>
    </>
  );
});

type IconConfig = {
  className?: string;
  duration?: number;
  delay?: number;
  radius?: number;
  path?: boolean;
  reverse?: boolean;
  component: () => ReactNode;
};

type TechnologyOrbitDisplayProps = {
  iconsArray: IconConfig[];
  text?: string;
};

const TechOrbitDisplay = memo(function TechOrbitDisplay({
  iconsArray,
  text = "MomentetxBills",
}: TechnologyOrbitDisplayProps) {
  return (
    <section className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.03] p-8 shadow-[0_40px_120px_rgba(0,0,0,0.45)] backdrop-blur-xl">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(56,189,248,0.16),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(16,185,129,0.12),transparent_28%)]" />
      <span className="relative whitespace-pre-wrap bg-gradient-to-b from-white via-white to-white/10 bg-clip-text text-center text-5xl font-semibold leading-none text-transparent xl:text-7xl">
        {text}
      </span>
      <p className="relative mt-5 max-w-md text-center text-sm leading-6 text-slate-300">
        Smart medical bill login for audits, disputes, fraud checks, and claim review.
      </p>

      {iconsArray.map((icon, index) => (
        <OrbitingCircles
          key={index}
          className={icon.className}
          duration={icon.duration}
          delay={icon.delay}
          radius={icon.radius}
          path={icon.path}
          reverse={icon.reverse}
        >
          {icon.component()}
        </OrbitingCircles>
      ))}
    </section>
  );
});

type FieldType = "text" | "email" | "password";

type Field = {
  label: string;
  required?: boolean;
  type: FieldType;
  placeholder?: string;
  value: string;
  autoComplete?: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
};

type AnimatedFormProps = {
  header: string;
  subHeader?: string;
  fields: Field[];
  submitButton: string;
  textVariantButton?: string;
  errorField?: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  goTo?: (event: MouseEvent<HTMLButtonElement>) => void;
};

type Errors = Record<string, string>;

const AnimatedForm = memo(function AnimatedForm({
  header,
  subHeader,
  fields,
  submitButton,
  textVariantButton,
  errorField,
  onSubmit,
  goTo,
}: AnimatedFormProps) {
  const [visible, setVisible] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  const toggleVisibility = () => setVisible((current) => !current);

  const validateForm = () => {
    const currentErrors: Errors = {};

    fields.forEach((field) => {
      const value = field.value?.trim() ?? "";

      if (field.required && !value) {
        currentErrors[field.label] = `${field.label} is required`;
      }

      if (field.type === "email" && value && !/\S+@\S+\.\S+/.test(value)) {
        currentErrors[field.label] = "Invalid email address";
      }

      if (field.type === "password" && value && value.length < 6) {
        currentErrors[field.label] = "Password must be at least 6 characters long";
      }
    });

    return currentErrors;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formErrors = validateForm();

    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    setErrors({});
    onSubmit(event);
  };

  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-4">
      <BoxReveal boxColor="hsl(var(--skeleton))" duration={0.35}>
        <h2 className="text-3xl font-bold text-white">{header}</h2>
      </BoxReveal>

      {subHeader ? (
        <BoxReveal boxColor="hsl(var(--skeleton))" duration={0.35} className="pb-2">
          <p className="max-w-sm text-sm text-slate-300">{subHeader}</p>
        </BoxReveal>
      ) : null}

      <form onSubmit={handleSubmit}>
        <section className="mb-5 grid grid-cols-1 gap-4">
          {fields.map((field) => (
            <section key={field.label} className="flex flex-col gap-2">
              <BoxReveal boxColor="hsl(var(--skeleton))" duration={0.35}>
                <Label htmlFor={field.label}>
                  {field.label} {field.required ? <span className="text-red-400">*</span> : null}
                </Label>
              </BoxReveal>

              <BoxReveal
                width="100%"
                boxColor="hsl(var(--skeleton))"
                duration={0.35}
                className="flex w-full flex-col gap-2"
              >
                <section className="relative">
                  <Input
                    type={field.type === "password" ? (visible ? "text" : "password") : field.type}
                    id={field.label}
                    name={field.label}
                    placeholder={field.placeholder}
                    value={field.value}
                    autoComplete={field.autoComplete}
                    onChange={field.onChange}
                  />

                  {field.type === "password" ? (
                    <button
                      type="button"
                      onClick={toggleVisibility}
                      className="absolute inset-y-0 right-0 flex items-center pr-4 text-slate-400 transition hover:text-white"
                    >
                      {visible ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
                    </button>
                  ) : null}
                </section>

                <section className="min-h-4">
                  {errors[field.label] ? (
                    <p className="text-xs text-red-400">{errors[field.label]}</p>
                  ) : null}
                </section>
              </BoxReveal>
            </section>
          ))}
        </section>

        {errorField ? (
          <BoxReveal width="100%" boxColor="hsl(var(--skeleton))" duration={0.35}>
            <p className="mb-4 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              {errorField}
            </p>
          </BoxReveal>
        ) : null}

        <BoxReveal width="100%" boxColor="hsl(var(--skeleton))" duration={0.35} overflow="visible">
          <button
            className="group/btn relative block h-12 w-full rounded-2xl border border-white/10 bg-gradient-to-r from-cyan-400 via-sky-500 to-emerald-400 font-semibold text-slate-950 shadow-[0_16px_40px_rgba(14,165,233,0.28)] transition hover:scale-[1.01] hover:cursor-pointer"
            type="submit"
          >
            {submitButton} &rarr;
            <BottomGradient />
          </button>
        </BoxReveal>

        {textVariantButton && goTo ? (
          <BoxReveal boxColor="hsl(var(--skeleton))" duration={0.35}>
            <section className="mt-4 text-center">
              <button
                type="button"
                className="text-sm text-cyan-300 transition hover:text-white"
                onClick={goTo}
              >
                {textVariantButton}
              </button>
            </section>
          </BoxReveal>
        ) : null}
      </form>
    </section>
  );
});

const BottomGradient = () => {
  return (
    <>
      <span className="absolute inset-x-0 -bottom-px block h-px w-full bg-gradient-to-r from-transparent via-cyan-100 to-transparent opacity-0 blur-sm transition duration-500 group-hover/btn:opacity-100" />
      <span className="absolute inset-x-10 -bottom-px mx-auto block h-px w-1/2 bg-gradient-to-r from-transparent via-white to-transparent opacity-0 transition duration-500 group-hover/btn:opacity-100" />
    </>
  );
};

type LabelProps = LabelHTMLAttributes<HTMLLabelElement>;

const Label = memo(function Label({ className, ...props }: LabelProps) {
  return (
    <label
      className={cn(
        "text-sm font-medium leading-none text-slate-200 peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
        className
      )}
      {...props}
    />
  );
});

const orbitIcons: IconConfig[] = [
  {
    component: () => (
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-cyan-400/30 bg-cyan-400/10 text-cyan-200 shadow-[0_0_30px_rgba(34,211,238,0.18)]">
        <ShieldCheck className="h-6 w-6" />
      </div>
    ),
    className: "border-none bg-transparent",
    duration: 20,
    delay: 14,
    radius: 110,
    path: true,
  },
  {
    component: () => (
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-400/10 text-emerald-200 shadow-[0_0_30px_rgba(16,185,129,0.18)]">
        <Stethoscope className="h-6 w-6" />
      </div>
    ),
    className: "border-none bg-transparent",
    duration: 18,
    delay: 9,
    radius: 110,
    path: false,
  },
  {
    component: () => (
      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-sky-400/30 bg-sky-400/10 text-sky-100 shadow-[0_0_36px_rgba(14,165,233,0.2)]">
        <FileSearch className="h-7 w-7" />
      </div>
    ),
    className: "border-none bg-transparent",
    duration: 24,
    delay: 12,
    radius: 185,
    path: true,
  },
  {
    component: () => (
      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-violet-400/30 bg-violet-400/10 text-violet-100 shadow-[0_0_36px_rgba(167,139,250,0.2)]">
        <Activity className="h-7 w-7" />
      </div>
    ),
    className: "border-none bg-transparent",
    duration: 24,
    delay: 4,
    radius: 185,
    path: false,
  },
  {
    component: () => (
      <div className="flex h-16 w-16 items-center justify-center rounded-full border border-amber-400/30 bg-amber-400/10 text-amber-100 shadow-[0_0_40px_rgba(245,158,11,0.18)]">
        <IndianRupee className="h-8 w-8" />
      </div>
    ),
    className: "border-none bg-transparent",
    duration: 28,
    delay: 7,
    radius: 260,
    path: true,
    reverse: true,
  },
  {
    component: () => (
      <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white shadow-[0_0_40px_rgba(255,255,255,0.12)]">
        <Sparkles className="h-8 w-8" />
      </div>
    ),
    className: "border-none bg-transparent",
    duration: 28,
    delay: 2,
    radius: 260,
    path: false,
    reverse: true,
  },
];

function ModernAnimatedSignIn({
  mode = "login",
  email,
  password,
  busy = false,
  error = "",
  onClose,
  onEmailChange,
  onPasswordChange,
  onModeChange,
  onSubmit,
}: ModernAnimatedSignInProps) {
  const formFields = {
    header: mode === "register" ? "Create your account" : "Welcome back",
    subHeader:
      mode === "register"
        ? "Join MomentetxBills to review charges, dispute issues, and track hospital bills."
        : "Sign in to MomentetxBills and continue your bill analysis securely.",
    fields: [
      {
        label: "Email",
        required: true,
        type: "email" as const,
        placeholder: "Enter your email address",
        value: email,
        autoComplete: "email",
        onChange: (event: ChangeEvent<HTMLInputElement>) => onEmailChange(event.target.value),
      },
      {
        label: "Password",
        required: true,
        type: "password" as const,
        placeholder: mode === "register" ? "Create a password" : "Enter your password",
        value: password,
        autoComplete: mode === "register" ? "new-password" : "current-password",
        onChange: (event: ChangeEvent<HTMLInputElement>) => onPasswordChange(event.target.value),
      },
    ],
    submitButton: busy
      ? "Please wait"
      : mode === "register"
        ? "Create account"
        : "Sign in",
    textVariantButton:
      mode === "register" ? "Already have an account? Sign in" : "Need an account? Register",
  };

  return (
    <div className="dark fixed inset-0 z-[200] overflow-y-auto bg-[radial-gradient(circle_at_top_left,rgba(56,189,248,0.16),transparent_26%),radial-gradient(circle_at_top_right,rgba(16,185,129,0.12),transparent_24%),linear-gradient(180deg,#020407_0%,#030712_52%,#000000_100%)]">
      <Ripple mainCircleSize={120} className="opacity-90" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.02),transparent_30%,transparent_70%,rgba(56,189,248,0.05))]" />

      <div className="relative z-10 min-h-screen px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between rounded-full border border-white/10 bg-white/[0.04] px-4 py-3 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-cyan-400/25 bg-cyan-400/10 text-cyan-200">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-[0.18em] text-white">MomentetxBills</div>
              <div className="text-xs text-slate-400">Secure medical billing portal</div>
            </div>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={() => onModeChange("login")}
              className={cn(
                "rounded-full border px-4 py-2 text-sm transition",
                mode === "login"
                  ? "border-cyan-300/40 bg-cyan-400/10 text-white"
                  : "border-white/10 bg-white/[0.03] text-slate-300 hover:text-white"
              )}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => onModeChange("register")}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-semibold transition",
                mode === "register"
                  ? "bg-white text-slate-950"
                  : "bg-white/[0.04] text-slate-200 hover:bg-white/[0.1]"
              )}
            >
              Sign up
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-300 transition hover:bg-white/[0.1] hover:text-white"
              aria-label="Close authentication dialog"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <section className="mx-auto mt-8 grid max-w-7xl items-center gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="relative hidden min-h-[720px] lg:block">
            <TechOrbitDisplay iconsArray={orbitIcons} text="MomentetxBills" />
          </div>

          <div className="relative mx-auto flex w-full max-w-xl justify-center">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="w-full overflow-hidden rounded-[2rem] border border-white/10 bg-slate-950/75 p-6 shadow-[0_30px_100px_rgba(0,0,0,0.5)] backdrop-blur-2xl sm:p-8"
            >
              <div className="mb-8 flex items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] uppercase tracking-[0.24em] text-slate-300">
                    {mode === "register" ? <UserPlus className="h-3.5 w-3.5" /> : <LockKeyhole className="h-3.5 w-3.5" />}
                    {mode === "register" ? "Sign up" : "Sign in"}
                  </div>
                  <h1 className="mt-4 text-4xl font-bold tracking-tight text-white">
                    {mode === "register" ? "Create your MomentetxBills profile" : "Access your MomentetxBills workspace"}
                  </h1>
                  <p className="mt-3 text-sm leading-6 text-slate-300">
                    Upload bills, audit hospital charges, and track dispute decisions from one secure dashboard.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-300 transition hover:bg-white/[0.1] hover:text-white md:hidden"
                  aria-label="Close authentication dialog"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mb-8 grid gap-3 sm:grid-cols-3">
                {[
                  { icon: ShieldCheck, label: "Protected access" },
                  { icon: FileSearch, label: "Bill audit ready" },
                  { icon: Mail, label: "Email verification" },
                ].map(({ icon: Icon, label }) => (
                  <div
                    key={label}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-200"
                  >
                    <Icon className="mb-2 h-4 w-4 text-cyan-300" />
                    <span>{label}</span>
                  </div>
                ))}
              </div>

              <AnimatedForm
                {...formFields}
                errorField={error}
                onSubmit={onSubmit}
                goTo={(event) => {
                  event.preventDefault();
                  onModeChange(mode === "register" ? "login" : "register");
                }}
              />

              <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5" />
                Your session is encrypted for MomentetxBills account access.
              </div>
            </motion.div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default ModernAnimatedSignIn;
export {
  Input,
  BoxReveal,
  Ripple,
  OrbitingCircles,
  TechOrbitDisplay,
  AnimatedForm,
  Label,
  BottomGradient,
};
