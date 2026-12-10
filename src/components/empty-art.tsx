/**
 * PostMelo · Illustration d'état vide (charte, chapitre 14).
 * Pas de personnage, pas d'image : deux fragments d'interface fantômes + une tuile d'icône.
 * Entièrement en tokens, donc juste le jour comme la nuit, sans second fichier.
 *
 *   <EmptyState icon="inbox" title="Aucun message" action={<Button>Écrire</Button>}>
 *     Les messages de ton équipe arrivent ici.
 *   </EmptyState>
 */
import type { ReactNode } from "react";
import { Icon, type IconName } from "./icons";

export function EmptyArt({ icon }: { icon: IconName }) {
  return (
    <div aria-hidden className="relative h-[104px] w-[148px]">
      {/* fragment arrière */}
      <div className="absolute left-[22px] top-0 h-[64px] w-[118px] rounded-[10px] border border-line bg-surface-2 p-3">
        <div className="h-1.5 w-12 rounded-full bg-ink/10" />
        <div className="mt-2 h-1.5 w-20 rounded-full bg-ink/[0.06]" />
      </div>
      {/* fragment avant */}
      <div className="absolute bottom-0 left-0 h-[64px] w-[124px] rounded-[10px] border border-line bg-surface p-3 shadow-card">
        <div className="flex items-center gap-2">
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
            <Icon name={icon} size="sm" />
          </span>
          <div className="flex-1">
            <div className="h-1.5 w-14 rounded-full bg-ink/15" />
            <div className="mt-1.5 h-1.5 w-10 rounded-full bg-ink/[0.07]" />
          </div>
        </div>
        <div className="mt-2.5 h-1.5 w-[92px] rounded-full bg-ink/[0.06]" />
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, children, action }: { icon: IconName; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <EmptyArt icon={icon} />
      <h3 className="mt-6 font-display text-[22px] leading-none text-ink">{title}</h3>
      {children && <p className="mt-2 max-w-[340px] text-[13px] text-ink-2">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
