import { useEffect, useMemo, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { toast } from "sonner";
import { Badge } from "@/components/crm/kit";
import { EmptyState } from "@/components/empty-art";
import { Icon, type IconName } from "@/components/icons";
import { ProductGlyph } from "@/components/product-icon";
import { Avatar, Button, Card, Field, inputClass, Kbd, PageHeader } from "@/components/ui";
import { cn } from "@/lib/utils";
import { Stage } from "../../src/doc";
import { SUITE } from "../../src/suite";

const meta = { title: "Modèles/Interfaces" } satisfies Meta;
export default meta;
type Story = StoryObj;

/* ---------- Réglages ---------- */

function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string; icon?: IconName }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-[12px] font-medium text-ink-2">{label}</p>
      <div className="flex gap-2" role="group" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.value}
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={cn("press flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border text-[13px]", value === o.value ? "border-accent/60 bg-accent-soft text-ink" : "border-line-strong text-ink-2 hover:bg-surface-2")}
          >
            {o.icon && <Icon name={o.icon} />}
            {o.label}
            {value === o.value && <Icon name="confirm" size="xs" className="text-accent" />}
          </button>
        ))}
      </div>
    </div>
  );
}

function Toggle({ label, hint, defaultOn }: { label: string; hint: string; defaultOn?: boolean }) {
  const [on, setOn] = useState(!!defaultOn);
  return (
    <label className="flex cursor-pointer items-start gap-3 py-3">
      <span className="flex-1">
        <span className="block text-[13.5px] text-ink">{label}</span>
        <span className="block text-[12px] text-ink-3">{hint}</span>
      </span>
      <button role="switch" aria-checked={on} aria-label={label} onClick={() => setOn((v) => !v)} className={cn("relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors", on ? "bg-accent" : "bg-ink/15")}>
        <span className={cn("settle absolute top-0.5 left-0.5 size-4 rounded-full bg-surface shadow-card", on && "translate-x-4")} />
      </button>
    </label>
  );
}

export const Reglages: Story = {
  name: "Réglages",
  parameters: { layout: "fullscreen", docs: { description: { story: "Même structure dans chaque logiciel : Profil, Apparence (Thème + Animations, comme Compte › Apparence), Notifications. Un réglage s'applique tout de suite, sans bouton Enregistrer." } } },
  render: function Render() {
    const [theme, setTheme] = useState<"system" | "light" | "dark">("system");
    const [motion, setMotion] = useState<"system" | "reduce" | "full">("system");
    return (
      <div>
        <PageHeader title="Réglages" subtitle="Ton profil et l'apparence de l'app" />
        <div className="grid max-w-[760px] gap-5 p-7 max-md:p-4">
          <Card className="flex flex-col gap-4">
            <h2 className="font-display text-[22px] leading-none">Profil</h2>
            <div className="flex items-center gap-3">
              <Avatar id="u_lea" name="Léa Fournier" size="lg" />
              <Button size="sm">Changer la photo</Button>
            </div>
            <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
              <Field label="Nom"><input className={inputClass} defaultValue="Léa Fournier" /></Field>
              <Field label="E-mail" hint="Sert aussi à te connecter."><input className={inputClass} defaultValue="lea@exemple.ch" /></Field>
            </div>
          </Card>
          <Card className="flex flex-col gap-4">
            <h2 className="font-display text-[22px] leading-none">Apparence</h2>
            <Choice label="Thème" value={theme} onChange={setTheme} options={[{ value: "system", label: "Auto", icon: "system" }, { value: "light", label: "Clair", icon: "light" }, { value: "dark", label: "Sombre", icon: "dark" }]} />
            <Choice label="Animations" value={motion} onChange={setMotion} options={[{ value: "system", label: "Auto" }, { value: "full", label: "Complètes" }, { value: "reduce", label: "Réduites" }]} />
            <p className="text-[12px] text-ink-3">« Réduites » remplace les déplacements par des fondus courts et arrête ce qui tourne en boucle.</p>
          </Card>
          <Card className="divide-y divide-line py-2">
            <h2 className="pb-3 pt-2 font-display text-[22px] leading-none">Notifications</h2>
            <Toggle label="Mentions et messages directs" hint="Sur ton téléphone et dans le navigateur." defaultOn />
            <Toggle label="Résumé du matin" hint="Un e-mail à 8 h avec ce qui t'attend." />
            <Toggle label="Alertes de sécurité" hint="Nouvelle connexion, code changé. Toujours conseillé." defaultOn />
          </Card>
        </div>
      </div>
    );
  },
};

