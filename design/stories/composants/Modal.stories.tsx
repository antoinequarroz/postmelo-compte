import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { toast } from "sonner";
import { Button, Field, inputClass, Modal } from "@/components/ui";
import { Stage } from "../../src/doc";

const meta = {
  title: "Composants/Modal",
  component: Modal,
  args: { title: "Nouveau client", wide: false, onClose: () => {}, children: null },
  parameters: {
    docs: { description: { component: "Modale (`ui.tsx`) : rayon 16 px, titre serif 24 px, Échap et clic dehors ferment, `role=dialog` + `aria-modal`. Boutons à droite, le principal en dernier." } },
  },
  render: function Render(args) {
    const [open, setOpen] = useState(true);
    return (
      <Stage height={args.wide ? 620 : 560}>
        <div className="p-6">
          <Button onClick={() => setOpen(true)}>Ouvrir</Button>
        </div>
        {open && (
          <Modal {...args} onClose={() => setOpen(false)}>
            <form
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                setOpen(false);
                toast("Client ajouté");
              }}
            >
              <Field label="Entreprise">
                <input className={inputClass} placeholder="Atelier Fournier Sàrl" autoFocus />
              </Field>
              <Field label="Contact" hint="La personne qui reçoit les factures.">
                <input className={inputClass} placeholder="Léa Fournier" />
              </Field>
              <div className="mt-2 flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                  Annuler
                </Button>
                <Button type="submit" variant="primary">
                  Ajouter
                </Button>
              </div>
            </form>
          </Modal>
        )}
      </Stage>
    );
  },
} satisfies Meta<typeof Modal>;
export default meta;

export const Standard: StoryObj<typeof meta> = {};
export const Large: StoryObj<typeof meta> = { args: { wide: true, title: "Modifier la licence" } };
