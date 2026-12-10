import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { ratio } from "./contrast";

/** Re-reads computed CSS values whenever the theme or the accent changes. */
export function useTokens<K extends string>(names: readonly K[]): Record<K, string> {
  const read = () => {
    const cs = getComputedStyle(document.documentElement);
    return Object.fromEntries(names.map((n) => [n, cs.getPropertyValue(`--${n}`).trim()])) as Record<K, string>;
  };
  const [values, setValues] = useState(read);
  useEffect(() => {
    const update = () => setValues(read());
    const mo = new MutationObserver(update);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "style"] });
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", update);
    update();
    return () => (mo.disconnect(), media.removeEventListener("change", update));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return values;
}

/** Contrast ratio with its WCAG verdict: AA text needs 4.5, large text and UI 3. */
export function Ratio({ fg, bg, min = 4.5 }: { fg: string; bg: string; min?: number }) {
  if (!fg || !bg) return null;
  const r = ratio(fg, bg);
  const ok = r >= min;
  return (
    <span
      title={`Minimum ${min}:1`}
      className={cn("tabular inline-flex h-[22px] items-center gap-1 whitespace-nowrap rounded-full px-2 text-[11.5px] font-medium", ok ? "bg-ok/12 text-ok" : "bg-danger/12 text-danger")}
    >
      {ok ? "✓" : "✕"} {r.toFixed(1)}:1
    </span>
  );
}

export function Section({ title, intro, children, className }: { title: string; intro?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("mb-10", className)}>
      <h2 className="font-display text-[28px] leading-none text-ink">{title}</h2>
      {intro && <p className="mt-2 max-w-[640px] text-[13.5px] leading-relaxed text-ink-2">{intro}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function Code({ children }: { children: React.ReactNode }) {
  return <code className="rounded-md bg-ink/6 px-1.5 py-0.5 font-mono text-[11.5px] text-ink-2">{children}</code>;
}

/** A fixed-position piece (modal, toast) shown inside its story instead of over the whole page. */
export function Stage({ height = 420, children }: { height?: number; children: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-line bg-bg" style={{ height, transform: "translateZ(0)" }}>
      {children}
    </div>
  );
}
