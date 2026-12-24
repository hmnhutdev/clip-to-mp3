"use client";

export function ScrewHead({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      aria-hidden="true"
      className={`w-2.5 h-2.5 shrink-0 pointer-events-none select-none ${className}`}
    >
      <circle
        cx="6"
        cy="6"
        r="4.8"
        fill="#E5E5E0"
        stroke="#B5B5AE"
        strokeWidth="0.8"
      />
      <circle
        cx="6"
        cy="6"
        r="3.7"
        fill="#F0F0EC"
        stroke="rgba(255,255,255,0.85)"
        strokeWidth="0.6"
      />
      <line
        x1="3.6"
        y1="3.9"
        x2="8.4"
        y2="8.1"
        stroke="#9A9A93"
        strokeWidth="1.05"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CornerScrews({ inset = "inset-1.5" }: { inset?: string }) {
  return (
    <>
      <ScrewHead className={`absolute top-1.5 left-1.5 opacity-80 ${inset === "inset-2" ? "top-2 left-2" : ""}`} />
      <ScrewHead className={`absolute top-1.5 right-1.5 opacity-80 ${inset === "inset-2" ? "top-2 right-2" : ""}`} />
      <ScrewHead className={`absolute bottom-1.5 left-1.5 opacity-80 ${inset === "inset-2" ? "bottom-2 left-2" : ""}`} />
      <ScrewHead className={`absolute bottom-1.5 right-1.5 opacity-80 ${inset === "inset-2" ? "bottom-2 right-2" : ""}`} />
    </>
  );
}

export function LedDot({
  active = false,
  tone = "orange",
  size = "sm",
}: {
  active?: boolean;
  tone?: "orange" | "amber" | "green";
  size?: "xs" | "sm";
}) {
  const dim = size === "xs" ? "w-2 h-2" : "w-2.5 h-2.5";

  if (!active) {
    return (
      <span
        aria-hidden="true"
        className={`${dim} rounded-full inline-block border border-black/25 bg-[#7B7870] shadow-inner shrink-0`}
      />
    );
  }

  const toneClass =
    tone === "green"
      ? "bg-[#22C55E] shadow-[0_0_6px_rgba(34,197,94,0.8)]"
      : tone === "amber"
        ? "bg-[#F59E0B] shadow-[0_0_6px_rgba(245,158,11,0.8)]"
        : "bg-[#EA580C] shadow-[0_0_7px_rgba(234,88,12,0.85)]";

  return (
    <span
      aria-hidden="true"
      className={`${dim} rounded-full inline-block border border-black/25 ${toneClass} shrink-0`}
    />
  );
}

export function VuMeterBar({
  level = 0,
  segments = 14,
}: {
  /** 0..100 active percentage */
  level: number;
  segments?: number;
}) {
  const clamped = Math.max(0, Math.min(100, level));
  const activeCount = Math.round((clamped / 100) * segments);

  return (
    <div
      aria-hidden="true"
      className="px-2 py-1 rounded bg-[#1A1917] border border-[#0D0C0B] shadow-inner flex items-center gap-[3px]"
    >
      {Array.from({ length: segments }).map((_, index) => {
        const isOn = index < activeCount;
        const ratio = index / Math.max(1, segments - 1);
        let colorClass = "bg-[#2F2D29]";
        if (isOn) {
          if (ratio >= 0.82) {
            colorClass = "bg-[#EF4444] shadow-[0_0_4px_rgba(239,68,68,0.75)]";
          } else if (ratio >= 0.58) {
            colorClass = "bg-[#F59E0B] shadow-[0_0_4px_rgba(245,158,11,0.65)]";
          } else {
            colorClass = "bg-[#84CC16] shadow-[0_0_4px_rgba(132,204,22,0.55)]";
          }
        }
        return (
          <span
            key={index}
            className={`w-[4px] h-2.5 rounded-[1px] transition-colors duration-150 ${colorClass}`}
          />
        );
      })}
    </div>
  );
}

export function LedProgressBar({
  percent,
  segments = 24,
  heightClass = "h-2.5",
}: {
  percent: number;
  segments?: number;
  heightClass?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const lit = Math.round((clamped / 100) * segments);

  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className="w-full p-1 rounded bg-[#12110F] border border-[#2A2825] flex items-center gap-[2px]"
    >
      {Array.from({ length: segments }).map((_, idx) => {
        const isOn = idx < lit;
        const isPeak = idx >= segments - 3;
        return (
          <span
            key={idx}
            className={`flex-1 ${heightClass} rounded-[1px] transition-colors duration-150 ${
              isOn
                ? isPeak
                  ? "bg-[#EA580C] shadow-[0_0_4px_rgba(234,88,12,0.75)]"
                  : "bg-[#F59E0B] shadow-[0_0_4px_rgba(245,158,11,0.5)]"
                : "bg-[#2A2825]"
            }`}
          />
        );
      })}
    </div>
  );
}

export function HardwareToggle({
  checked,
  onChange,
  leftLabel,
  rightLabel,
  ariaLabel,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  leftLabel: string;
  rightLabel: string;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider select-none group"
    >
      <span
        className={`transition-colors ${
          !checked ? "text-text-main font-semibold" : "text-text-muted/75"
        }`}
      >
        {leftLabel}
      </span>

      <span className="relative w-9 h-5 rounded-full bg-[#DFDFDA] border border-[#B5B5AE] shadow-inner flex items-center px-0.5 transition">
        <span
          className={`w-3.5 h-3.5 rounded-full border transition-transform duration-150 ${
            checked
              ? "translate-x-4 bg-primary border-[#9A3412] shadow-[0_0_6px_rgba(234,88,12,0.5)]"
              : "translate-x-0 bg-white border-[#9A9A93] shadow-[0_1px_2px_rgba(0,0,0,0.2)]"
          }`}
        />
      </span>

      <span
        className={`transition-colors ${
          checked ? "text-primary font-semibold" : "text-text-muted/75"
        }`}
      >
        {rightLabel}
      </span>
    </button>
  );
}

export function OscilloscopePlaceholder({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center text-center px-4 py-6 overflow-hidden">
      {/* Subtle vintage amber SVG waveform behind text */}
      <svg
        viewBox="0 0 600 120"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
      >
        <line
          x1="0"
          y1="60"
          x2="600"
          y2="60"
          stroke="#F59E0B"
          strokeWidth="0.7"
          strokeDasharray="4 4"
          opacity="0.4"
        />
        <path
          d="M0 60 L40 60 L48 52 L56 68 L64 46 L72 74 L80 38 L88 82 L96 42 L104 78 L112 24 L120 96 L128 18 L136 102 L144 34 L152 86 L160 44 L168 76 L176 50 L184 70 L192 55 L200 65 L220 60 L260 60 L270 54 L280 66 L290 48 L300 72 L310 56 L320 64 L350 60 L390 60 L398 48 L406 72 L414 36 L422 84 L430 28 L438 92 L446 42 L454 78 L462 52 L470 68 L480 60 L510 60 L518 55 L526 65 L534 50 L542 70 L550 56 L558 64 L600 60"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>

      <div className="relative z-10 space-y-1.5 px-4 py-2.5 rounded-md bg-[#141413]/85 border border-white/5">
        <p className="text-sm font-semibold text-[#FAF9F5]">{title}</p>
        <p className="text-xs font-mono text-[#D6D3CD] max-w-sm leading-relaxed">
          {subtitle}
        </p>
      </div>
    </div>
  );
}
