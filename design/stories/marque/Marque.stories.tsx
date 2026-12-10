import type { Meta, StoryObj } from "@storybook/react-vite";
import { Logo, SuiteLogo } from "@/components/logo";
import { Icon } from "@/components/icons";
import { Button, Card } from "@/components/ui";
import { DAY, NIGHT, PictoPair } from "../../src/accent-preview";
import { Code, Section } from "../../src/doc";
import { SUITE } from "../../src/suite";

const meta = { title: "Marque" } satisfies Meta;
export default meta;
type Story = StoryObj;

function Pictos() {
  const all = [{ slug: "postmelo", name: "PostMelo (suite)" }, ...SUITE.map((a) => ({ slug: a.slug, name: a.name }))];
  return (
    <div className="max-w-[1080px]">
      <Section
        title="Pictos"
        intro={
          <>
            Chaque logiciel a un picto en deux variantes, jour et nuit, livrées dans <Code>public/_compte/brand/&lt;slug&gt;/</Code>. Dans l&apos;interface, les deux sont dans la page et CSS montre la bonne (<Code>BrandIcon</Code>, classes <Code>.theme-light</Code> / <Code>.theme-dark</Code>). Jamais de filtre <Code>invert</Code>.
          </>
        }
      >
        <div className="grid grid-cols-3 gap-4 max-lg:grid-cols-2 max-md:grid-cols-1">
          {all.map((p) => (
            <Card key={p.slug} className="flex flex-col gap-3 p-4">
              <PictoPair slug={p.slug} size={56} />
              <p className="text-[13.5px] font-medium text-ink">{p.name}</p>
              <p className="font-mono text-[11px] text-ink-3">brand/{p.slug}/icon-light-128.png · icon-dark-128.png</p>
            </Card>
          ))}
        </div>
      </Section>

      <Section title="Tailles" intro="Sous 20 px, le picto devient illisible : on passe au glyphe Lucide du logiciel (productGlyphs).">
        <div className="flex flex-wrap items-end gap-6">
          <div className="flex flex-col items-center gap-2">
            <Icon name="message" className="text-accent" />
            <span className="font-mono text-[11px] text-ink-3">16 px · glyphe</span>
          </div>
          {[28, 40, 56, 96].map((s) => (
            <div key={s} className="flex flex-col items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/_compte/brand/lamio/icon-light-128.png" alt="" width={s} height={s} className="theme-light" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/_compte/brand/lamio/icon-dark-128.png" alt="" width={s} height={s} className="theme-dark" />
              <span className="font-mono text-[11px] text-ink-3">{s} px</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Logo de la suite et du compte" intro={<><Code>SuiteLogo</Code> (le « p » neutre) pour le site public et l&apos;admin de la suite. <Code>Logo</Code> (le cadenas vert) pour la connexion et Mon compte.</>}>
        <div className="flex flex-wrap gap-6">
          <Card className="flex items-center gap-3 p-4">
            <SuiteLogo className="size-10" />
            <span className="font-display text-[26px] leading-none">PostMelo</span>
          </Card>
          <Card className="flex items-center gap-3 p-4">
            <Logo className="size-10" />
            <span className="font-display text-[26px] leading-none">Compte PostMelo</span>
          </Card>
        </div>
      </Section>

      <Section title="Signature d'un logiciel" intro="Dans l'app : le nom seul. Partout ailleurs (site, stores, réseaux, e-mails) : « Produit by PostMelo ». La marque s'écrit toujours PostMelo, M majuscule.">
        <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
          {[false, true].map((night) => {
            const s = night ? NIGHT : DAY;
            return (
              <div key={String(night)} className="flex items-center gap-3 rounded-xl p-5" style={{ background: s.surface, color: s.ink, border: `1px solid ${s.line}` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/_compte/brand/orbi/icon-${night ? "dark" : "light"}-128.png`} alt="" width={44} height={44} />
                <span className="font-display text-[30px] leading-none">
                  Orbi <span className="italic" style={{ color: s.ink3 }}>by PostMelo</span>
                </span>
              </div>
            );
          })}
        </div>
      </Section>
    </div>
  );
}

const DOS: [string, string][] = [
  ["Enregistrer", "Valider les modifications"],
  ["Nouveau client", "Créer un nouvel enregistrement client"],
  ["Le paiement a échoué. Vérifie la carte dans Facturation.", "Erreur 402 : transaction refusée"],
  ["Aucun client pour l'instant. Ajoute le premier avec « Nouveau client ».", "Rien à afficher"],
  ["Supprimer Léa Fournier ? Ses notes partent aussi.", "Êtes-vous sûr ?"],
  ["Lamio by PostMelo", "Lamio de Postmelo"],
];

function Writing() {
  return (
    <div className="max-w-[900px]">
      <Section title="Écrire dans l'interface" intro="Français d'abord, puis anglais et allemand. On tutoie. Phrases courtes, verbe au début, aucun jargon technique.">
        <div className="divide-y divide-line rounded-xl border border-line bg-surface shadow-card">
          <div className="grid grid-cols-2 gap-4 px-4 py-2 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-3">
            <span className="flex items-center gap-1.5"><Icon name="success" size="xs" className="text-ok" /> Oui</span>
            <span className="flex items-center gap-1.5"><Icon name="failed" size="xs" className="text-danger" /> Non</span>
          </div>
          {DOS.map(([yes, no]) => (
            <div key={yes} className="grid grid-cols-2 gap-4 px-4 py-3 text-[13.5px]">
              <span className="text-ink">{yes}</span>
              <span className="text-ink-3 line-through decoration-danger/50">{no}</span>
            </div>
          ))}
        </div>
      </Section>
      <Section title="Les règles">
        <ul className="grid grid-cols-2 gap-3 max-md:grid-cols-1">
          {[
            ["Boutons", "Un verbe ou un nom court. Le bouton principal dit ce qui va se passer."],
            ["Erreurs", "Ce qui s'est passé, puis quoi faire. Jamais de code d'erreur seul."],
            ["États vides", "Quoi faire pour remplir l'écran, pas « rien »."],
            ["Accroche produit", "Une phrase. Quatre fonctions au maximum."],
            ["Chiffres", "Format suisse : 12 480, CHF 9 840, 10 décembre 2026."],
            ["Démo", "Personnes fictives : Camille, Léa, Marc, Julie, Nora. Jamais de vrais clients."],
          ].map(([t, d]) => (
            <Card key={t} className="p-4">
              <p className="text-[14px] font-medium text-ink">{t}</p>
              <p className="mt-1 text-[13px] text-ink-2">{d}</p>
            </Card>
          ))}
        </ul>
      </Section>
      <Section title="Exemple">
        <Card className="max-w-[420px]">
          <p className="font-display text-[24px] leading-none">Supprimer ce client ?</p>
          <p className="mt-2 text-[13.5px] text-ink-2">Atelier Fournier Sàrl, ses 3 contacts et ses 2 licences seront effacés. Tu ne pourras pas revenir en arrière.</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost">Garder</Button>
            <Button variant="danger"><Icon name="delete" /> Supprimer</Button>
          </div>
        </Card>
      </Section>
    </div>
  );
}

export const PictosEtLogos: Story = { name: "Pictos et logos", render: () => <Pictos /> };
export const Ecrire: Story = { name: "Écrire", render: () => <Writing /> };
