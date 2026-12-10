import { Plus, Trash2 } from "lucide-react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { Button } from "@/components/ui";

const meta = {
  title: "Composants/Button",
  component: Button,
  args: { children: "Enregistrer", variant: "secondary", size: "md", disabled: false, onClick: fn() },
  argTypes: {
    variant: { control: "inline-radio", options: ["primary", "secondary", "ghost", "danger"] },
    size: { control: "inline-radio", options: ["sm", "md"] },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Bouton de la suite (`src/components/ui.tsx`). Un seul `primary` par écran. 36 px de haut (28 px en `sm`), rayon 8 px, icône Lucide 16 px avec 6 px d'écart, libellé verbe ou nom court.",
      },
    },
  },
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primaire: Story = { args: { variant: "primary" } };
export const Secondaire: Story = {};
export const Discret: Story = { args: { variant: "ghost", children: "Annuler" } };
export const Danger: Story = { args: { variant: "danger", children: "Supprimer" } };
export const Petit: Story = { args: { size: "sm", children: "Modifier" } };
export const Desactive: Story = { name: "Désactivé", args: { variant: "primary", disabled: true } };

export const Tous: Story = {
  name: "Toutes les variantes",
  render: () => (
    <div className="flex flex-col gap-4">
      {(["md", "sm"] as const).map((size) => (
        <div key={size} className="flex flex-wrap items-center gap-2">
          <Button size={size} variant="primary">
            <Plus className="size-4" strokeWidth={1.8} /> Nouveau client
          </Button>
          <Button size={size}>Exporter</Button>
          <Button size={size} variant="ghost">
            Annuler
          </Button>
          <Button size={size} variant="danger">
            <Trash2 className="size-3.5" strokeWidth={1.8} /> Supprimer
          </Button>
          <Button size={size} variant="primary" disabled>
            Enregistrer
          </Button>
        </div>
      ))}
    </div>
  ),
};
