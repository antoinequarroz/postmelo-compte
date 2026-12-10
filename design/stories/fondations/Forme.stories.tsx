import type { Meta, StoryObj } from "@storybook/react-vite";
import { Code, Section } from "../../src/doc";

const RADII = [
  { px: 6, cls: "rounded-md", use: "Badges carrés, Kbd" },
  { px: 8, cls: "rounded-lg", use: "Boutons, champs, items de nav" },
  { px: 12, cls: "rounded-xl", use: "Cartes, panneaux" },
  { px: 16, cls: "rounded-2xl", use: "Modales" },
  { px: 999, cls: "rounded-full", use: "Puces, badges d'état" },
];

const HEIGHTS = [
  { px: 22, cls: "h-[22px]", use: "Badge" },
  { px: 28, cls: "h-7", use: "Petit bouton, select de tableau" },
  { px: 36, cls: "h-9", use: "Bouton, item de nav (cible minimum)" },
  { px: 40, cls: "h-10", use: "Champ de saisie" },
  { px: 48, cls: "h-12", use: "En-tête de panneau" },
];

const SPACES = [
  { px: 6, use: "Icône et texte" },
  { px: 8, use: "Éléments d'une ligne" },
  { px: 12, use: "Cartes d'une grille" },
  { px: 20, use: "Intérieur d'une carte" },
  { px: 24, use: "Intérieur d'une modale" },
  { px: 28, use: "Marge de page (PageHeader)" },
];

function Shape() {
  return (
    <div className="max-w-[900px]">
      <Section title="Rayons">
        <div className="grid grid-cols-5 gap-3 max-md:grid-cols-2">
          {RADII.map((r) => (
            <div key={r.px} className="text-center">
              <div className={`mx-auto h-20 w-full border border-line-strong bg-surface shadow-card ${r.cls}`} />
              <p className="mt-2 font-mono text-[12px] text-ink">{r.px === 999 ? "pilule" : `${r.px} px`}</p>
              <p className="text-[11.5px] text-ink-3">{r.use}</p>
            </div>
          ))}
        </div>
      </Section>
      <Section title="Hauteurs" intro="Toutes les cibles cliquables font au moins 36 px (44 pt sur mobile).">
        <div className="flex flex-wrap items-end gap-4">
          {HEIGHTS.map((h) => (
            <div key={h.px} className="flex flex-col items-start gap-2">
              <div className={`w-28 rounded-lg border border-dashed border-accent/60 bg-accent-soft ${h.cls}`} />
              <p className="font-mono text-[12px] text-ink">{h.px} px</p>
              <p className="w-28 text-[11.5px] text-ink-3">{h.use}</p>
            </div>
          ))}
        </div>
      </Section>
      <Section title="Espacement" intro="Grille de 4 px.">
        <div className="flex flex-col gap-2">
          {SPACES.map((s) => (
            <div key={s.px} className="flex items-center gap-3">
              <span className="w-12 font-mono text-[12px] text-ink">{s.px} px</span>
              <span className="h-3 rounded-sm bg-accent" style={{ width: s.px * 4 }} />
              <span className="text-[12.5px] text-ink-2">{s.use}</span>
            </div>
          ))}
        </div>
      </Section>
      <Section title="Ombres et matière" intro={<>Une seule ombre, <Code>shadow-card</Code>, plus celle des modales. Le grain de film et le halo de <Code>globals.css</Code> restent toujours.</>}>
        <div className="grid grid-cols-3 gap-4 max-md:grid-cols-1">
          <div className="rounded-xl border border-line bg-surface p-5 shadow-card">
            <p className="text-[13px] font-medium">shadow-card</p>
            <p className="text-[12px] text-ink-3">Cartes, boutons secondaires, item actif</p>
          </div>
          <div className="rounded-2xl border border-line-strong bg-surface p-5 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.45)]">
            <p className="text-[13px] font-medium">Ombre de modale</p>
            <p className="text-[12px] text-ink-3">Uniquement pour Modal</p>
          </div>
          <div className="rounded-xl border border-line bg-bg-2/60 p-5 backdrop-blur-xl">
            <p className="text-[13px] font-medium">Verre de barre latérale</p>
            <p className="text-[12px] text-ink-3">bg-bg-2/60 + backdrop-blur-xl</p>
          </div>
        </div>
      </Section>
    </div>
  );
}

const meta = { title: "Fondations/Forme et espace", component: Shape } satisfies Meta<typeof Shape>;
export default meta;
export const Mesures: StoryObj<typeof meta> = {};
