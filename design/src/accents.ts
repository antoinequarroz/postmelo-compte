/**
 * The accent of each app of the suite: the ONLY thing that changes from one app to another.
 * Source: charte graphique v2.1 (kit-nouveau-logiciel/DESIGN.md), contrast fixes of 2026-12-10 (branches charte-contrastes).
 * When an app's accent changes, change it here and in the app, in the same week.
 *
 * - accent: filled buttons, active icons, focus rings.
 * - ink: text on a filled accent button.
 * - text: accent used as text on --surface, when `accent` itself is too light for 4.5:1 (optional).
 */
export type AccentMode = { accent: string; ink: string; text?: string };
export type AppAccent = { id: string; name: string; role: string; day: AccentMode; night: AccentMode };

export const ACCENTS: AppAccent[] = [
  { id: "compte", name: "Compte / hub", role: "Compte unique, site et CRM", day: { accent: "#12805c", ink: "#ffffff" }, night: { accent: "#5fd3a8", ink: "#06251a" } },
  { id: "lamio", name: "Lamio", role: "Messagerie d'équipe", day: { accent: "#6f42e6", ink: "#ffffff" }, night: { accent: "#a488ff", ink: "#160f2e" } },
  { id: "cairn", name: "Cairn", role: "Notes et coffre", day: { accent: "#4f56e8", ink: "#ffffff" }, night: { accent: "#7c82ff", ink: "#0e1033" } },
  { id: "tickup", name: "TickUp", role: "Projets et tickets", day: { accent: "#181715", ink: "#ffffff" }, night: { accent: "#f3f1ec", ink: "#0f0f0e" } },
  { id: "stickup", name: "StickUp", role: "Tableau blanc", day: { accent: "#f2b80c", ink: "#1e1602", text: "#8a6400" }, night: { accent: "#f5c330", ink: "#1e1602" } },
  { id: "alfred", name: "Alfred", role: "Agenda et rendez-vous", day: { accent: "#2f5bff", ink: "#ffffff" }, night: { accent: "#4166f5", ink: "#ffffff", text: "#8aa2ff" } },
  { id: "metricove", name: "Metricove", role: "Contenu et réseaux sociaux", day: { accent: "#ff5a1f", ink: "#2b0e03", text: "#c83500" }, night: { accent: "#ff5a1f", ink: "#2b0e03" } },
  { id: "nino", name: "Nino Studio", role: "Régie vidéo", day: { accent: "#0b7480", ink: "#ffffff" }, night: { accent: "#4ec4cd", ink: "#0c1d1f", text: "#8fdde2" } },
  { id: "maya", name: "Maya Studio", role: "Production et diffusion", day: { accent: "#d31c2f", ink: "#ffffff" }, night: { accent: "#ff6b78", ink: "#2e0d12" } },
  { id: "orbi", name: "Orbi", role: "Statistiques et monitoring", day: { accent: "#c026a3", ink: "#ffffff" }, night: { accent: "#f173d1", ink: "#0f0f0e" } },
];

export function soft(hex: string, alpha: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** The three CSS variables an app sets, for one mode. */
export function accentVars(mode: AccentMode, night: boolean): Record<string, string> {
  return { "--accent": mode.accent, "--accent-ink": mode.ink, "--accent-soft": soft(mode.accent, night ? 0.17 : 0.13) };
}
