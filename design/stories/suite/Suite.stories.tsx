import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge } from "@/components/crm/kit";
import { LiveDemo } from "@/components/demos";
import { BrandIcon } from "@/components/logo";
import { Icon } from "@/components/icons";
import { ProductGlyph, ProductIcon } from "@/components/product-icon";
import { Avatar, Button, Card, Kbd, PageHeader } from "@/components/ui";
import { productPage } from "@/lib/product-pages";
import { cn } from "@/lib/utils";
import { AccentPreview, PictoPair } from "../../src/accent-preview";
import { Code, Section } from "../../src/doc";
import { FAMILY_LABEL, STATUS, SUITE, UPCOMING, sameColour, type Family, type SuiteApp } from "../../src/suite";

const meta = { title: "Suite", parameters: { layout: "padded" } } satisfies Meta;
export default meta;
type Story = StoryObj;

const byId = (id: string) => SUITE.find((a) => a.id === id)!;
const catalogueOk = (a: SuiteApp) => (a.catalogue === "" ? a.id === "tickup" : sameColour(a.catalogue, a.day.accent));

function CatalogueCheck({ app }: { app: SuiteApp }) {
  if (catalogueOk(app)) return <p className="flex items-center gap-1.5 text-[12.5px] text-ink-2"><Icon name="success" className="text-ok" /> Couleur du catalogue du hub identique à l&apos;accent jour de l&apos;app.</p>;
  return (
    <p className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-ink-2">
      <Icon name="warning" className="text-warn" /> Le catalogue du hub dit
      <span className="inline-flex items-center gap-1 font-mono text-[11.5px]"><span className="size-3 rounded-sm" style={{ background: app.catalogue }} />{app.catalogue}</span>
      mais l&apos;app utilise
      <span className="inline-flex items-center gap-1 font-mono text-[11.5px]"><span className="size-3 rounded-sm" style={{ background: app.day.accent }} />{app.day.accent}</span>
      : à aligner dans l&apos;admin › Produits.
    </p>
  );
}