/* ---------- Palette ⌘K ---------- */

type Cmd = { group: string; label: string; icon?: IconName; app?: string; hint?: string };
const COMMANDS: Cmd[] = [
  ...SUITE.filter((a) => a.id !== "compte").map((a) => ({ group: "Ouvrir", label: a.name, app: a.id, hint: a.category })),
  { group: "Actions", label: "Nouveau client", icon: "add", hint: "C" },
  { group: "Actions", label: "Nouveau ticket", icon: "add", hint: "T" },
  { group: "Actions", label: "Inviter une personne", icon: "team" },
  { group: "Actions", label: "Passer en mode sombre", icon: "dark" },
  { group: "Personnes", label: "Camille Rochat", icon: "user" },
  { group: "Personnes", label: "Léa Fournier", icon: "user" },
];

function Palette() {
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useMemo(() => COMMANDS.filter((c) => (c.label + " " + (c.hint ?? "")).toLowerCase().includes(q.toLowerCase())), [q]);
  useEffect(() => input.current?.focus(), []);
  useEffect(() => setI(0), [q]);
  const run = (c: Cmd) => toast(c.group === "Ouvrir" ? `Ouverture de ${c.label}` : c.label);
  let lastGroup = "";
  return (
    <div className="dialog-popup mx-auto mt-10 w-full max-w-[560px] overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-[0_30px_80px_-20px_rgba(0,0,0,0.45)]" role="dialog" aria-modal aria-label="Chercher partout">
      <div className="flex items-center gap-2 border-b border-line px-4">
        <Icon name="search" size="lg" className="text-ink-3" />
        <input
          ref={input}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") (e.preventDefault(), setI((v) => Math.min(v + 1, list.length - 1)));
            if (e.key === "ArrowUp") (e.preventDefault(), setI((v) => Math.max(v - 1, 0)));
            if (e.key === "Enter" && list[i]) run(list[i]);
          }}
          placeholder="Chercher une app, une action, une personne…"
          aria-label="Chercher"
          className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3"
        />
        <Kbd>Échap</Kbd>
      </div>
      <div className="scroll-thin max-h-[360px] overflow-y-auto p-2" role="listbox">
        {list.length === 0 && <p className="px-3 py-8 text-center text-[13px] text-ink-3">Rien pour « {q} ». Essaie un nom de client ou d&apos;app.</p>}
        {list.map((c, k) => {
          const head = c.group !== lastGroup ? ((lastGroup = c.group), <p key={c.group} className="px-2.5 pb-1 pt-2 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-3">{c.group}</p>) : null;
          return (
            <div key={c.group + c.label}>
              {head}
              <button
                role="option"
                aria-selected={k === i}
                onMouseEnter={() => setI(k)}
                onClick={() => run(c)}
                className={cn("flex h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13.5px]", k === i ? "bg-accent-soft text-ink" : "text-ink-2")}
              >
                {c.app ? <ProductGlyph id={c.app} className={k === i ? "text-accent" : "text-ink-3"} /> : <Icon name={c.icon!} className={k === i ? "text-accent" : "text-ink-3"} />}
                <span className="flex-1">{c.label}</span>
                {c.hint && <span className="text-[12px] text-ink-3">{c.hint.length === 1 ? <Kbd>{c.hint}</Kbd> : c.hint}</span>}
              </button>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-3 border-t border-line px-4 py-2 text-[11.5px] text-ink-3">
        <span className="flex items-center gap-1"><Kbd>↑</Kbd><Kbd>↓</Kbd> naviguer</span>
        <span className="flex items-center gap-1"><Kbd>↵</Kbd> ouvrir</span>
        <span className="ml-auto flex items-center gap-1"><Kbd>⌘</Kbd><Kbd>K</Kbd> partout dans la suite</span>
      </div>
    </div>
  );
}

export const PaletteCmdK: Story = {
  name: "Palette ⌘K",
  parameters: { docs: { description: { story: "⌘K ouvre la même palette dans chaque logiciel : ouvrir une app de la suite, lancer une action, trouver une personne. Tout au clavier." } } },
  render: () => (
    <Stage height={560}>
      <div className="dialog-backdrop absolute inset-0 bg-[rgba(15,14,12,0.3)] backdrop-blur-[2px]" />
      <div className="relative px-4">
        <Palette />
      </div>
    </Stage>
  ),
};

/* ---------- Mobile ---------- */

function Phone({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mx-auto h-[720px] w-[360px] overflow-hidden rounded-[44px] border-[10px] border-[#26251f] bg-bg shadow-card" style={{ transform: "translateZ(0)" }}>
      <div className="absolute left-1/2 top-2 z-10 h-6 w-28 -translate-x-1/2 rounded-full bg-[#26251f]" />
      {children}
    </div>
  );
}

export const Mobile: Story = {
  name: "Mobile",
  parameters: { docs: { description: { story: "Sur téléphone : en-tête compact, onglets en bas (icônes 24 px, cibles 44 pt), feuille qui monte du bas pour les actions. Même tokens, même accent." } } },
  render: function Render() {
    const [tab, setTab] = useState(0);
    const [sheet, setSheet] = useState(false);
    const tabs: { label: string; icon: IconName }[] = [
      { label: "Accueil", icon: "home" },
      { label: "Messages", icon: "message" },
      { label: "Chercher", icon: "search" },
      { label: "Profil", icon: "user" },
    ];
    return (
      <Phone>
        <div className="flex h-full flex-col">
          <header className="flex items-end justify-between border-b border-line px-5 pb-3 pt-12">
            <h1 className="font-display text-[30px] leading-none">{tabs[tab].label}</h1>
            <Button size="sm" variant="primary" onClick={() => setSheet(true)} aria-label="Nouveau"><Icon name="add" /></Button>
          </header>
          <div className="flex-1 space-y-2 overflow-y-auto p-4">
            {["Camille Rochat", "Léa Fournier", "Marc Dubois", "Julie Perret"].map((n, k) => (
              <div key={n} className="rise flex items-center gap-3 rounded-xl border border-line bg-surface p-3 shadow-card" style={{ animationDelay: `${k * 40}ms` }}>
                <Avatar id={n} name={n} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-medium">{n}</p>
                  <p className="truncate text-[12.5px] text-ink-3">On se voit demain pour la démo ?</p>
                </div>
                {k === 0 && <span className="size-2 rounded-full bg-accent" aria-label="Non lu" />}
              </div>
            ))}
          </div>
          <nav className="grid grid-cols-4 border-t border-line bg-bg-2/80 pb-5 pt-1.5 backdrop-blur-xl">
            {tabs.map((t, k) => (
              <button key={t.label} onClick={() => setTab(k)} className={cn("press flex h-12 flex-col items-center justify-center gap-0.5 text-[10.5px]", k === tab ? "text-accent" : "text-ink-3")} aria-current={k === tab ? "page" : undefined}>
                <Icon name={t.icon} size="xl" />
                {t.label}
              </button>
            ))}
          </nav>
          {sheet && (
            <>
              <div className="dialog-backdrop absolute inset-0 bg-[rgba(15,14,12,0.3)]" onClick={() => setSheet(false)} />
              <div className="sheet absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-line-strong bg-surface p-5 pb-8 shadow-card" role="dialog" aria-label="Nouveau">
                <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-ink/15" />
                <p className="mb-3 font-display text-[22px] leading-none">Nouveau</p>
                {(["message", "calendar", "file"] as IconName[]).map((ic, k) => (
                  <button key={ic} onClick={() => setSheet(false)} className="press flex h-12 w-full items-center gap-3 rounded-lg px-2 text-[14px] hover:bg-ink/5">
                    <Icon name={ic} size="lg" className="text-accent" /> {["Message", "Rendez-vous", "Note"][k]}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </Phone>
    );
  },
};

/* ---------- États ---------- */

export const Etats: Story = {
  name: "Chargement, vide, erreur, hors ligne",
  parameters: { docs: { description: { story: "Chaque écran prévoit ses quatre états. Squelette au-delà de 300 ms, état vide qui dit quoi faire, erreur qui dit quoi faire, bandeau hors ligne discret." } } },
  render: () => (
    <div className="grid max-w-[960px] grid-cols-2 gap-4 max-md:grid-cols-1">
      <Card>
        <Badge>Chargement</Badge>
        <div className="mt-4 flex flex-col gap-3">
          {[0, 1, 2].map((k) => (
            <div key={k} className="flex items-center gap-3">
              <div className="skeleton size-8 rounded-lg" />
              <div className="flex-1 space-y-1.5">
                <div className="skeleton h-3 w-2/3" />
                <div className="skeleton h-2.5 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Card className="p-0">
        <div className="px-5 pt-5"><Badge>Vide</Badge></div>
        <EmptyState icon="inbox" title="Aucun message" action={<Button variant="primary"><Icon name="send" /> Écrire</Button>}>
          Les messages de ton équipe arrivent ici.
        </EmptyState>
      </Card>
      <Card>
        <Badge tone="danger">Erreur</Badge>
        <div className="mt-4 flex items-start gap-3 rounded-lg border border-danger/30 bg-danger/8 p-3">
          <Icon name="error" className="mt-0.5 text-danger" />
          <div className="flex-1">
            <p className="text-[13.5px] font-medium text-ink">Les licences n&apos;ont pas pu être chargées.</p>
            <p className="mt-0.5 text-[12.5px] text-ink-2">Le serveur ne répond pas. Réessaie dans un instant ; si ça continue, Orbi a déjà reçu l&apos;alerte.</p>
            <Button size="sm" className="mt-3"><Icon name="refresh" /> Réessayer</Button>
          </div>
        </div>
      </Card>
      <Card>
        <Badge tone="warn">Hors ligne</Badge>
        <div className="mt-4 flex items-center gap-2 rounded-lg bg-warn/12 px-3 py-2 text-[12.5px] text-ink">
          <Icon name="warning" className="text-warn" /> Tu es hors ligne. Tes messages partent dès le retour du réseau.
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-[13px] text-ink-2">
          <Icon name="time" className="text-ink-3" /> « On se voit demain ? » · en attente
        </div>
      </Card>
      <Card className="col-span-2 max-md:col-span-1">
        <Badge tone="ok">Réussite</Badge>
        <div className="mt-4 flex items-center gap-3">
          <svg className="draw size-8 text-ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
          <div>
            <p className="text-[14px] font-medium">Licence activée</p>
            <p className="text-[12.5px] text-ink-2">12 places sur Lamio pour Atelier Fournier Sàrl. Un e-mail est parti à Léa.</p>
          </div>
        </div>
      </Card>
    </div>
  ),
};

/* ---------- Connexion ---------- */

export const Connexion: Story = {
  name: "Connexion (Postmelo ID)",
  parameters: { layout: "fullscreen", docs: { description: { story: "Un seul écran de connexion pour toute la suite : il porte le picto du logiciel qui demande, puis renvoie vers lui." } } },
  render: function Render() {
    const [step, setStep] = useState<"email" | "code">("email");
    return (
      <div className="flex min-h-[640px] items-center justify-center p-6">
        <Card className="w-full max-w-[400px] p-7">
          <div className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/_compte/brand/compte/icon-light-128.png" alt="" width={36} height={36} className="theme-light" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/_compte/brand/compte/icon-dark-128.png" alt="" width={36} height={36} className="theme-dark" />
            <Icon name="next" className="text-ink-3" />
            <ProductGlyph id="lamio" className="text-[#6f42e6]" />
          </div>
          <h1 className="mt-5 font-display text-[30px] leading-none">{step === "email" ? "Se connecter à Lamio" : "Vérifie tes e-mails"}</h1>
          <p className="mt-2 text-[13.5px] text-ink-2">{step === "email" ? "Avec ton compte PostMelo, le même pour toute la suite." : "Un code à 6 chiffres vient de partir à lea@exemple.ch."}</p>
          <form className="mt-6 flex flex-col gap-4" onSubmit={(e) => (e.preventDefault(), setStep(step === "email" ? "code" : "email"))}>
            {step === "email" ? (
              <Field label="E-mail"><input className={inputClass} type="email" defaultValue="lea@exemple.ch" autoComplete="email" /></Field>
            ) : (
              <Field label="Code" hint="Il expire dans 10 minutes."><input className={`${inputClass} tabular text-center font-mono text-[20px] tracking-[0.4em]`} inputMode="numeric" maxLength={6} placeholder="000000" /></Field>
            )}
            <Button variant="primary" type="submit" className="h-10">{step === "email" ? "Continuer" : "Valider"}</Button>
            <Button variant="secondary" type="button" className="h-10"><Icon name="passkey" /> Clé d&apos;accès</Button>
          </form>
        </Card>
      </div>
    );
  },
};
