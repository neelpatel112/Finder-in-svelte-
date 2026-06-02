<!-- ─────────────────────────────────────────────────────────────
     components/Toolbar.svelte  (v3)
     Back/fwd · breadcrumb · view modes · sort · search
     New folder · paste · preview toggle
───────────────────────────────────────────────────────────── -->

<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import {
    canGoBack, canGoForward, goBack, goForward,
    breadcrumb, nav, searchQuery, viewMode, sortState,
    showPreview, openFolder, setSort, pasteToCurrentFolder, fs,
  } from "../stores";
  import type { ViewMode, SortField } from "../types/fs";

  const dispatch = createEventDispatcher<{
    newFolder: void;
    newFile:   void;
    newTextFile: void;
  }>();

  let searchOpen = false;
  let searchEl: HTMLInputElement;

  $: title = (() => {
    if ($searchQuery) return `Searching: "${$searchQuery}"`;
    switch ($nav.mode) {
      case "recents": return "Recents";
      case "starred": return "Starred";
      case "trash":   return "Trash";
      case "tag": {
        const tag = fs.getTag($nav.tagId ?? "");
        return tag ? tag.label : "Tagged";
      }
      default: return $breadcrumb.at(-1)?.name ?? "iCloud Drive";
    }
  })();

  function toggleSearch() {
    searchOpen = !searchOpen;
    if (!searchOpen) searchQuery.set("");
    else setTimeout(() => searchEl?.focus(), 50);
  }

  const VIEW_BUTTONS: Array<{ mode: ViewMode; label: string; svg: string }> = [
    { mode:"icons",   label:"Icons",
      svg:`<svg viewBox="0 0 24 24" fill="currentColor" width="15" height="15"><path d="M3 3h8v8H3zm0 10h8v8H3zm10-10h8v8h-8zm0 10h8v8h-8z"/></svg>` },
    { mode:"list",    label:"List",
      svg:`<svg viewBox="0 0 24 24" fill="currentColor" width="15" height="15"><path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/></svg>` },
    { mode:"columns", label:"Columns",
      svg:`<svg viewBox="0 0 24 24" fill="currentColor" width="15" height="15"><path d="M3 5h6V3H3zm0 8h6v-2H3zm0 8h6v-2H3zm8-16v2h10V5zm0 10h10v-2H11zm0 8h10v-2H11z"/></svg>` },
    { mode:"gallery", label:"Gallery",
      svg:`<svg viewBox="0 0 24 24" fill="currentColor" width="15" height="15"><path d="M22 16V4c0-1.1-.9-2-2-2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2zm-11-4 2.03 2.71L16 11l4 5H8l3-4zM2 6v14c0 1.1.9 2 2 2h14v-2H4V6H2z"/></svg>` },
  ];

  const SORT_OPTIONS: Array<{ field: SortField; label: string }> = [
    { field:"name",     label:"Name"     },
    { field:"size",     label:"Size"     },
    { field:"modified", label:"Modified" },
    { field:"created",  label:"Created"  },
    { field:"kind",     label:"Kind"     },
  ];

  let sortMenuOpen = false;

  function toggleSortMenu() { sortMenuOpen = !sortMenuOpen; }
  function pickSort(f: SortField) { setSort(f); sortMenuOpen = false; }

  $: sortLabel = SORT_OPTIONS.find(o => o.field === $sortState.field)?.label ?? "Name";
  $: sortArrow = $sortState.dir === "asc" ? "↑" : "↓";

  function handlePaste() { pasteToCurrentFolder(); }

  $: hasClipboard = !!fs.clipboard;
</script>

