<!-- ─────────────────────────────────────────────────────────────
     components/QuickLook.svelte
     Full-screen Quick Look overlay — Space bar to open/close.
     Supports: images, text/code, audio, CSV table, video, font.
───────────────────────────────────────────────────────────── -->

<script lang="ts">
  import { createEventDispatcher, onMount, onDestroy } from "svelte";
  import type { FSNode } from "../types/fs";
  import { KIND_LABEL, TYPE_EMOJI, TYPE_COLOR } from "../lib/fs";
  import AudioPlayer from "./AudioPlayer.svelte";

  export let node: FSNode;

  const dispatch = createEventDispatcher<{ close: void }>();
  const close = () => dispatch("close");

  function handleKey(e: KeyboardEvent) {
    if (e.key === "Escape" || e.key === " ") { e.preventDefault(); close(); }
  }
  onMount(()  => document.addEventListener("keydown", handleKey));
  onDestroy(() => document.removeEventListener("keydown", handleKey));

  // CSV → 2D array
  function parseCSV(raw: string): string[][] {
    return raw.trim().split("\n").map(row => row.split(",").map(c => c.trim()));
  }

  // For text/code: show first 120 lines
  $: textLines  = (node.content ?? "").split("\n").slice(0, 120);
  $: csvRows    = node.type === "csv" ? parseCSV(node.content ?? "") : [];
  $: csvHeaders = csvRows[0] ?? [];
  $: csvData    = csvRows.slice(1);

  $: accentColor = TYPE_COLOR[node.type] ?? "#8E8E93";
</script>

