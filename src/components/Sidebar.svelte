<!-- ─────────────────────────────────────────────────────────────
     components/Sidebar.svelte  (v3)
     Left nav: Favourites, iCloud, Locations, Tags, Trash.
     Tags section is dynamic — driven by fs.getTags().
───────────────────────────────────────────────────────────── -->

<script lang="ts">
  import { navigateTo, openFolder, trashCount, tagList, nav } from "../stores";
  import { tagColor } from "../lib/fs";

  $: activeMode   = $nav.mode;
  $: activeFolderId = $nav.folderId;
  $: activeTagId  = $nav.tagId;

  function isActive(mode: string, id?: string | null): boolean {
    if (mode !== activeMode) return false;
    if (id !== undefined) return activeFolderId === id || activeTagId === id;
    return true;
  }
</script>

<aside class="sidebar">

  <!-- ── iCloud section ──────────────────────────────────────── -->
  <section>
    <button class="item" class:active={isActive("folder", null)}
      on:click={() => openFolder(null)}>
      <span class="icon icloud">☁️</span>
      <span>iCloud Drive</span>
    </button>
    <button class="item" class:active={isActive("recents")}
      on:click={() => navigateTo({ mode:"recents", folderId:null })}>
      <span class="icon">🕐</span>
      <span>Recents</span>
    </button>
    <button class="item" class:active={isActive("starred")}
      on:click={() => navigateTo({ mode:"starred", folderId:null })}>
      <span class="icon">⭐</span>
      <span>Starred</span>
    </button>
  </section>

  <div class="sep"></div>

  <!-- ── Favourites ──────────────────────────────────────────── -->
  <p class="label">Favourites</p>
  <section>
    {#each [
      { id:"apps_folder", label:"Applications", icon:"📦" },
      { id:"downloads",   label:"Downloads",    icon:"⬇️" },
      { id:"desktop",     label:"Desktop",      icon:"🖥" },
      { id:"documents",   label:"Documents",    icon:"📄" },
      { id:"pictures",    label:"Pictures",     icon:"🖼️" },
      { id:"music_folder",label:"Music",        icon:"🎵" },
      { id:"movies",      label:"Movies",       icon:"🎬" },
      { id:"dev_folder",  label:"Developer",    icon:"💻" },
    ] as fav}
      <button class="item"
        class:active={isActive("folder", fav.id)}
        on:click={() => openFolder(fav.id)}>
        <span class="icon">{fav.icon}</span>
        <span>{fav.label}</span>
      </button>
    {/each}
  </section>

  <div class="sep"></div>

  <!-- ── Tags ────────────────────────────────────────────────── -->
  <p class="label">Tags</p>
  <section>
    {#each $tagList as tag (tag.id)}
      <button class="item tag-item"
        class:active={isActive("tag", tag.id)}
        on:click={() => navigateTo({ mode:"tag", folderId:null, tagId:tag.id })}>
        <span class="tag-dot" style="background:{tagColor(tag.color)}"></span>
        <span>{tag.label}</span>
      </button>
    {/each}
  </section>

  <div class="sep"></div>

  <!-- ── Locations ───────────────────────────────────────────── -->
  <p class="label">Locations</p>
  <section>
    <button class="item" class:active={isActive("folder", null)}
      on:click={() => openFolder(null)}>
      <span class="icon">💾</span>
      <span>Macintosh HD</span>
    </button>
    <button class="item trash-btn"
      class:active={isActive("trash")}
      on:click={() => navigateTo({ mode:"trash", folderId:null })}>
      <span class="icon">{$trashCount > 0 ? "🗑" : "🗑"}</span>
      <span>Trash</span>
      {#if $trashCount > 0}
        <span class="badge">{$trashCount}</span>
      {/if}
    </button>
  </section>

</aside>

<style>
  .sidebar {
    width: 196px;
    min-width: 196px;
    background: rgba(236, 234, 229, 0.98);
    border-right: 0.5px solid rgba(0,0,0,0.1);
    overflow-y: auto;
    overflow-x: hidden;
    padding: 8px 0 16px;
    flex-shrink: 0;
    user-select: none;
  }

  section { padding: 0; }

  .label {
    font-size: 10.5px;
    font-weight: 700;
    color: rgba(0,0,0,0.38);
    letter-spacing: 0.6px;
    text-transform: uppercase;
    padding: 8px 14px 3px;
    margin: 0;
  }

  .item {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 5px 10px;
    width: calc(100% - 8px);
    margin: 1px 4px;
    background: none;
    border: none;
    border-radius: 7px;
    cursor: pointer;
    font-size: 12.5px;
    color: #1c1c1e;
    font-family: -apple-system,"SF Pro Text",sans-serif;
    text-align: left;
    transition: background 80ms;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .item:hover  { background: rgba(0,0,0,0.06); }
  .item.active { background: rgba(0,0,0,0.1); font-weight: 500; }

  .icon { font-size: 13px; flex-shrink: 0; width: 16px; text-align: center; }

  .tag-dot {
    width: 10px; height: 10px;
    border-radius: 50%;
    flex-shrink: 0;
    margin-left: 3px;
  }

  .badge {
    margin-left: auto;
    background: rgba(0,0,0,0.15);
    color: rgba(0,0,0,0.5);
    font-size: 10px;
    font-weight: 600;
    padding: 1px 6px;
    border-radius: 20px;
    min-width: 18px;
    text-align: center;
    flex-shrink: 0;
  }

  .sep {
    height: 0.5px;
    background: rgba(0,0,0,0.09);
    margin: 6px 10px;
  }

  /* Dark mode */
  :global(#desktop.dark-mode) .sidebar   { background: rgba(36,36,38,0.98); border-right-color: rgba(255,255,255,0.08); }
  :global(#desktop.dark-mode) .label     { color: rgba(255,255,255,0.3); }
  :global(#desktop.dark-mode) .item      { color: #f5f5f7; }
  :global(#desktop.dark-mode) .item:hover{ background: rgba(255,255,255,0.07); }
  :global(#desktop.dark-mode) .item.active{ background: rgba(255,255,255,0.1); }
  :global(#desktop.dark-mode) .sep       { background: rgba(255,255,255,0.07); }
</style>
