import type { Meta, StoryObj } from "@storybook/react-vite";
import { ProductIcon, ProductGlyph } from "@/components/product-icon";
import { Avatar, Kbd, PageHeader, Button } from "@/components/ui";
import { ACCENTS } from "../../src/accents";

const meta = { title: "Composants/Avatar, Kbd, pictos", component: Avatar, args: { id: "u_camille", name: "Camille Rochat", size: "md" } } satisfies Meta<typeof Avatar>;
export default meta;

export const UnAvatar: StoryObj<typeof meta> = {
  name: "Avatar",
  argTypes: { size: { control: "inline-radio", options: ["xs", "sm", "md", "lg"] } },
  parameters: { docs: { description: { story: "Initiales sur une teinte douce, toujours la même pour une personne (dérivée de son id)." } } },
};

export const Equipe: StoryObj = {
  name: "Avatars d'une équipe",
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      {["Camille Rochat", "Léa Fournier", "Marc Dubois", "Julie Perret", "Nora Keller"].map((n) => (
        <span key={n} className="flex items-center gap-2 rounded-lg border border-line bg-surface py-1 pl-1 pr-2.5 text-[13px] shadow-card">
          <Avatar id={n} name={n} size="sm" /> {n}
        </span>
      ))}
    </div>
  ),
};

export const Raccourcis: StoryObj = {
  name: "Kbd",
  render: () => (
    <p className="flex items-center gap-1.5 text-[13px] text-ink-2">
      Chercher partout <Kbd>⌘</Kbd>
      <Kbd>K</Kbd> · fermer <Kbd>Échap</Kbd>
    </p>
  ),
};

export const Pictos: StoryObj = {
  name: "Pictos des logiciels",
  parameters: { docs: { description: { story: "Le picto clair ou sombre s'affiche selon le thème. `ProductGlyph` pour les endroits monochromes." } } },
  render: () => (
    <div className="grid grid-cols-5 gap-4 max-md:grid-cols-3">
      {ACCENTS.filter((a) => a.id !== "compte").map((a) => (
        <div key={a.id} className="flex flex-col items-center gap-2 rounded-xl border border-line bg-surface p-4 shadow-card">
          <ProductIcon id={a.id} color={a.day.accent} size="lg" />
          <span className="text-[13px] font-medium">{a.name}</span>
          <ProductGlyph id={a.id} className="text-ink-3" />
        </div>
      ))}
    </div>
  ),
};

export const EnTete: StoryObj = {
  name: "PageHeader",
  parameters: { layout: "fullscreen", docs: { description: { story: "Titre serif 28 px, sous-titre 13 px, actions à droite, trait bas." } } },
  render: () => (
    <PageHeader title="Clients" subtitle="128 entreprises · 6 nouvelles ce mois">
      <Button>Exporter</Button>
      <Button variant="primary">Nouveau client</Button>
    </PageHeader>
  ),
};
