<!-- ─────────────────────────────────────────────────────────────
     components/FileGrid.svelte  (v3)
     All 4 view modes + drag-to-import + inline rename
     + context menu with full tag/star/lock/copy/paste/duplicate
───────────────────────────────────────────────────────────── -->

<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import {
    currentItems, selectedIds, viewMode, nav, fs,
    deleteNodes, setSort, sortState, tagList,
    pasteToCurrentFolder,
  } from "../stores";
  import { TYPE_EMOJI, TYPE_COLOR, KIND_LABEL, tagColor } from "../lib/fs";
  import type { FSNode } from "../types/fs";
  import FileIcon    from "./FileIcon.svelte";
  import ContextMenu from "./ContextMenu.svelte";
  import type { CtxItem } from "./ContextMenu.svelte";

  const dispatch = createEventDispatcher<{
    open:        FSNode;
    quicklook:   FSNode;
    getInfo:     FSNode;
    editText:    FSNode;
  }>();

  // ── Context menu ────────────────────────────────────────────
  let ctxMenu: { items: CtxItem[]; x: number; y: number } | null = null;

  // ── Inline rename ────────────────────────────────────────────
  let renamingId    = "";
  let renameValue   = "";

  // ── Drag-over highlight ───────────────────────────────────────
  let dragOver = false;

  // ── Double-click timer ────────────────────────────────────────
  let dblTimer: ReturnType<typeof setTimeout> | null = null;

  // ── Selection ─────────────────────────────────────────────────
  function handleItemClick(e: MouseEvent, node: FSNode) {
    e.stopPropagation();

    if (e.shiftKey || e.metaKey || e.ctrlKey) {
      selectedIds.update(s => {
        const ns = new Set(s);
        ns.has(node.id) ? ns.delete(node.id) : ns.add(node.id);
        return ns;
      });
    } else {
      selectedIds.set(new Set([node.id]));
    }

    // Double-click
    if (dblTimer) {
      clearTimeout(dblTimer);
      dblTimer = null;
      dispatch("open", node);
    } else {
      dblTimer = setTimeout(() => { dblTimer = null; }, 280);
    }
  }

  function clearSelection() {
    selectedIds.set(new Set());
    ctxMenu = null;
  }

  // ── Context menu ─────────────────────────────────────────────
  function handleContextMenu(e: MouseEvent, node: FSNode) {
    e.preventDefault();
    e.stopPropagation();

    if (!$selectedIds.has(node.id)) {
      selectedIds.set(new Set([node.id]));
    }

    const sel   = [...$selectedIds];
    const multi = sel.length > 1;
    const locked = node.locked;
    const canEdit = fs.canEdit(node);
    const isTrash = $nav.mode === "trash";

    const tagItems: CtxItem[] = $tagList.map(tag => ({
      label: tag.label,
      icon:  `<span style="width:10px;height:10px;border-radius:50%;background:${tagColor(tag.color)};display:inline-block"></span>`,
      action: () => { sel.forEach(id => fs.toggleTag(id, tag.id)); },
    }));

    const items: CtxItem[] = isTrash ? [
      { label:"Put Back", icon:"↩", action:() => { /* handled by parent */ } },
      { sep:true },
      { label:"Delete Immediately", icon:"⛔", danger:true, action:() => { sel.forEach(id => { import("../stores").then(m => m.trash.remove(id)); }); } },
    ] : [
      { label:"Open",               icon:"▶",  action:() => dispatch("open", node) },
      { label:"Quick Look",         icon:"👁",  action:() => dispatch("quicklook", node) },
      ...(canEdit ? [{ label:"Edit",icon:"✏️", action:() => dispatch("editText", node) }] : []),
      { sep:true },
      { label:"Get Info",           icon:"ℹ️", action:() => dispatch("getInfo", node) },
      { label: node.starred ? "Remove Star":"Add Star", icon:"⭐", action:() => { sel.forEach(id => fs.setStarred(id, !node.starred)); } },
      { label: locked ? "Unlock":"Lock",                icon:"🔒", action:() => { sel.forEach(id => fs.setLocked(id, !locked)); } },
      { sep:true },
      { label:"Rename",    icon:"✏️",  action:() => startRename(node) },
      { label:"Duplicate", icon:"⧉",  action:() => { sel.forEach(id => fs.duplicate(id)); } },
      { sep:true },
      { label:"Copy",      icon:"📋", action:() => { fs.copy(sel); } },
      { label:"Cut",       icon:"✂️", action:() => { fs.cut(sel); } },
      ...(fs.clipboard ? [{ label:"Paste", icon:"📌", action:() => pasteToCurrentFolder() }] : []),
      { sep:true },
      { label:"Tags", icon:"🏷", subItems: tagItems } as any,
      { sep:true },
      { label: multi ? `Move ${sel.length} to Trash` : "Move to Trash",
        icon:"🗑️", danger:true, action:() => deleteNodes(sel) },
    ];

    ctxMenu = { items, x: e.clientX, y: e.clientY };
  }

  function handleGridRightClick(e: MouseEvent) {
    e.preventDefault();
    // Right-click on empty space — paste option
    const items: CtxItem[] = [
      { label:"New Folder",    icon:"📁", action:() => fs.createFolder($nav.folderId ?? null, "Untitled Folder") },
      { label:"New Text File", icon:"📝", action:() => fs.createFile($nav.folderId ?? null, "Untitled.txt", { content:"" }) },
      { sep:true },
      ...(fs.clipboard ? [{ label:"Paste", icon:"📌", action:() => pasteToCurrentFolder() }] : []),
      { label:"Sort By Name",     icon:"⬆", action:() => setSort("name")     },
      { label:"Sort By Date",     icon:"📅", action:() => setSort("modified") },
      { label:"Sort By Size",     icon:"📏", action:() => setSort("size")     },
    ];
    ctxMenu = { items, x: e.clientX, y: e.clientY };
  }

  // ── Inline rename ─────────────────────────────────────────────
  function startRename(node: FSNode) {
    renamingId  = node.id;
    renameValue = node.name;
    ctxMenu     = null;
  }

  function commitRename(node: FSNode) {
    const n = renameValue.trim() || node.name;
    if (n !== node.name) fs.rename(node.id, n);
    renamingId = "";
  }

  function handleRenameKey(e: KeyboardEvent, node: FSNode) {
    if (e.key === "Enter")  { e.preventDefault(); commitRename(node); }
    if (e.key === "Escape") { renamingId = ""; }
  }

  // ── Drag-drop OS→VFS import ───────────────────────────────────
  function onDragOver(e: DragEvent) { e.preventDefault(); dragOver = true; }
  function onDragLeave() { dragOver = false; }
  async function onDrop(e: DragEvent) {
    e.preventDefault(); dragOver = false;
    const parentId = $nav.mode === "folder" ? $nav.folderId : null;
    for (const file of [...(e.dataTransfer?.files ?? [])]) {
      await importFile(file, parentId);
    }
  }

  async function importFile(file: File, parentId: string | null) {
    if (file.type.startsWith("image/")) {
      const url = await readURL(file);
      fs.createFile(parentId, file.name, { type:"image" as any, dataUrl:url, size:file.size });
    } else if (file.type.startsWith("audio/")) {
      const url = await readURL(file);
      fs.createFile(parentId, file.name, { type:"music" as any, audioUrl:url, size:file.size });
    } else if (file.type.startsWith("video/")) {
      const url = await readURL(file);
      fs.createFile(parentId, file.name, { type:"video" as any, videoUrl:url, size:file.size });
    } else {
      const text = await readText(file).catch(() => "");
      fs.createFile(parentId, file.name, { content: text || undefined, size:file.size } as any);
    }
  }

  const readURL  = (f: File): Promise<string> => new Promise((res,rej) => { const r=new FileReader(); r.onload=()=>res(r.result as string); r.onerror=rej; r.readAsDataURL(f); });
  const readText = (f: File): Promise<string> => new Promise((res,rej) => { const r=new FileReader(); r.onload=()=>res(r.result as string); r.onerror=rej; r.readAsText(f); });

  // ── Helpers ───────────────────────────────────────────────────
  function formatDate(ms: number): string {
    return new Date(ms).toLocaleDateString("en-US",{ month:"short", day:"numeric", year:"numeric" });
  }

  function focusInput(el: HTMLInputElement) { el.focus(); el.select(); }
