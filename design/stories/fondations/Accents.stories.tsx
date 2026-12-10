import type { Meta, StoryObj } from "@storybook/react-vite";
import { ProductIcon } from "@/components/product-icon";
import { AccentPreview as Preview } from "../../src/accent-preview";
import { ACCENTS, type AppAccent } from "../../src/accents";
import { Code, Section } from "../../src/doc";

function Row({ app }: { app: AppAccent }) {
  return (
    <div className="grid grid-cols-[200px_1fr_1fr] items-center gap-3 border-b border-line py-3 last:border-0 max-lg:grid-cols-1">
      <div className="flex items-center gap-2.5">
        <ProductIcon id={app.id === "maya" ? "maya" : app.id} color={app.day.accent} size="sm" />
        <span>
          <span className="block text-[13.5px] font-medium text-ink">{app.name}</span>
          <span className="block text-[11.5px] text-ink-3">{app.role}</span>
        </span>
      </div>
      <Preview mode={app.day} night={false} />
      <Preview mode={app.night} night />
    </div>
  );
}

function Accents() {
  return (
    <div className="max-w-[1080px]">
      <Section
        title="Accents de la suite"
        intro={
          <>
            Une ligne par logiciel, jour à gauche, nuit à droite, toujours sur les surfaces de la charte. Le bouton plein doit tenir 4.5:1 entre <Code>--accent-ink</Code> et <Code>--accent</Code>, et l&apos;accent utilisé comme texte 4.5:1 sur la carte. Quand l&apos;accent est trop clair pour du texte, le logiciel ajoute une couleur de texte plus foncée (colonne « texte »). Source : <Code>design/src/accents.ts</Code>.
          </>
        }
      >
        <div className="grid grid-cols-[200px_1fr_1fr] gap-3 pb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-3 max-lg:hidden">
          <span>Logiciel</span>
          <span>Jour</span>
          <span>Nuit</span>
        </div>
        {ACCENTS.map((a) => (
          <Row key={a.id} app={a} />
        ))}
      </Section>
      <Section title="Choisir l'accent d'un nouveau logiciel">
        <ul className="list-disc space-y-1.5 pl-5 text-[13.5px] text-ink-2">
          <li>Une teinte bien distincte des accents ci-dessus.</li>
          <li>Jour : 4.5:1 sur #fbfaf8, sinon prévoir une couleur de texte plus foncée.</li>
          <li>Nuit : même teinte, plus claire, 4.5:1 sur #1a1a18. Texte du bouton : blanc si l&apos;accent est foncé, sinon une encre très foncée de la même teinte.</li>
          <li>Accent doux : l&apos;accent à 13 % le jour, 17 % la nuit.</li>
          <li>Le dégradé vert vers violet reste réservé au hub.</li>
        </ul>
      </Section>
    </div>
  );
}

const meta = { title: "Fondations/Accents de la suite", component: Accents } satisfies Meta<typeof Accents>;
export default meta;

export const Tous: StoryObj<typeof meta> = { name: "Tous les logiciels" };
