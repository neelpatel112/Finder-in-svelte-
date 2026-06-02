// ─────────────────────────────────────────────────────────────
//  stores/index.ts  (v3)
//  All Svelte reactive state in one place.
//  Components import stores — never the FS class directly.
// ─────────────────────────────────────────────────────────────

import { writable, derived, get } from "svelte/store";
import { FinderFS } from "../lib/fs";
import { TrashStore } from "../lib/trash";
import type { FSNode, ViewMode, SortState, SortField, SortDir } from "../types/fs";

// ── Singletons ────────────────────────────────────────────────
export const fs    = new FinderFS();
export const trash = new TrashStore();

// ── Reactive tick bridges ─────────────────────────────────────
//  Every FS/Trash mutation fires their internal listeners,
//  which bump these ticks, which invalidates derived stores.
const fsTick    = writable(0);
const trashTick = writable(0);

fs.subscribe(()    => fsTick.update(n => n + 1));
trash.subscribe(() => trashTick.update(n => n + 1));

// ── Navigation ────────────────────────────────────────────────
export type NavMode = "folder" | "recents" | "starred" | "trash" | "tag" | "search";

export interface NavState {
  mode:     NavMode;
  folderId: string | null;   // used when mode === "folder"
  tagId?:   string;          // used when mode === "tag"
}

export const nav = writable<NavState>({ mode: "folder", folderId: null });

// Back/forward history
interface HistoryStack { stack: NavState[]; pos: number; }
const history = writable<HistoryStack>({ stack: [{ mode: "folder", folderId: null }], pos: 0 });

// Push a new nav state (used by sidebar clicks, folder double-clicks, breadcrumb)
export function navigateTo(state: NavState): void {
  searchQuery.set("");
  selectedIds.set(new Set());
  nav.set(state);

  history.update(h => {
    const stack = h.stack.slice(0, h.pos + 1);
    stack.push(state);
    return { stack, pos: stack.length - 1 };
  });
}

export function goBack(): void {
  history.update(h => {
    if (h.pos <= 0) return h;
    const pos = h.pos - 1;
    nav.set(h.stack[pos]);
    selectedIds.set(new Set());
    searchQuery.set("");
    return { ...h, pos };
  });
}

export function goForward(): void {
  history.update(h => {
    if (h.pos >= h.stack.length - 1) return h;
    const pos = h.pos + 1;
    nav.set(h.stack[pos]);
    selectedIds.set(new Set());
    searchQuery.set("");
    return { ...h, pos };
  });
}

export const canGoBack    = derived(history, h => h.pos > 0);
export const canGoForward = derived(history, h => h.pos < h.stack.length - 1);

// ── Convenience nav helpers ───────────────────────────────────

export function openFolder(id: string | null): void {
  navigateTo({ mode: "folder", folderId: id });
}

// ── Selection ─────────────────────────────────────────────────
export const selectedIds = writable<Set<string>>(new Set());

// ── Search ────────────────────────────────────────────────────
export const searchQuery = writable("");

// ── View / Sort ───────────────────────────────────────────────
export const viewMode   = writable<ViewMode>("icons");
export const sortState  = writable<SortState>({ field: "name", dir: "asc" });
export const showHidden = writable(false);
export const showPreview = writable(true);

// ── Current item list ─────────────────────────────────────────
//  This is the one store every grid component reads.
//  It re-derives whenever FS, nav, sort, search, or showHidden changes.
export const currentItems = derived(
  [fsTick, nav, sortState, searchQuery, showHidden],
  ([$tick, $nav, $sort, $query, $hidden]) => {
    let items: FSNode[] = [];

    if ($query.trim()) {
      items = fs.search($query.trim());
    } else {
      switch ($nav.mode) {
        case "folder":  items = fs.getChildren($nav.folderId, $sort); break;
        case "recents": items = fs.getRecents(30); break;
        case "starred": items = fs.getStarred(); break;
        case "trash":   items = trash.getItems(); break;
        case "tag":     items = $nav.tagId ? fs.getByTag($nav.tagId) : []; break;
        default:        items = [];
      }
    }

    if (!$hidden) items = items.filter(n => !n.hidden);
    return items;
  }
);

// ── Breadcrumb ────────────────────────────────────────────────
export const breadcrumb = derived(
  [fsTick, nav],
  ([$tick, $nav]) =>
    $nav.mode === "folder" ? fs.getPath($nav.folderId) : []
);

// ── Trash ─────────────────────────────────────────────────────
export const trashItems = derived(trashTick, () => trash.getItems());
export const trashCount = derived(trashTick, () => trash.getCount());

// ── Tag list ──────────────────────────────────────────────────
export const tagList = derived(fsTick, () => fs.getTags());

// ── Sort helpers ──────────────────────────────────────────────

export function setSort(field: SortField): void {
  sortState.update(s =>
    s.field === field
      ? { field, dir: s.dir === "asc" ? "desc" : "asc" }
      : { field, dir: "asc" }
  );
}

// ── File operations ───────────────────────────────────────────

export function deleteNodes(ids: string[]): void {
  ids.forEach(id => fs.delete(id, node => trash.add(node)));
}

export function restoreFromTrash(id: string): void {
  const entry = trash.restore(id);
  if (!entry) return;
  const { deletedAt, originalParentId, ...node } = entry;
  (fs.nodes as Map<string, FSNode>).set(node.id, { ...node, parentId: originalParentId });
  fs.save();
}

export function pasteToCurrentFolder(): FSNode[] {
  const $nav = get(nav);
  const target = $nav.mode === "folder" ? $nav.folderId : null;
  return fs.paste(target);
}

// ── Status bar text ───────────────────────────────────────────
export const statusText = derived(
  [currentItems, selectedIds, fsTick],
  ([$items, $sel]) => {
    if ($sel.size > 0) {
      const total = fs.formatSize(fs.totalSize([...$sel]));
      return `${$sel.size} item${$sel.size !== 1 ? "s" : ""} selected — ${total}`;
    }
    return `${$items.length} item${$items.length !== 1 ? "s" : ""}`;
  }
);