</script>

<!-- ── Drop zone ──────────────────────────────────────────────── -->
<div class="grid-wrap"
  class:drag-active={dragOver}
  on:click={clearSelection}
  on:contextmenu={handleGridRightClick}
  on:dragover={onDragOver}
  on:dragleave={onDragLeave}
  on:drop={onDrop}
>

  {#if $currentItems.length === 0}
    <div class="empty">
      <div class="empty-icon">📂</div>
      <p>This folder is empty</p>
      <p class="empty-hint">Drop files here to import them</p>
    </div>

  {:else if $viewMode === "icons" || $viewMode === "gallery"}
    <!-- ── Icon / Gallery grid ───────────────────────────────── -->
    {@const iconSize = $viewMode === "gallery" ? 88 : 56}
    <div class="icon-grid" class:gallery={$viewMode === "gallery"}>
      {#each $currentItems as node (node.id)}
        <div class="icon-item"
          class:selected={$selectedIds.has(node.id)}
          class:locked={node.locked}
          on:click={(e) => handleItemClick(e, node)}
          on:contextmenu={(e) => handleContextMenu(e, node)}
        >
          <!-- Star badge -->
          {#if node.starred}<span class="star-badge">⭐</span>{/if}

          <FileIcon {node} size={iconSize} />

          <!-- Tag dots -->
          {#if node.tagIds?.length}
            <div class="tag-dots">
              {#each (node.tagIds ?? []).slice(0,3) as tid}
                {@const tag = $tagList.find(t => t.id === tid)}
                {#if tag}
                  <span class="tag-dot" style="background:{tagColor(tag.color)}"></span>
                {/if}
              {/each}
            </div>
          {/if}

          {#if renamingId === node.id}
            <input class="rename-input" bind:value={renameValue}
              on:blur={() => commitRename(node)}
              on:keydown={(e) => handleRenameKey(e, node)}
              use:focusInput />
          {:else}
            <span class="file-name">{node.name}</span>
          {/if}
        </div>
      {/each}
    </div>

  {:else if $viewMode === "list"}
    <!-- ── List view ──────────────────────────────────────────── -->
    <table class="list-table">
      <thead>
        <tr>
          <th class="th-name"   on:click={() => setSort("name")}>
            Name {$sortState.field==="name" ? ($sortState.dir==="asc"?"↑":"↓") : ""}
          </th>
          <th class="th-meta"   on:click={() => setSort("modified")}>
            Modified {$sortState.field==="modified" ? ($sortState.dir==="asc"?"↑":"↓") : ""}
          </th>
          <th class="th-meta"   on:click={() => setSort("size")}>
            Size {$sortState.field==="size" ? ($sortState.dir==="asc"?"↑":"↓") : ""}
          </th>
          <th class="th-meta"   on:click={() => setSort("kind")}>
            Kind
          </th>
        </tr>
      </thead>
      <tbody>
        {#each $currentItems as node (node.id)}
          <tr class="list-row"
            class:selected={$selectedIds.has(node.id)}
            on:click={(e) => handleItemClick(e, node)}
            on:contextmenu={(e) => handleContextMenu(e, node)}
          >
            <td class="td-name">
              <FileIcon {node} size={16} />
              {#if renamingId === node.id}
                <input class="rename-input rename-inline" bind:value={renameValue}
                  on:blur={() => commitRename(node)}
                  on:keydown={(e) => handleRenameKey(e, node)}
                  use:focusInput />
              {:else}
                <span class="td-label">
                  {node.name}
                  {#if node.starred} ⭐{/if}
                  {#if node.locked} 🔒{/if}
                </span>
              {/if}
              <!-- Inline tag dots -->
              {#if node.tagIds?.length}
                <div class="tag-dots-inline">
                  {#each (node.tagIds ?? []).slice(0,3) as tid}
                    {@const tag = $tagList.find(t => t.id === tid)}
                    {#if tag}<span class="tag-dot-sm" style="background:{tagColor(tag.color)}"></span>{/if}
                  {/each}
                </div>
              {/if}
            </td>
            <td class="td-meta">{formatDate(node.modifiedAt)}</td>
            <td class="td-meta">{node.type === "folder" ? "--" : fs.formatSize(node.size)}</td>
            <td class="td-meta">{KIND_LABEL[node.type]}</td>
          </tr>
        {/each}
      </tbody>
    </table>

  {:else if $viewMode === "columns"}
    <!-- ── Column view ───────────────────────────────────────── -->
    <div class="columns">
      <div class="column">
        {#each $currentItems as node (node.id)}
          <div class="col-row"
            class:selected={$selectedIds.has(node.id)}
            on:click={(e) => handleItemClick(e, node)}
            on:contextmenu={(e) => handleContextMenu(e, node)}
          >
            <FileIcon {node} size={16} />
            <span class="col-name">{node.name}</span>
            {#if node.type === "folder"}
              <svg class="col-arr" viewBox="0 0 24 24" fill="currentColor" width="10" height="10">
                <path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/>
              </svg>
            {/if}
          </div>
        {/each}
      </div>
    </div>
  {/if}

</div>

{#if ctxMenu}
  <ContextMenu items={ctxMenu.items} x={ctxMenu.x} y={ctxMenu.y}
    on:close={() => (ctxMenu = null)} />
{/if}

<style>
  .grid-wrap {
    flex:1; overflow-y:auto; overflow-x:hidden;
    padding:12px; position:relative;
    min-height: 0;
  }
  .grid-wrap.drag-active {
    background:rgba(0,122,255,0.04);
    outline:2px dashed rgba(0,122,255,0.4);
    outline-offset:-2px;
  }

  /* Empty */
  .empty { display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; gap:6px; }
  .empty-icon { font-size:44px; opacity:.35; }
  .empty p    { font-size:13px; color:rgba(0,0,0,0.3); margin:0; }
  .empty-hint { font-size:11px !important; color:rgba(0,0,0,0.2) !important; }

  /* Icon grid */
  .icon-grid {
    display:grid;
    grid-template-columns:repeat(auto-fill,minmax(90px,1fr));
    gap:8px; align-content:start;
  }
  .icon-grid.gallery {
    grid-template-columns:repeat(auto-fill,minmax(130px,1fr));
    gap:14px;
  }

  .icon-item {
    display:flex; flex-direction:column; align-items:center;
    gap:5px; padding:8px 6px 6px; border-radius:9px;
    cursor:pointer; position:relative;
    transition:background 80ms;
  }
  .icon-item:hover    { background:rgba(0,0,0,0.05); }
  .icon-item.selected { background:rgba(0,122,255,0.14); }
  .icon-item.locked   { opacity:.65; }

  .star-badge {
    position:absolute; top:4px; right:6px; font-size:9px;
  }

  .tag-dots {
    display:flex; gap:3px; align-items:center;
    margin-top:-2px;
  }
  .tag-dot {
    width:7px; height:7px; border-radius:50%; flex-shrink:0;
  }

  .file-name {
    font-size:11px; color:#1c1c1e;
    text-align:center; word-break:break-word;
    max-width:82px;
    display:-webkit-box; -webkit-line-clamp:2;
    -webkit-box-orient:vertical; overflow:hidden;
  }
  .icon-item.selected .file-name {
    background:#0a7aff; color:#fff;
    border-radius:4px; padding:1px 4px;
  }

  /* Rename input */
  .rename-input {
    font-size:11px; text-align:center;
    background:#fff; border:1.5px solid #0a7aff;
    border-radius:4px; padding:1px 4px; outline:none;
    width:80px; max-width:80px;
    font-family:-apple-system,sans-serif;
  }
  .rename-inline { text-align:left; width:140px; max-width:200px; }

  /* List table */
  .list-table {
    width:100%; border-collapse:collapse; font-size:12.5px;
  }
  thead { position:sticky; top:0; z-index:1; }
  .th-name,.th-meta {
    padding:5px 10px;
    background:rgba(238,237,232,0.97);
    border-bottom:0.5px solid rgba(0,0,0,0.1);
    font-size:11px; font-weight:600; color:rgba(0,0,0,0.42);
    cursor:pointer; text-align:left; user-select:none;
    white-space:nowrap;
  }
  .th-meta { width:110px; }
  .th-meta:last-child { width:90px; }

  .list-row {
    cursor:pointer; transition:background 60ms;
    border-radius:5px;
  }
  .list-row:hover td    { background:rgba(0,0,0,0.03); }
  .list-row.selected td { background:rgba(0,122,255,0.1); }

  .td-name {
    display:flex; align-items:center; gap:7px;
    padding:5px 10px; overflow:hidden;
  }
  .td-label {
    flex:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
    color:#1c1c1e;
  }
  .tag-dots-inline { display:flex; gap:2px; align-items:center; }
  .tag-dot-sm      { width:6px; height:6px; border-radius:50%; flex-shrink:0; }

  .td-meta {
    padding:5px 10px; white-space:nowrap;
    font-size:11px; color:rgba(0,0,0,0.4);
  }

  /* Columns */
  .columns { display:flex; height:100%; overflow-x:auto; }
  .column  { min-width:220px; max-width:220px; border-right:0.5px solid rgba(0,0,0,0.08); overflow-y:auto; }

  .col-row {
    display:flex; align-items:center; gap:7px;
    padding:5px 10px; cursor:pointer; border-radius:5px;
    margin:1px 4px; font-size:12.5px; color:#1c1c1e;
    transition:background 60ms;
  }
  .col-row:hover    { background:rgba(0,0,0,0.05); }
  .col-row.selected { background:rgba(0,122,255,0.1); }
  .col-name { flex:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .col-arr  { color:rgba(0,0,0,0.3); flex-shrink:0; }

  /* Dark mode */
  :global(#desktop.dark-mode) .icon-item:hover { background:rgba(255,255,255,0.07); }
  :global(#desktop.dark-mode) .file-name        { color:#f5f5f7; }
  :global(#desktop.dark-mode) .th-name,:global(#desktop.dark-mode) .th-meta { background:rgba(28,28,30,0.97); color:rgba(255,255,255,0.32); }
  :global(#desktop.dark-mode) .td-label         { color:#f5f5f7; }
  :global(#desktop.dark-mode) .td-meta          { color:rgba(255,255,255,0.36); }
  :global(#desktop.dark-mode) .col-name         { color:#f5f5f7; }
</style>
