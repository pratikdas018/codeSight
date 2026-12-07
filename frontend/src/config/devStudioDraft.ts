// One ephemeral, same-tab handoff. No source in URLs, storage, analytics or requests.
let draft: { id: string; title: string; source: string } | null = null;
export function createDevStudioDraft(source: string) {
  if (source.length > 20000)
    throw new Error("Source exceeds 20,000 characters.");
  draft = { id: crypto.randomUUID(), title: "Dev Studio draft", source };
  return `/playground?language=javascript&devDraft=${encodeURIComponent(draft.id)}`;
}
export function getDevStudioDraft(id: string | null) {
  return id && draft?.id === id
    ? { title: draft.title, source: draft.source }
    : null;
}
