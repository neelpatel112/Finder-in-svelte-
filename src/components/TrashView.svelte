<!-- ─────────────────────────────────────────────────────────────
     components/TrashView.svelte
     Renders the Trash bin contents with restore / empty controls.
     Used in place of FileGrid when nav.mode === "trash".
───────────────────────────────────────────────────────────── -->

<script lang="ts">
  import { trashItems, restoreFromTrash } from "../stores";
  import { trash } from "../stores";
  import { fs } from "../stores";
  import { TYPE_EMOJI } from "../lib/fs";

  let confirmEmpty = false;

  function doEmpty() {
    trash.empty();
    confirmEmpty = false;
  }
</script>

<div class="trash-view">
  <div class="trash-header">
    <div class="trash-title">
      <span>🗑</span>
      <span>{$trashItems.length} item{$trashItems.length !== 1 ? "s" : ""} in Trash</span>
    </div>
    {#if $trashItems.length > 0}
      {#if confirmEmpty}
        <div class="confirm-row">
          <span class="confirm-text">Permanently delete all?</span>
          <button class="btn-danger" on:click={doEmpty}>Delete All</button>
          <button class="btn-cancel" on:click={() => (confirmEmpty = false)}>Cancel</button>
        </div>
      {:else}
        <button class="btn-empty" on:click={() => (confirmEmpty = true)}>Empty Trash</button>
      {/if}
    {/if}
  </div>

  {#if $trashItems.length === 0}
    <div class="trash-empty">
      <div class="te-icon">🗑</div>
      <p>Trash is Empty</p>
    </div>
  {:else}
    <div class="trash-list">
      {#each $trashItems as item (item.id)}
        <div class="trash-row">
          <span class="ti-icon">{TYPE_EMOJI[item.type]}</span>
          <div class="ti-info">
            <span class="ti-name">{item.name}</span>
            <span class="ti-meta">Deleted {new Date(item.deletedAt).toLocaleDateString()} · {fs.formatSize(item.size)}</span>
          </div>
          <button class="btn-restore" on:click={() => restoreFromTrash(item.id)} title="Put Back">
            ↩ Put Back
          </button>
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .trash-view {
    flex: 1; display: flex; flex-direction: column; overflow: hidden;
  }

  .trash-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 16px;
    border-bottom: 0.5px solid rgba(0,0,0,0.1);
    flex-shrink: 0; gap: 10px;
  }
  .trash-title {
    display: flex; align-items: center; gap: 6px;
    font-size: 13px; font-weight: 600; color: #1c1c1e;
  }

  .btn-empty {
    padding: 5px 12px; border-radius: 7px;
    background: rgba(255,59,48,0.1); border: none;
    color: #ff3b30; font-size: 12px; cursor: pointer;
    font-family: -apple-system, sans-serif;
    transition: background 80ms;
  }
  .btn-empty:hover { background: rgba(255,59,48,0.18); }

  .confirm-row { display: flex; align-items: center; gap: 8px; }
  .confirm-text { font-size: 12px; color: rgba(0,0,0,0.5); }
  .btn-danger  {
    padding: 4px 10px; border-radius: 6px;
    background: #ff3b30; border: none;
    color: #fff; font-size: 11.5px; cursor: pointer;
    font-family: -apple-system, sans-serif;
  }
  .btn-cancel  {
    padding: 4px 10px; border-radius: 6px;
    background: rgba(0,0,0,0.07); border: none;
    color: #1c1c1e; font-size: 11.5px; cursor: pointer;
    font-family: -apple-system, sans-serif;
  }

  .trash-empty {
    flex: 1; display: flex; flex-direction: column;
    align-items: center; justify-content: center; gap: 8px;
    color: rgba(0,0,0,0.28);
  }
  .te-icon { font-size: 52px; opacity: 0.35; }
  .trash-empty p { font-size: 14px; font-weight: 500; margin: 0; }

  .trash-list { flex:1; overflow-y:auto; padding: 8px; }

  .trash-row {
    display: flex; align-items: center; gap: 10px;
    padding: 8px 10px; border-radius: 8px;
    transition: background 60ms;
  }
  .trash-row:hover { background: rgba(0,0,0,0.04); }

  .ti-icon { font-size: 20px; flex-shrink: 0; }
  .ti-info { flex: 1; min-width: 0; }
  .ti-name { font-size: 12.5px; color: #1c1c1e; display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .ti-meta { font-size: 10.5px; color: rgba(0,0,0,0.38); display:block; margin-top:1px; }

  .btn-restore {
    padding: 4px 10px; border-radius: 6px; flex-shrink: 0;
    background: rgba(0,0,0,0.07); border: none;
    color: rgba(0,0,0,0.5); font-size: 11.5px; cursor: pointer;
    font-family: -apple-system, sans-serif; white-space: nowrap;
    transition: background 60ms, color 60ms;
  }
  .btn-restore:hover { background: rgba(0,122,255,0.12); color: #0a84ff; }

  /* Dark mode */
  :global(#desktop.dark-mode) .trash-title { color: #f5f5f7; }
  :global(#desktop.dark-mode) .ti-name     { color: #f5f5f7; }
  :global(#desktop.dark-mode) .trash-row:hover { background: rgba(255,255,255,0.05); }
  :global(#desktop.dark-mode) .btn-cancel  { background: rgba(255,255,255,0.08); color: #f5f5f7; }
</style>
