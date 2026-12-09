"use client";

import { CheckCircle2, KanbanSquare, MousePointer2, Plus, StickyNote } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { DemoShell, type Step, typing } from "./shell";

type Note = { id: string; text: string; color: string; ticket?: string };

/** The sticky note colours of StickUp (a few of its eight). */
const COLORS = ["#f5c330", "#f9a8c9", "#93c5fd", "#86efac"];

/** What the demo says, in each language. */
const T = {
  fr: {
    title: "StickUp · Brainstorming · Épisode 13",
    hint: "Ajoute un post-it, sélectionne des idées, puis crée les tickets",
    frame: "Idées pour l'épisode",
    notes: ["Inviter une cheffe valaisanne", "Tourner en extérieur", "Extrait de 30 s pour Instagram", "Quiz avec les abonnés", "Recette en direct", "Générique en musique"],
    add: "Post-it",
    placeholder: "Une idée…",
    newIdea: "Making-of en coulisses",
    tickets: (n: number) => (n ? `Créer ${n} ticket${n > 1 ? "s" : ""}` : "Sélectionne des post-it"),
    toast: (n: number) => `${n} ticket${n > 1 ? "s" : ""} créé${n > 1 ? "s" : ""} dans TickUp`,
    toastText: "Projet WEB · colonne « À faire »",
    online: "3 sur le tableau",
  },
  en: {
    title: "StickUp · Brainstorm · Episode 13",
    hint: "Add a sticky note, select ideas, then create the tickets",
    frame: "Ideas for the episode",
    notes: ["Invite a chef from Valais", "Shoot outdoors", "30 s clip for Instagram", "Quiz with followers", "Live recipe", "Opening titles with music"],
    add: "Sticky note",
    placeholder: "An idea…",
    newIdea: "Behind-the-scenes making-of",
    tickets: (n: number) => (n ? `Create ${n} ticket${n > 1 ? "s" : ""}` : "Select sticky notes"),
    toast: (n: number) => `${n} ticket${n > 1 ? "s" : ""} created in TickUp`,
    toastText: "Project WEB · “To do” column",
    online: "3 on the board",
  },
  de: {
    title: "StickUp · Brainstorming · Folge 13",
    hint: "Füg eine Haftnotiz hinzu, wähl Ideen aus und erstelle die Tickets",
    frame: "Ideen für die Folge",
    notes: ["Eine Walliser Köchin einladen", "Draussen drehen", "30-s-Ausschnitt für Instagram", "Quiz mit den Followern", "Rezept live", "Vorspann mit Musik"],
    add: "Haftnotiz",
    placeholder: "Eine Idee…",
    newIdea: "Making-of hinter den Kulissen",
    tickets: (n: number) => (n ? `${n} Ticket${n > 1 ? "s" : ""} erstellen` : "Wähl Haftnotizen aus"),
    toast: (n: number) => `${n} Ticket${n > 1 ? "s" : ""} in TickUp erstellt`,
    toastText: "Projekt WEB · Spalte «To do»",
    online: "3 auf dem Board",
  },
} satisfies Record<Locale, unknown>;

const start = (texts: string[]): Note[] => texts.map((text, i) => ({ id: `n${i}`, text, color: COLORS[i % COLORS.length] }));