<div class="ql-backdrop" on:click={close}>
  <div class="ql-window" on:click|stopPropagation>

    <!-- Header -->
    <div class="ql-header">
      <div class="ql-title">
        <span class="ql-emoji">{TYPE_EMOJI[node.type]}</span>
        <span>{node.name}</span>
        <span class="ql-kind">{KIND_LABEL[node.type]}</span>
      </div>
      <button class="ql-close" on:click={close}>✕</button>
    </div>

    <!-- Content -->
    <div class="ql-body">

      {#if node.type === "image" || node.type === "heic" || node.type === "gif_anim"}
        {#if node.dataUrl}
          <img src={node.dataUrl} alt={node.name} class="ql-img" />
        {:else}
          <div class="ql-placeholder" style="background:{accentColor}18">
            <span style="font-size:80px">{TYPE_EMOJI[node.type]}</span>
            <p>No preview — image not imported</p>
          </div>
        {/if}

      {:else if node.type === "music"}
        <AudioPlayer {node} />

      {:else if node.type === "video"}
        {#if node.videoUrl}
          <video src={node.videoUrl} controls class="ql-video"></video>
        {:else}
          <div class="ql-placeholder">
            <span style="font-size:80px">🎬</span>
            <p>No preview — video not imported</p>
          </div>
        {/if}

      {:else if node.type === "csv"}
        <div class="ql-table-wrap">
          <table class="ql-table">
            <thead>
              <tr>{#each csvHeaders as h}<th>{h}</th>{/each}</tr>
            </thead>
            <tbody>
              {#each csvData as row}
                <tr>{#each row as cell}<td>{cell}</td>{/each}</tr>
              {/each}
            </tbody>
          </table>
        </div>

      {:else if ["text","code","markdown","json","xml","html"].includes(node.type)}
        <div class="ql-code-wrap">
          <pre class="ql-code">{#each textLines as line, i}<span class="line-no">{i+1}</span>{line + "\n"}{/each}</pre>
          {#if (node.content ?? "").split("\n").length > 120}
            <div class="ql-truncated">… (showing first 120 lines)</div>
          {/if}
        </div>

      {:else if node.type === "font"}
        <div class="ql-font-preview">
          <div class="font-sample" style="font-family:'{node.name.replace(/\.[^.]+$/,'')}', serif">
            <p class="fs-large">Aa Bb Cc</p>
            <p class="fs-med">The quick brown fox jumps over the lazy dog</p>
            <p class="fs-small">0123456789 !@#$%^&*()_+-=[]{}|;':",&lt;&gt;?/</p>
          </div>
        </div>

      {:else}
        <div class="ql-placeholder" style="background:{accentColor}14">
          <span style="font-size:80px">{TYPE_EMOJI[node.type]}</span>
          <p class="ql-kind-label">{KIND_LABEL[node.type]}</p>
          <p class="ql-size">{node.size ? `${(node.size/1_048_576).toFixed(1)} MB` : ""}</p>
        </div>
      {/if}

    </div>

    <!-- Footer: size + press space hint -->
    <div class="ql-footer">
      <span>{node.name}</span>
      <span class="ql-hint">Press Space to close</span>
    </div>
  </div>
</div>

<style>
  .ql-backdrop {
    position: fixed; inset: 0;
    background: rgba(0,0,0,0.72);
    z-index: 99999;
    display: flex; align-items: center; justify-content: center;
    backdrop-filter: blur(8px);
    animation: fade 120ms ease;
  }

  @keyframes fade {
    from { opacity:0; } to { opacity:1; }
  }

  .ql-window {
    background: rgba(30,30,32,0.97);
    border: 0.5px solid rgba(255,255,255,0.1);
    border-radius: 14px;
    width: min(900px, 90vw);
    height: min(680px, 88vh);
    display: flex; flex-direction: column;
    overflow: hidden;
    box-shadow: 0 30px 80px rgba(0,0,0,0.6);
    animation: pop 150ms cubic-bezier(.175,.885,.32,1.275);
  }

  @keyframes pop {
    from { transform: scale(0.93); opacity:0; }
    to   { transform: scale(1);    opacity:1; }
  }

  .ql-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 16px;
    border-bottom: 0.5px solid rgba(255,255,255,0.07);
    flex-shrink: 0;
  }

  .ql-title { display: flex; align-items: center; gap: 8px; }
  .ql-emoji  { font-size: 18px; }
  .ql-title span { font-size: 13px; font-weight: 600; color: rgba(255,255,255,0.85); }
  .ql-kind  { font-size: 11px; font-weight: 400; color: rgba(255,255,255,0.35); }

  .ql-close {
    background: rgba(255,255,255,0.08); border: none;
    color: rgba(255,255,255,0.5); width: 26px; height: 26px;
    border-radius: 50%; cursor: pointer; font-size: 12px;
    display: flex; align-items: center; justify-content: center;
    transition: background 80ms;
  }
  .ql-close:hover { background: rgba(255,255,255,0.16); color: #fff; }

  .ql-body {
    flex: 1; overflow: auto;
    display: flex; align-items: center; justify-content: center;
    padding: 16px;
  }

  /* Image */
  .ql-img {
    max-width: 100%; max-height: 100%;
    object-fit: contain; border-radius: 6px;
    box-shadow: 0 10px 40px rgba(0,0,0,0.4);
  }

  /* Video */
  .ql-video {
    max-width: 100%; max-height: 100%;
    border-radius: 8px; outline: none;
  }

  /* Code / text */
  .ql-code-wrap {
    width: 100%; height: 100%; overflow: auto;
    border-radius: 8px; background: rgba(0,0,0,0.3);
  }
  .ql-code {
    margin: 0; padding: 14px 16px;
    font-family: "SF Mono", Menlo, monospace;
    font-size: 12px; line-height: 1.65;
    color: #cdd6f4; white-space: pre;
  }
  .line-no {
    display: inline-block; width: 32px;
    color: rgba(255,255,255,0.2); user-select: none;
    text-align: right; margin-right: 12px;
    font-size: 11px;
  }
  .ql-truncated {
    text-align: center; padding: 8px;
    font-size: 11px; color: rgba(255,255,255,0.3);
  }

  /* CSV table */
  .ql-table-wrap { width:100%; height:100%; overflow:auto; }
  .ql-table { border-collapse: collapse; width: 100%; font-size: 12px; color: rgba(255,255,255,0.8); }
  .ql-table th {
    background: rgba(255,255,255,0.06);
    padding: 7px 12px; text-align: left; font-weight: 600;
    border-bottom: 1px solid rgba(255,255,255,0.08);
    position: sticky; top: 0;
  }
  .ql-table td { padding: 6px 12px; border-bottom: 0.5px solid rgba(255,255,255,0.05); }
  .ql-table tr:hover td { background: rgba(255,255,255,0.04); }

  /* Font preview */
  .ql-font-preview {
    width: 100%; padding: 20px;
    background: rgba(255,255,255,0.03); border-radius: 10px;
    text-align: center;
  }
  .fs-large { font-size: 52px; color: rgba(255,255,255,0.9); margin:0 0 12px; }
  .fs-med   { font-size: 22px; color: rgba(255,255,255,0.7); margin:0 0 10px; }
  .fs-small { font-size: 14px; color: rgba(255,255,255,0.5); margin:0; }

  /* Placeholder */
  .ql-placeholder {
    display: flex; flex-direction: column; align-items: center;
    justify-content: center; gap: 10px;
    width: 100%; height: 100%; border-radius: 10px;
    padding: 40px;
  }
  .ql-placeholder p { font-size: 13px; color: rgba(255,255,255,0.4); margin: 0; }
  .ql-kind-label { font-size: 15px; font-weight: 600; color: rgba(255,255,255,0.6) !important; }
  .ql-size { font-size: 12px; color: rgba(255,255,255,0.3) !important; }

  .ql-footer {
    display: flex; align-items: center; justify-content: space-between;
    padding: 8px 16px;
    border-top: 0.5px solid rgba(255,255,255,0.06);
    font-size: 11px; color: rgba(255,255,255,0.3);
    flex-shrink: 0;
  }
  .ql-hint { font-style: italic; }
</style>
