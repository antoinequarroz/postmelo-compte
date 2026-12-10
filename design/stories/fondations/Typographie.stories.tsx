import type { Meta, StoryObj } from "@storybook/react-vite";
import { Code, Section } from "../../src/doc";

const SCALE = [
  { role: "Grand chiffre", cls: "font-display text-[34px] leading-none tabular", sample: "12 480", spec: "Instrument Serif 34 px" },
  { role: "Titre de page", cls: "font-display text-[28px] leading-none", sample: "Clients", spec: "Instrument Serif 28 px · PageHeader" },
  { role: "Titre de modale", cls: "font-display text-[24px] leading-none", sample: "Nouveau client", spec: "Instrument Serif 24 px" },
  { role: "Nom du logiciel", cls: "font-display text-[21px] leading-none", sample: "Lamio", spec: "Instrument Serif 21 px · barre latérale" },
  { role: "Lecture", cls: "text-[16px] leading-relaxed", sample: "Les outils de ton équipe, réunis sous un seul compte.", spec: "Geist 16 px" },
  { role: "Interface", cls: "text-[13.5px]", sample: "Tableau de bord · Licences · Pipeline", spec: "Geist 13.5 px · nav, boutons" },
  { role: "Titre de panneau", cls: "text-[14px] font-medium", sample: "Dernières activités", spec: "Geist 14 px, 500" },
  { role: "Label", cls: "text-[12px] font-medium text-ink-2", sample: "Adresse e-mail", spec: "Geist 12 px, 500, ink-2" },
  { role: "Légende", cls: "text-[11.5px] text-ink-3", sample: "Visible par toute l'équipe", spec: "Geist 11.5 px, ink-3" },
  { role: "Surtitre", cls: "text-[11px] font-medium uppercase tracking-[0.08em] text-ink-3", sample: "Compte", spec: "Geist 11 px, capitales, +0.08em" },
  { role: "Code, raccourci", cls: "font-mono text-[12px]", sample: "pm_live_4f2a…  ⌘K", spec: "Geist Mono 12 px" },
];

function Typography() {
  return (
    <div className="max-w-[900px]">
      <Section
        title="Trois polices, pas une de plus"
        intro={
          <>
            <b className="font-medium text-ink">Instrument Serif</b> pour les titres et les grands chiffres, graisse 400 uniquement, jamais sous 20 px, jamais en gras. <b className="font-medium text-ink">Geist</b> pour tout le reste. <b className="font-medium text-ink">Geist Mono</b> pour le code, les clés et les raccourcis. Chiffres en colonnes : classe <Code>.tabular</Code>.
          </>
        }
      >
        <div className="divide-y divide-line rounded-xl border border-line bg-surface shadow-card">
          {SCALE.map((s) => (
            <div key={s.role} className="grid grid-cols-[150px_1fr_220px] items-baseline gap-4 px-4 py-3.5 max-md:grid-cols-1 max-md:gap-1">
              <span className="text-[12px] text-ink-3">{s.role}</span>
              <span className={`text-ink ${s.cls}`}>{s.sample}</span>
              <span className="font-mono text-[11px] text-ink-3">{s.spec}</span>
            </div>
          ))}
        </div>
      </Section>
      <Section title="Hiérarchie par la couleur">
        <div className="rounded-xl border border-line bg-surface p-5 shadow-card">
          <p className="text-[14px] text-ink">ink · Camille Rochat a ajouté un ticket</p>
          <p className="text-[14px] text-ink-2">ink-2 · Dans le projet Site 2027, colonne À faire</p>
          <p className="text-[14px] text-ink-3">ink-3 · il y a 4 minutes</p>
        </div>
      </Section>
      <Section title="Le titre en italique" intro="Réservé au site et aux supports de marque, pour un mot dans un grand titre.">
        <p className="font-display text-[48px] leading-none text-ink">
          Toute ton équipe, <em className="text-accent">un seul</em> compte.
        </p>
      </Section>
    </div>
  );
}

const meta = { title: "Fondations/Typographie", component: Typography } satisfies Meta<typeof Typography>;
export default meta;
export const Echelle: StoryObj<typeof meta> = { name: "Échelle" };