/** StickUp: a brainstorm on a board, live with others. Add a sticky note, select the ideas to keep, turn them into TickUp tickets. */
export function StickUpDemo({ color, locale = "fr" }: { color: string; locale?: Locale }) {
  const t = T[locale];
  const [notes, setNotes] = useState<Note[]>(() => start(t.notes));
  const [selected, setSelected] = useState<string[]>([]);
  const [draft, setDraft] = useState<string | null>(null);
  const [toast, setToast] = useState(0);
  const next = useRef(12);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const toggle = (id: string) => {
    if (notes.find((n) => n.id === id)?.ticket) return;
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  };
  const addNote = () => setDraft((d) => (d === null ? "" : d));
  const commit = (text = draft ?? "") => {
    if (!text.trim()) return setDraft(null);
    setNotes((ns) => [...ns, { id: `n${Date.now()}`, text: text.trim(), color: COLORS[ns.length % COLORS.length] }]);
    setDraft(null);
  };
  const createTickets = () => {
    if (!selected.length) return;
    const n = selected.length;
    setNotes((ns) => ns.map((note) => (selected.includes(note.id) ? { ...note, ticket: `WEB-${next.current++}` } : note)));
    setSelected([]);
    setToast(n);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(0), 2600);
  };
  const reset = () => {
    clearTimeout(timer.current);
    next.current = 12;
    setNotes(start(t.notes));
    setSelected([]);
    setDraft(null);
    setToast(0);
  };
  const script = (): Step[] => [
    { at: "add", do: () => setDraft(""), wait: 500 },
    ...typing(t.newIdea, (sofar) => setDraft(sofar)),
    { do: () => commit(t.newIdea), wait: 900 },
    { at: "note-n0", do: () => setSelected(["n0"]), wait: 700 },
    { at: "note-n2", do: () => setSelected(["n0", "n2"]), wait: 900 },
    { at: "tickets", do: () => {
      setNotes((ns) => ns.map((note) => (note.id === "n0" || note.id === "n2" ? { ...note, ticket: `WEB-${next.current++}` } : note)));
      setSelected([]);
      setToast(2);
    }, wait: 3200 },
  ];

  return (
    <DemoShell title={t.title} color={color} locale={locale} hint={t.hint} script={script} reset={reset} onTakeOver={() => setDraft(null)}>
      <div className="flex h-full flex-col">
        {/* The toolbar */}
        <div className="flex shrink-0 items-center gap-2 border-b border-[color:var(--edge-07)] px-3 py-2">
          <button
            type="button"
            data-demo="add"
            onClick={addNote}
            className="press flex items-center gap-1.5 rounded-lg bg-wash/[0.05] px-2.5 py-1.5 text-[11px] font-medium hover:bg-[var(--glass-05)]"
          >
            <Plus className="size-3.5" /> <StickyNote className="size-3.5" style={{ color }} /> {t.add}
          </button>
          <span className="ml-auto flex items-center gap-1.5 text-[10.5px] text-ink-3">
            <span className="flex -space-x-1.5">
              {["#6f42e6", color, "#0ea5e9"].map((c) => (
                <span key={c} className="size-4 rounded-full border-2 border-mock" style={{ background: c }} />
              ))}
            </span>
            {t.online}
          </span>
        </div>

        {/* The board: a dotted canvas, a frame and its sticky notes */}
        <div className="relative min-h-0 flex-1 overflow-hidden p-4" style={{ backgroundImage: "radial-gradient(var(--edge-12) 1px, transparent 1px)", backgroundSize: "18px 18px" }}>
          <div className="relative mx-auto max-w-[620px] rounded-xl border border-dashed border-[color:var(--edge-12)] p-3 pt-6 sm:mt-6 sm:p-5 sm:pt-7">
            <span className="absolute left-3 top-1.5 text-[10px] font-medium text-ink-3">{t.frame}</span>
            <div className="flex flex-wrap gap-4">
              {notes.map((n, i) => {
                const on = selected.includes(n.id);
                return (
                  <button
                    key={n.id}
                    type="button"
                    data-demo={`note-${n.id}`}
                    onClick={() => toggle(n.id)}
                    className={cn("demo-pop relative flex min-h-16 items-start rounded-[3px] p-2.5 text-left text-[11px] w-[calc(50%-8px)] sm:size-32 sm:text-[12.5px] leading-snug text-[#231a02] shadow-[0_8px_16px_-10px_rgba(0,0,0,0.5)] transition-transform", on && "scale-[1.04]")}
                    style={{ background: n.color, rotate: `${i % 2 ? 1 : -1.2}deg`, outline: on ? `2px solid ${color}` : undefined, outlineOffset: 2 }}
                  >
                    {n.text}
                    {n.ticket && (
                      <span className="demo-pop absolute -bottom-2 right-1.5 flex items-center gap-1 rounded-full bg-[#121214] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-white">
                        <KanbanSquare className="size-2.5" /> {n.ticket}
                      </span>
                    )}
                  </button>
                );
              })}
              {draft !== null && (
                <div className="demo-pop min-h-16 w-[calc(50%-8px)] rounded-[3px] p-2.5 shadow sm:size-32-[0_8px_16px_-10px_rgba(0,0,0,0.5)]" style={{ background: COLORS[notes.length % COLORS.length] }}>
                  <input
                    autoFocus
                    value={draft}
                    placeholder={t.placeholder}
                    onChange={(e) => setDraft(e.target.value)}
                    onBlur={() => commit()}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commit();
                      if (e.key === "Escape") setDraft(null);
                    }}
                    className="w-full bg-transparent text-[11px] sm:text-[12.5px] text-[#231a02] outline-none placeholder:text-[#231a02]/50"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Someone else on the board */}
          <span className="pointer-events-none absolute bottom-6 left-[55%] flex items-start gap-1 max-sm:hidden" style={{ animation: "bob 4s ease-in-out infinite" }}>
            <MousePointer2 className="size-3.5 fill-current" style={{ color: "#6f42e6" }} />
            <span className="rounded-full bg-[#6f42e6] px-1.5 py-px text-[9px] font-medium text-white">Léa</span>
          </span>

          <button
            type="button"
            data-demo="tickets"
            disabled={!selected.length}
            onClick={createTickets}
            className="press absolute bottom-3 right-3 flex items-center gap-1.5 rounded-xl px-3 py-2 text-[11.5px] font-medium shadow-lg transition-opacity disabled:opacity-50"
            style={{ background: color, color: "#231a02" }}
          >
            <KanbanSquare className="size-3.5" /> {t.tickets(selected.length)}
          </button>
        </div>
      </div>

      {toast > 0 && (
        <div className="demo-pop absolute right-4 top-16 z-30 flex items-center gap-2 rounded-xl border border-[color:var(--edge-12)] bg-raised px-3 py-2 shadow-2xl">
          <CheckCircle2 className="size-4 shrink-0" style={{ color }} />
          <span>
            <span className="block font-medium">{t.toast(toast)}</span>
            <span className="text-[10.5px] text-ink-3">{t.toastText}</span>
          </span>
        </div>
      )}
    </DemoShell>
  );
}