/** The frame of an app in its own accent (the toolbar is locked on this app for this story). */
function Template({ app }: { app: SuiteApp }) {
  const nav = [
    { label: "Accueil", icon: "home" as const, on: true },
    { label: "Boîte de réception", icon: "inbox" as const, count: 3 },
    { label: "Équipe", icon: "team" as const },
    { label: "Réglages", icon: "settings" as const },
  ];
  return (
    <div className="flex min-h-[420px] overflow-hidden rounded-xl border border-line bg-bg shadow-card max-md:flex-col">
      <aside className="flex w-[232px] shrink-0 flex-col border-r border-line bg-bg-2/60 p-3 backdrop-blur-xl max-md:w-full">
        <div className="flex items-center gap-2.5 px-2 pb-5 pt-2">
          {app.id === "compte" ? <BrandIcon slug="compte" className="size-8" /> : <ProductIcon id={app.id} color={app.day.accent} size="sm" className="size-8" />}
          <span>
            <span className="block font-display text-[21px] leading-none">{app.name}</span>
            <span className="block text-[11.5px] text-ink-3">by PostMelo</span>
          </span>
        </div>
        <button className="press mb-3 flex h-9 items-center gap-2 rounded-lg border border-line-strong bg-surface px-2.5 text-[13px] text-ink-3 shadow-card">
          <Icon name="search" /> Chercher
          <span className="ml-auto flex gap-0.5"><Kbd>⌘</Kbd><Kbd>K</Kbd></span>
        </button>
        <nav className="flex flex-col gap-0.5">
          {nav.map((l) => (
            <a key={l.label} href="#" onClick={(e) => e.preventDefault()} className={cn("press flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13.5px]", l.on ? "bg-surface font-medium text-ink shadow-card" : "text-ink-2 hover:bg-ink/5 hover:text-ink")}>
              <Icon name={l.icon} className={l.on ? "text-accent" : "text-ink-3"} />
              {l.label}
              {l.count && <span className="tabular ml-auto rounded-full bg-accent px-1.5 text-[11px] font-medium text-accent-ink">{l.count}</span>}
            </a>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-2.5 border-t border-line px-1.5 pt-3">
          <Avatar id="u_lea" name="Léa Fournier" size="sm" />
          <span className="min-w-0 flex-1 truncate text-[13px]">Léa Fournier</span>
        </div>
      </aside>
      <main className="min-w-0 flex-1">
        <PageHeader title="Accueil" subtitle={app.category}>
          <Button variant="primary"><Icon name="add" /> Nouveau</Button>
        </PageHeader>
        <div className="grid grid-cols-2 gap-3 p-6 max-md:grid-cols-1">
          {app.points.slice(0, 2).map((p, i) => (
            <Card key={p} className="p-4">
              <Badge tone={i === 0 ? "accent" : "ok"}>{i === 0 ? "Nouveau" : "À jour"}</Badge>
              <p className="mt-2 text-[13px] text-ink-2">{p}</p>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
}

function AppPage({ id }: { id: string }) {
  const app = byId(id);
  const page = app.id === "compte" ? null : productPage({ id: app.id, name: app.name, tagline: app.tagline, category: app.category, description: app.points.join("\n") }, "fr");
  const st = STATUS[app.status];
  return (
    <div className="max-w-[1080px]">
      <header className="mb-10 flex flex-wrap items-center gap-6">
        <PictoPair slug={app.slug} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={st.tone}>{st.label}</Badge>
            <Badge>{FAMILY_LABEL[app.family]}</Badge>
            {app.repo && <span className="font-mono text-[11.5px] text-ink-3">github · {app.repo}</span>}
          </div>
          <h1 className="mt-2 font-display text-[44px] leading-none text-ink">
            {app.name} <span className="italic text-ink-3">by PostMelo</span>
          </h1>
          <p className="mt-2 max-w-[620px] text-[15px] text-ink-2">{app.tagline}</p>
          <a className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-accent" href={app.page} target="_blank" rel="noreferrer">
            {app.page.replace("https://", "")} <Icon name="external" size="xs" />
          </a>
        </div>
      </header>

      <Section title="Accent" intro={<>Les trois lignes <Code>--accent</Code>, <Code>--accent-ink</Code>, <Code>--accent-soft</Code> que cette app change dans <Code>globals.css</Code>. Tout le reste est identique au hub.</>}>
        <div className="grid grid-cols-2 gap-3 max-md:grid-cols-1">
          <AccentPreview mode={app.day} night={false} label="Jour" />
          <AccentPreview mode={app.night} night label="Nuit" />
        </div>
        <div className="mt-3">
          <CatalogueCheck app={app} />
        </div>
      </Section>

      {page && (
        <Section title={page.headline.join(" ")} intro={page.intro}>
          <div className="grid grid-cols-3 gap-3 max-md:grid-cols-1">
            {page.features.map((f) => (
              <Card key={f.title} className="p-4">
                <span className="inline-flex size-10 items-center justify-center rounded-[10px] bg-accent-soft text-accent">
                  <f.icon width={20} height={20} strokeWidth={1.6} aria-hidden />
                </span>
                <p className="mt-3 text-[14px] font-medium text-ink">{f.title}</p>
                {f.text && <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">{f.text}</p>}
              </Card>
            ))}
          </div>
          {page.links.length > 0 && (
            <div className="mt-5 flex flex-col gap-2">
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-ink-3">Avec le reste de la suite</p>
              {page.links.map((l) => (
                <p key={l.id} className="flex items-start gap-2 text-[13px] text-ink-2">
                  <ProductGlyph id={l.id} className="mt-0.5 text-ink-3" />
                  <span><b className="font-medium text-ink">{SUITE.find((a) => a.id === l.id)?.name ?? l.id}</b> · {l.text}</span>
                </p>
              ))}
            </div>
          )}
        </Section>
      )}

      {app.id !== "compte" && (
        <Section title="Démo en direct" intro="La même démo que sur postmelo.ch : elle se joue seule, clique dedans pour prendre la main.">
          <LiveDemo id={app.id} name={app.name} color={app.day.accent} />
        </Section>
      )}

      <Section title="Gabarit dans son accent" intro="Barre latérale 232 px, titre serif 28 px, un seul bouton plein. Bascule jour / nuit dans la barre d'outils.">
        <Template app={app} />
      </Section>
    </div>
  );
}

function Overview() {
  const families: Family[] = ["hub", "equipe", "media", "pilotage"];
  const offCharter = SUITE.filter((a) => !catalogueOk(a));
  return (
    <div className="max-w-[1080px]">
      <h1 className="font-display text-[48px] leading-none text-ink">
        La suite <span className="italic text-accent">PostMelo</span>
      </h1>
      <p className="mt-3 max-w-[640px] text-[15px] text-ink-2">
        {SUITE.length - 1} logiciels et un compte unique. Même tokens, mêmes composants, même ton : seule la couleur d&apos;accent change. Chaque logiciel a sa page dans cette section.
      </p>

      {families.map((f) => (
        <Section key={f} title={FAMILY_LABEL[f]} className="mt-10">
          <div className="grid grid-cols-3 gap-3 max-lg:grid-cols-2 max-md:grid-cols-1">
            {SUITE.filter((a) => a.family === f).map((a) => (
              <Card key={a.id} className="flex flex-col gap-3 p-4">
                <div className="flex items-center gap-3">
                  {a.id === "compte" ? <BrandIcon slug="compte" className="size-10" /> : <ProductIcon id={a.id} color={a.day.accent} />}
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-[22px] leading-none text-ink">{a.name}</p>
                    <p className="mt-1 text-[12px] text-ink-3">{a.category}</p>
                  </div>
                  <Badge tone={STATUS[a.status].tone}>{STATUS[a.status].label}</Badge>
                </div>
                <p className="text-[13px] leading-relaxed text-ink-2">{a.tagline}</p>
                <div className="mt-auto flex items-center gap-2 text-[11.5px] text-ink-3">
                  <span className="size-4 rounded-full border border-line" style={{ background: a.day.accent }} title={`Jour ${a.day.accent}`} />
                  <span className="size-4 rounded-full border border-line" style={{ background: a.night.accent }} title={`Nuit ${a.night.accent}`} />
                  <span className="font-mono">{a.day.accent}</span>
                  {!catalogueOk(a) && <span className="ml-auto flex items-center gap-1 text-warn"><Icon name="warning" size="xs" /> catalogue</span>}
                </div>
              </Card>
            ))}
          </div>
        </Section>
      ))}

      <Section title="À venir">
        {UPCOMING.map((u) => (
          <Card key={u.id} className="flex items-center gap-3 border-dashed p-4">
            <ProductIcon id={u.id} />
            <div>
              <p className="text-[14px] font-medium text-ink">{u.name} · <span className="font-normal text-ink-2">{u.role}</span></p>
              <p className="text-[12.5px] text-ink-3">{u.note}</p>
            </div>
          </Card>
        ))}
      </Section>

      {offCharter.length > 0 && (
        <Section title="À aligner" intro="La couleur du catalogue du hub (site, admin, page produit) doit être l'accent jour de l'app. Valeurs du catalogue de départ : à corriger dans l'admin › Produits si ce n'est pas déjà fait.">
          <div className="divide-y divide-line rounded-xl border border-line bg-surface shadow-card">
            {offCharter.map((a) => (
              <div key={a.id} className="px-4 py-3">
                <p className="mb-1 text-[13.5px] font-medium text-ink">{a.name}</p>
                <CatalogueCheck app={a} />
              </div>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}

export const VueDensemble: Story = { name: "Vue d'ensemble", render: () => <Overview /> };

const appStory = (id: string): Story => ({ name: byId(id).name, globals: { accent: id }, render: () => <AppPage id={id} /> });
export const Compte = appStory("compte");
export const Lamio = appStory("lamio");
export const Cairn = appStory("cairn");
export const TickUp = appStory("tickup");
export const StickUp = appStory("stickup");
export const Alfred = appStory("alfred");
export const Metricove = appStory("metricove");
export const Nino = appStory("nino");
export const Maya = appStory("maya");
export const Orbi = appStory("orbi");
