export const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-tdv-focus";

// Arbitrary `transform` instead of Tailwind's scale/rotate utilities: the
// package stylesheet ships without the base layer that defines their variables.
export const press =
  "transition-transform duration-150 ease-tdv-out active:[transform:scale(0.97)] motion-reduce:transition-none";

export const chevron =
  "shrink-0 text-tdv-icon transition-transform duration-150 ease-tdv-out motion-reduce:transition-none";

export const chevronOpen = "[transform:rotate(90deg)]";

export const summaryReset =
  "list-none before:hidden [&::-webkit-details-marker]:hidden";

export const panel =
  "overflow-hidden rounded-xl border border-tdv-line bg-tdv-panel";

export const sectionTitle =
  "text-base font-semibold tracking-tight text-tdv-text";

export const chip =
  "inline-flex h-5 items-center whitespace-nowrap rounded-md bg-tdv-chip px-1.5 text-xs text-tdv-chip-text";

export const iconButton = `inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-tdv-muted hover-fine:bg-tdv-hover hover-fine:text-tdv-text ${press} ${focusRing}`;

export const secondaryButton = `inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-tdv-line px-3 text-sm font-medium text-tdv-text hover-fine:bg-tdv-hover disabled:cursor-not-allowed disabled:opacity-50 ${press} ${focusRing}`;

export const segmented =
  "inline-flex shrink-0 rounded-lg border border-tdv-line p-0.5";

export const segmentedItem = `h-[1.625rem] rounded-md px-2.5 text-xs font-medium text-tdv-muted aria-pressed:bg-tdv-chip aria-pressed:text-tdv-text ${focusRing}`;

export const row =
  "flex min-h-10 items-center gap-3 rounded-lg border border-tdv-line bg-tdv-panel py-1.5 pl-2 pr-1.5";

export const rowAddress =
  "min-w-0 flex-1 select-all break-all font-mono text-[0.8125rem] text-tdv-text";

export const badge =
  "inline-flex h-6 min-w-[4.5rem] shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-md px-2 text-xs font-medium";

export type Tone = "read" | "write" | "invoke" | "subscribe" | "neutral";

export const toneClasses: Record<Tone, string> = {
  read: "bg-tdv-read-soft text-tdv-read",
  write: "bg-tdv-write-soft text-tdv-write",
  invoke: "bg-tdv-invoke-soft text-tdv-invoke",
  subscribe: "bg-tdv-subscribe-soft text-tdv-subscribe",
  neutral: "bg-tdv-neutral-soft text-tdv-neutral",
};

const opTones: Record<string, Tone> = {
  readproperty: "read",
  readmultipleproperties: "read",
  readallproperties: "read",
  writeproperty: "write",
  writemultipleproperties: "write",
  writeallproperties: "write",
  invokeaction: "invoke",
  observeproperty: "subscribe",
  observeallproperties: "subscribe",
  subscribeevent: "subscribe",
};

export const getOpTone = (op: unknown): Tone =>
  typeof op === "string" ? (opTones[op] ?? "neutral") : "neutral";
