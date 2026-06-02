<!-- components/StatusBar.svelte (v3) -->
<script lang="ts">
  import { statusText } from "../stores";
</script>
<div class="statusbar">{$statusText}</div>
<style>
  .statusbar {
    height:22px; min-height:22px;
    background:rgba(232,230,226,0.97);
    border-top:0.5px solid rgba(0,0,0,0.1);
    display:flex; align-items:center; justify-content:center;
    font-size:11px; color:rgba(0,0,0,0.4);
    flex-shrink:0; user-select:none;
  }
  :global(#desktop.dark-mode) .statusbar {
    background:rgba(28,28,30,0.97);
    border-top-color:rgba(255,255,255,0.08);
    color:rgba(255,255,255,0.32);
  }
</style>
