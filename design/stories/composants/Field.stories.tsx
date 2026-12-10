import type { Meta, StoryObj } from "@storybook/react-vite";
import { selectClass } from "@/components/crm/kit";
import { Field, inputClass } from "@/components/ui";

const meta = {
  title: "Composants/Field",
  component: Field,
  args: { label: "Adresse e-mail", hint: "On n'envoie que les reçus et les alertes de sécurité.", children: null },
  parameters: {
    docs: {
      description: {
        component:
          "Un label 12 px, le champ (`inputClass`, 40 px, rayon 8 px, anneau d'accent au focus) et une aide facultative en légende. `selectClass` (`crm/kit.tsx`) pour les petits menus dans les tableaux.",
      },
    },
  },
  render: (args) => (
    <div className="max-w-[360px]">
      <Field {...args}>
        <input className={inputClass} type="email" placeholder="camille@exemple.ch" />
      </Field>
    </div>
  ),
} satisfies Meta<typeof Field>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Texte: Story = {};
export const SansAide: Story = { name: "Sans aide", args: { hint: undefined, label: "Nom" } };

export const Formulaire: Story = {
  render: () => (
    <form className="grid max-w-[480px] grid-cols-2 gap-4" onSubmit={(e) => e.preventDefault()}>
      <Field label="Prénom">
        <input className={inputClass} defaultValue="Léa" />
      </Field>
      <Field label="Nom">
        <input className={inputClass} defaultValue="Fournier" />
      </Field>
      <div className="col-span-2">
        <Field label="Entreprise" hint="Visible par toute l'équipe.">
          <input className={inputClass} placeholder="Atelier Fournier Sàrl" />
        </Field>
      </div>
      <Field label="Statut">
        <select className={inputClass} defaultValue="client">
          <option value="prospect">Prospect</option>
          <option value="client">Client</option>
        </select>
      </Field>
      <Field label="Note">
        <textarea className={`${inputClass} h-10 resize-none py-2`} placeholder="Rappeler lundi" />
      </Field>
      <div className="col-span-2 flex items-center gap-2 text-[12px] text-ink-3">
        Menu compact :
        <select className={selectClass} defaultValue="actif">
          <option value="essai">À l&apos;essai</option>
          <option value="actif">Active</option>
        </select>
      </div>
    </form>
  ),
};
