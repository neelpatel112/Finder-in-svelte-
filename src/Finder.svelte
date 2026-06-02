<!-- ─────────────────────────────────────────────────────────────
     Finder.svelte  (v3 — root)
     Wires every sub-component, owns all modal state,
     and handles keyboard shortcuts.
───────────────────────────────────────────────────────────── -->

<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import Sidebar    from "./components/Sidebar.svelte";
  import Toolbar    from "./components/Toolbar.svelte";
  import FileGrid   from "./components/FileGrid.svelte";
  import Preview    from "./components/Preview.svelte";
  import StatusBar  from "./components/StatusBar.svelte";
  import TrashView  from "./components/TrashView.svelte";
  import QuickLook  from "./components/QuickLook.svelte";
  import InfoPanel  from "./components/InfoPanel.svelte";
  import TextEditor from "./components/TextEditor.svelte";

  import {
    nav, fs, deleteNodes, selectedIds,
    showPreview, currentItems, openFolder,
    pasteToCurrentFolder,
  } from "./stores";
  import type { FSNode } from "./types/fs";

  // ── Modal state ──────────────────────────────────────────────
  let quickLookNode: FSNode | null = null;
  let infoPanelNode: FSNode | null = null;
  let editorNode:    FSNode | null = null;

  // ── Preview: whichever single node is selected ───────────────
  $: previewNodeId = $selectedIds.size === 1 ? [...$selectedIds][0] : null;

  // ── Open handler ─────────────────────────────────────────────
  function handleOpen(e: CustomEvent<FSNode>) {
    const node = e.detail;

    if (node.type === "folder") {
      openFolder(node.id);
      return;
    }

    if (fs.canEdit(node)) {
      editorNode = node;
      return;
    }

    if (["image","heic","gif_anim","music","video"].includes(node.type)) {
      quickLookNode = node;
      return;
    }

    // Anything else — show info
    infoPanelNode = node;
  }

  function handleQuickLook(e: CustomEvent<FSNode>) { quickLookNode = e.detail; }
  function handleEditText(e: CustomEvent<FSNode>)   { editorNode    = e.detail; }
  function handleGetInfo(e: CustomEvent<FSNode>)    { infoPanelNode = e.detail; }

  // ── Toolbar: new folder + new text file ──────────────────────
  function handleNewFolder() {
    const id = $nav.mode === "folder" ? $nav.folderId : null;
    fs.createFolder(id, "Untitled Folder");
  }

  function handleNewTextFile() {
    const id = $nav.mode === "folder" ? $nav.folderId : null;
    const node = fs.createFile(id, "Untitled.txt", { content: "" } as any);
    editorNode = node;
  }

  // ── Global keyboard shortcuts ─────────────────────────────────
  function handleKeyDown(e: KeyboardEvent) {
    const meta = e.metaKey || e.ctrlKey;

    // Space → Quick Look selected
    if (e.key === " " && !e.target || (e.target as HTMLElement).tagName === "BODY") {
      e.preventDefault();
      if ($selectedIds.size === 1) {
        const node = fs.getNode([...$selectedIds][0]);
        if (node && !quickLookNode) quickLookNode = node;
        else quickLookNode = null;
      }
    }

    // ⌘I → Info
    if (meta && e.key === "i") {
      e.preventDefault();
      if ($selectedIds.size === 1) {
        const node = fs.getNode([...$selectedIds][0]);
        if (node) infoPanelNode = node;
      }
    }

    // ⌘C → copy
    if (meta && e.key === "c" && !editorNode) {
      fs.copy([...$selectedIds]);
    }

    // ⌘X → cut
    if (meta && e.key === "x" && !editorNode) {
      fs.cut([...$selectedIds]);
    }

    // ⌘V → paste
    if (meta && e.key === "v" && !editorNode) {
      pasteToCurrentFolder();
    }

    // Delete / Backspace → trash
    if ((e.key === "Delete" || e.key === "Backspace") && meta && !editorNode) {
      e.preventDefault();
      deleteNodes([...$selectedIds]);
    }

    // ⌘A → select all
    if (meta && e.key === "a" && !editorNode) {
      e.preventDefault();
      selectedIds.set(new Set($currentItems.map(n => n.id)));
    }

    // Escape → deselect
    if (e.key === "Escape" && !quickLookNode && !infoPanelNode && !editorNode) {
      selectedIds.set(new Set());
    }
  }

  onMount(()  => document.addEventListener("keydown", handleKeyDown));
  onDestroy(() => document.removeEventListener("keydown", handleKeyDown));
</script>

<div class="finder">
  <Toolbar
    on:newFolder={handleNewFolder}
    on:newTextFile={handleNewTextFile}
  />

  <div class="body">
    <Sidebar />

    <main class="main">
      <!-- Swap in TrashView when browsing trash -->
      {#if $nav.mode === "trash"}
        <TrashView />
      {:else if editorNode}
        <!-- Fullscreen editor inside the Finder window -->
        <TextEditor node={editorNode} on:close={() => (editorNode = null)} />
      {:else}
        <FileGrid
          on:open={handleOpen}
          on:quicklook={handleQuickLook}
          on:editText={handleEditText}
          on:getInfo={handleGetInfo}
        />
      {/if}

      <!-- Preview panel -->
      {#if $showPreview && !editorNode && $nav.mode !== "trash"}
        <Preview nodeId={previewNodeId} />
      {/if}
    </main>
  </div>

  <StatusBar />

  <!-- ── Overlays ──────────────────────────────────────────── -->
  {#if quickLookNode}
    <QuickLook node={quickLookNode} on:close={() => (quickLookNode = null)} />
  {/if}

  {#if infoPanelNode}
    <InfoPanel node={infoPanelNode} on:close={() => (infoPanelNode = null)} />
  {/if}
</div>

<style>
  .finder {
    width:100%; height:100%;
    display:flex; flex-direction:column;
    background:#f0efea; border-radius:0.75rem;
    overflow:hidden;
    font-family:-apple-system,"SF Pro Text",sans-serif;
    font-size:13px; color:#1c1c1e;
    user-select:none;
  }
  .body { flex:1; display:flex; overflow:hidden; }
  .main { flex:1; display:flex; overflow:hidden; }

  :global(#desktop.dark-mode) .finder { background:#1c1c1e; color:#f5f5f7; }
</style>