<header class="toolbar">
  <!-- Left: back/fwd + title -->
  <div class="left">
    <button class="btn" disabled={!$canGoBack}    on:click={goBack}    title="Back">
      <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>
    </button>
    <button class="btn" disabled={!$canGoForward} on:click={goForward} title="Forward">
      <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>
    </button>

    <div class="title-area">
      <span class="title">{title}</span>

      <!-- Breadcrumb — only in folder mode -->
      {#if $nav.mode === "folder" && $breadcrumb.length > 0}
        <div class="crumb">
          <button class="crumb-seg" on:click={() => openFolder(null)}>iCloud</button>
          {#each $breadcrumb as node, i}
            <span class="crumb-arr">›</span>
            <button class="crumb-seg"
              class:crumb-cur={i === $breadcrumb.length - 1}
              on:click={() => openFolder(node.id)}
            >{node.name}</button>
          {/each}
        </div>
      {/if}
    </div>
  </div>

  <!-- Center: view toggle -->
  <div class="center">
    <div class="view-group">
      {#each VIEW_BUTTONS as vb}
        <button class="view-btn"
          class:active={$viewMode === vb.mode}
          title={vb.label}
          on:click={() => viewMode.set(vb.mode)}>
          {@html vb.svg}
        </button>
      {/each}
    </div>

    <div class="divider"></div>

    <!-- Sort picker -->
    <div class="sort-wrap">
      <button class="sort-btn" on:click={toggleSortMenu}>
        {sortLabel} {sortArrow}
        <svg viewBox="0 0 24 24" fill="currentColor" width="10" height="10"><path d="M7 10l5 5 5-5z"/></svg>
      </button>
      {#if sortMenuOpen}
        <div class="sort-menu">
          {#each SORT_OPTIONS as opt}
            <button class="sort-opt"
              class:active={$sortState.field === opt.field}
              on:click={() => pickSort(opt.field)}>
              {opt.label}
              {#if $sortState.field === opt.field}
                <span class="sort-arrow">{sortArrow}</span>
              {/if}
            </button>
          {/each}
        </div>
        <div class="sort-backdrop" on:click={() => (sortMenuOpen = false)}></div>
      {/if}
    </div>
  </div>

  <!-- Right: actions + search + preview -->
  <div class="right">
    <!-- New folder -->
    <button class="btn" title="New Folder" on:click={() => dispatch("newFolder")}>
      <svg viewBox="0 0 24 24" fill="currentColor" width="15" height="15"><path d="M20 6h-8l-2-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-1 8h-3v3h-2v-3h-3v-2h3V9h2v3h3v2z"/></svg>
    </button>

    <!-- New text file -->
    <button class="btn" title="New Text File" on:click={() => dispatch("newTextFile")}>
      <svg viewBox="0 0 24 24" fill="currentColor" width="15" height="15"><path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>
    </button>

    <!-- Paste (only shown when clipboard has content) -->
    {#if hasClipboard}
      <button class="btn btn-paste" title="Paste" on:click={handlePaste}>
        <svg viewBox="0 0 24 24" fill="currentColor" width="15" height="15"><path d="M19 2h-4.18C14.4.84 13.3 0 12 0c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm7 18H5V4h2v3h10V4h2v16z"/></svg>
      </button>
    {/if}

    <div class="divider"></div>

    <!-- Search -->
    <button class="btn" class:active={searchOpen} title="Search" on:click={toggleSearch}>
      <svg viewBox="0 0 24 24" fill="currentColor" width="15" height="15"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
    </button>

    {#if searchOpen}
      <input bind:this={searchEl} type="text" class="search-input"
        placeholder="Search" value={$searchQuery}
        on:input={e => searchQuery.set((e.target as HTMLInputElement).value)}
      />
    {/if}

    <!-- Preview toggle -->
    <button class="btn" class:active={$showPreview} title="Toggle Preview" on:click={() => showPreview.update(v => !v)}>
      <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>
    </button>
  </div>
</header>

<style>
  .toolbar {
    height: 52px; min-height: 52px;
    background: rgba(232,230,226,0.97);
    border-bottom: 0.5px solid rgba(0,0,0,0.1);
    display: flex; align-items: center;
    padding: 0 10px 0 78px; gap: 6px;
    flex-shrink: 0; backdrop-filter: blur(10px);
  }

  .left   { display:flex; align-items:center; gap:4px; flex-shrink:0; min-width:0; }
  .center { display:flex; align-items:center; gap:4px; flex:1; justify-content:center; }
  .right  { display:flex; align-items:center; gap:2px; flex-shrink:0; margin-left:auto; }

  .btn {
    width:28px; height:28px; border-radius:6px;
    background:none; border:none; cursor:pointer;
    display:flex; align-items:center; justify-content:center;
    color:rgba(0,0,0,0.5); transition:background 80ms, color 80ms;
  }
  .btn:hover    { background:rgba(0,0,0,0.08); color:#000; }
  .btn:disabled { opacity:.3; pointer-events:none; }
  .btn.active   { background:rgba(0,0,0,0.1); color:#000; }
  .btn-paste    { color:#007AFF; }

  .divider { width:0.5px; height:18px; background:rgba(0,0,0,0.14); margin:0 2px; }

  .title-area { display:flex; flex-direction:column; gap:1px; padding:0 6px; min-width:0; }
  .title      { font-size:13px; font-weight:700; color:#1c1c1e; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }

  .crumb {
    display:flex; align-items:center; gap:2px;
    font-size:10.5px; color:rgba(0,0,0,0.38);
  }
  .crumb-seg  { background:none; border:none; cursor:pointer; color:inherit; font:inherit; padding:0; }
  .crumb-seg:hover { color:#0a84ff; }
  .crumb-cur  { pointer-events:none; color:rgba(0,0,0,0.55); }
  .crumb-arr  { font-size:10px; color:rgba(0,0,0,0.22); }

  .view-group {
    display:flex; align-items:center;
    background:rgba(0,0,0,0.06);
    border-radius:7px; padding:2px; gap:1px;
  }
  .view-btn {
    width:26px; height:24px; border-radius:5px;
    background:none; border:none; cursor:pointer;
    display:flex; align-items:center; justify-content:center;
    color:rgba(0,0,0,0.4); transition:background 80ms;
  }
  .view-btn:hover  { color:rgba(0,0,0,0.7); }
  .view-btn.active { background:#fff; color:#000; box-shadow:0 1px 3px rgba(0,0,0,0.14); }

  /* Sort */
  .sort-wrap { position:relative; }
  .sort-btn {
    display:flex; align-items:center; gap:3px;
    background:rgba(0,0,0,0.06); border:none; border-radius:7px;
    padding:4px 9px; font-size:11.5px; cursor:pointer;
    color:rgba(0,0,0,0.6); font-family:-apple-system,sans-serif;
    white-space:nowrap;
  }
  .sort-btn:hover { background:rgba(0,0,0,0.1); }

  .sort-menu {
    position:absolute; top:calc(100% + 4px); left:0;
    background:rgba(248,248,248,0.97);
    border:0.5px solid rgba(0,0,0,0.14);
    border-radius:10px; padding:4px;
    box-shadow:0 8px 24px rgba(0,0,0,0.16);
    backdrop-filter:blur(20px);
    z-index:9999; min-width:120px;
  }
  .sort-backdrop {
    position:fixed; inset:0; z-index:9998;
  }
  .sort-opt {
    display:flex; align-items:center; justify-content:space-between;
    width:100%; padding:5px 10px;
    background:none; border:none; border-radius:7px;
    font-size:12.5px; cursor:pointer;
    color:#1c1c1e; font-family:-apple-system,sans-serif;
  }
  .sort-opt:hover  { background:rgba(0,122,255,0.1); color:#0a84ff; }
  .sort-opt.active { font-weight:600; }
  .sort-arrow      { color:#0a84ff; font-size:11px; }

  .search-input {
    width:130px; height:26px;
    background:rgba(0,0,0,0.07); border:none;
    border-radius:7px; outline:none;
    padding:0 10px; font-size:12px; color:#1c1c1e;
    font-family:-apple-system,sans-serif;
  }
  .search-input::placeholder { color:rgba(0,0,0,0.3); }

  /* Dark mode */
  :global(#desktop.dark-mode) .toolbar { background:rgba(28,28,30,0.97); border-bottom-color:rgba(255,255,255,0.08); }
  :global(#desktop.dark-mode) .title   { color:#f5f5f7; }
  :global(#desktop.dark-mode) .btn     { color:rgba(255,255,255,0.5); }
  :global(#desktop.dark-mode) .btn:hover { background:rgba(255,255,255,0.08); color:#fff; }
  :global(#desktop.dark-mode) .view-btn.active { background:rgba(255,255,255,0.14); color:#fff; }
  :global(#desktop.dark-mode) .search-input { background:rgba(255,255,255,0.08); color:#f5f5f7; }
  :global(#desktop.dark-mode) .sort-btn { background:rgba(255,255,255,0.08); color:rgba(255,255,255,0.6); }
</style>
