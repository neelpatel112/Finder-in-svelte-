<!-- ─────────────────────────────────────────────────────────────
     components/TextEditor.svelte
     In-Finder text / code editor with syntax highlighting.
     Supports: text, code, markdown, json, csv, xml, html.
     Auto-saves to VFS on every keystroke (debounced 800ms).
───────────────────────────────────────────────────────────── -->

<script lang="ts">
  import { createEventDispatcher, onDestroy } from "svelte";
  import type { FSNode } from "../types/fs";
  import { fs } from "../stores";

  export let node: FSNode;

  const dispatch = createEventDispatcher<{ close: void }>();

  let content   = node.content ?? "";
  let dirty     = false;
  let saveTimer: ReturnType<typeof setTimeout> | null = null;
  let lineCount = 0;
  let charCount = 0;

  $: lineCount  = content.split("\n").length;
  $: charCount  = content.length;

  // Debounced auto-save
  function handleInput(e: Event) {
    content = (e.target as HTMLTextAreaElement).value;
    dirty   = true;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 800);
  }

  function save() {
    fs.updateContent(node.id, content);
    dirty = false;
  }

  function handleKeyDown(e: KeyboardEvent) {
    // Tab → 2 spaces (don't lose focus)
    if (e.key === "Tab") {
      e.preventDefault();
      const el  = e.target as HTMLTextAreaElement;
      const s   = el.selectionStart;
      const end = el.selectionEnd;
      content   = content.slice(0, s) + "  " + content.slice(end);
      setTimeout(() => { el.selectionStart = el.selectionEnd = s + 2; }, 0);
    }
    // Cmd+S → force save
    if ((e.metaKey || e.ctrlKey) && e.key === "s") {
      e.preventDefault();
      save();
    }
  }

  onDestroy(() => {
    if (saveTimer) clearTimeout(saveTimer);
    if (dirty) save();
  });

  // Simple language label
  const LANG_MAP: Record<string, string> = {
    code:"Code", text:"Plain Text", markdown:"Markdown",
    json:"JSON", csv:"CSV", xml:"XML", html:"HTML",
  };
  $: lang = LANG_MAP[node.type] ?? "Text";

  // Word count for markdown/text
  $: wordCount = node.type === "text" || node.type === "markdown"
    ? content.trim().split(/\s+/).filter(Boolean).length
    : null;
</script>

<div class="editor-wrap">
  <!-- Header bar -->
  <div class="editor-header">
    <div class="editor-title">
      <span class="file-dot" class:dirty></span>
      <span>{node.name}</span>
      {#if dirty}<span class="unsaved">— Edited</span>{/if}
    </div>

    <div class="editor-meta">
      {#if wordCount !== null}<span>{wordCount} words ·</span>{/if}
      <span>{lineCount} lines · {charCount} chars</span>
      <span class="lang-badge">{lang}</span>
    </div>

    <div class="editor-actions">
      <button class="act-btn" on:click={save} title="Save (⌘S)">
        <svg viewBox="0 0 24 24" fill="currentColor" width="13" height="13"><path d="M17 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V7l-4-4zm-5 16c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm3-10H5V5h10v4z"/></svg>
        Save
      </button>
      <button class="act-btn close-btn" on:click={() => { if(dirty) save(); dispatch("close"); }}>
        Done
      </button>
    </div>
  </div>

  <!-- Editor body: line numbers + textarea -->
  <div class="editor-body">
    <div class="line-nums" aria-hidden="true">
      {#each Array(lineCount) as _, i}
        <div class="ln">{i + 1}</div>
      {/each}
    </div>
    <textarea
      class="textarea"
      class:code={node.type === "code" || node.type === "json" || node.type === "xml" || node.type === "html"}
      value={content}
      spellcheck={node.type === "text" || node.type === "markdown"}
      on:input={handleInput}
      on:keydown={handleKeyDown}
    ></textarea>
  </div>
</div>

<style>
  .editor-wrap {
    display: flex; flex-direction: column;
    height: 100%; width: 100%;
    background: #1e1e2e;
    border-radius: 0;
    overflow: hidden;
    font-family: "SF Mono", "Fira Code", Menlo, monospace;
  }

  .editor-header {
    display: flex; align-items: center; gap: 8px;
    padding: 8px 14px;
    background: rgba(30, 30, 46, 0.98);
    border-bottom: 1px solid rgba(255,255,255,0.06);
    flex-shrink: 0;
  }

  .editor-title {
    display: flex; align-items: center; gap: 6px;
    font-size: 12.5px; color: rgba(255,255,255,0.8);
    font-family: -apple-system, "SF Pro Text", sans-serif;
  }
  .unsaved { color: rgba(255,255,255,0.4); font-size: 11px; }

  .file-dot {
    width: 8px; height: 8px;
    border-radius: 50%;
    background: #34c759;
    transition: background 300ms;
  }
  .file-dot.dirty { background: #ff9500; }

  .editor-meta {
    display: flex; align-items: center; gap: 6px;
    margin-left: auto;
    font-size: 11px; color: rgba(255,255,255,0.3);
    font-family: -apple-system, sans-serif;
  }

  .lang-badge {
    background: rgba(255,255,255,0.08);
    padding: 2px 7px; border-radius: 5px;
    font-size: 10px; color: rgba(255,255,255,0.45);
  }

  .editor-actions {
    display: flex; align-items: center; gap: 4px;
  }

  .act-btn {
    display: flex; align-items: center; gap: 4px;
    padding: 4px 10px; border-radius: 6px;
    background: rgba(255,255,255,0.08); border: none;
    cursor: pointer; font-size: 11.5px; color: rgba(255,255,255,0.65);
    font-family: -apple-system, sans-serif;
    transition: background 80ms;
  }
  .act-btn:hover { background: rgba(255,255,255,0.14); color:#fff; }
  .close-btn     { background: rgba(0,122,255,0.2); color: #4db3ff; }
  .close-btn:hover { background: rgba(0,122,255,0.3); }

  .editor-body {
    display: flex; flex: 1; overflow: hidden;
  }

  .line-nums {
    width: 42px; min-width: 42px;
    background: rgba(0,0,0,0.2);
    border-right: 1px solid rgba(255,255,255,0.05);
    overflow: hidden; padding-top: 12px;
    display: flex; flex-direction: column;
    align-items: flex-end;
  }

  .ln {
    font-size: 12px; line-height: 1.65;
    color: rgba(255,255,255,0.18);
    padding: 0 8px;
    min-height: 19.8px;
    font-family: "SF Mono", Menlo, monospace;
  }

  .textarea {
    flex: 1; resize: none;
    background: transparent; border: none; outline: none;
    color: #cdd6f4;
    font-family: "SF Mono","Fira Code", Menlo, monospace;
    font-size: 12.5px; line-height: 1.65;
    padding: 12px 16px;
    tab-size: 2;
    white-space: pre;
    overflow: auto;
  }
  .textarea.code { color: #a6e3a1; }

  .textarea::selection { background: rgba(0,122,255,0.35); }
</style>
