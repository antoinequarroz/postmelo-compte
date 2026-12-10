import { Check } from "lucide-react";
import { soft, type AccentMode } from "./accents";
import { Ratio } from "./doc";

// The two card surfaces of the charter: accents are judged on them, whatever the toolbar says.
export const DAY = { surface: "#fbfaf8", ink: "#181715", ink3: "#6b675f", line: "rgba(23,22,20,0.09)" };
export const NIGHT = { surface: "#1a1a18", ink: "#f3f1ec", ink3: "#8c8880", line: "rgba(255,252,245,0.07)" };

/** A filled button, a badge and a link in one app's accent, with their contrast ratios. */
export function AccentPreview({ mode, night, label }: { mode: AccentMode; night: boolean; label?: string }) {
  const s = night ? NIGHT : DAY;
  const text = mode.text ?? mode.accent;
  return (
    <div className="flex flex-col gap-2.5 rounded-xl p-3.5" style={{ background: s.surface, color: s.ink, border: `1px solid ${s.line}` }}>
      {label && <span className="text-[11px] font-medium uppercase tracking-[0.08em]" style={{ color: s.ink3 }}>{label}</span>}
      <div className="flex items-center gap-2">
        <span className="inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium" style={{ background: mode.accent, color: mode.ink }}>
          <Check className="size-3.5" strokeWidth={1.8} /> Enregistrer
        </span>
        <span className="inline-flex h-[22px] items-center rounded-full px-2 text-[11.5px] font-medium" style={{ background: soft(mode.accent, night ? 0.17 : 0.13), color: text }}>
          Bêta
        </span>
        <span className="text-[12.5px] font-medium" style={{ color: text }}>
          Lien
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]" style={{ color: s.ink3 }}>
        <span className="font-mono">{mode.accent}</span>
        bouton <Ratio fg={mode.ink} bg={mode.accent} />
        texte <Ratio fg={text} bg={s.surface} />
        {mode.text && <span className="font-mono">texte {mode.text}</span>}
      </div>
    </div>
  );
}

/** Both pictos of an app, always side by side (not switched by the theme), on their own surfaces. */
export function PictoPair({ slug, size = 64 }: { slug: string; size?: number }) {
  return (
    <div className="flex gap-2">
      {(["light", "dark"] as const).map((v) => (
        <span key={v} className="flex items-center justify-center rounded-xl" style={{ background: v === "light" ? DAY.surface : NIGHT.surface, border: `1px solid ${v === "light" ? DAY.line : NIGHT.line}`, padding: size / 6 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/_compte/brand/${slug}/icon-${v}-128.png`} alt={`Picto ${v === "light" ? "jour" : "nuit"}`} width={size} height={size} />
        </span>
      ))}
    </div>
  );
}
