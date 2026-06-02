<!-- ─────────────────────────────────────────────────────────────
     components/AudioPlayer.svelte
     Mini audio player for music files in the VFS.
     Works with base64 audioUrl stored in the FSNode.
───────────────────────────────────────────────────────────── -->

<script lang="ts">
  import { onDestroy } from "svelte";
  import type { FSNode } from "../types/fs";

  export let node: FSNode;

  let audio: HTMLAudioElement;
  let playing    = false;
  let progress   = 0;
  let currentSec = 0;
  let duration   = node.duration ?? 0;
  let vol        = 1;

  function togglePlay() {
    if (!audio) return;
    playing ? audio.pause() : audio.play();
    playing = !playing;
  }

  function onTimeUpdate() {
    if (!audio) return;
    currentSec = audio.currentTime;
    progress   = duration > 0 ? (currentSec / duration) * 100 : 0;
  }

  function onLoadedMetadata() {
    duration = audio.duration;
  }

  function onEnded() { playing = false; progress = 0; currentSec = 0; }

  function seek(e: MouseEvent) {
    const bar  = e.currentTarget as HTMLElement;
    const rect = bar.getBoundingClientRect();
    const pct  = (e.clientX - rect.left) / rect.width;
    if (audio) audio.currentTime = pct * duration;
  }

  function setVolume(e: Event) {
    vol = parseFloat((e.target as HTMLInputElement).value);
    if (audio) audio.volume = vol;
  }

  function fmt(s: number): string {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2,"0")}`;
  }

  onDestroy(() => { audio?.pause(); });
</script>

<div class="player">
  <!-- Waveform-style visualizer (static decorative) -->
  <div class="wave-vis">
    {#each Array(32) as _, i}
      <div class="bar" class:active={playing}
        style="height:{8 + Math.sin(i * 0.7) * 14 + Math.cos(i * 1.3) * 8}px; animation-delay:{i * 40}ms">
      </div>
    {/each}
  </div>

  <!-- Track info -->
  <div class="track-info">
    <div class="track-title">{node.name.replace(/\.[^.]+$/, "")}</div>
    {#if node.artist}<div class="track-meta">{node.artist}{node.album ? " — " + node.album : ""}</div>{/if}
  </div>

  <!-- Controls -->
  <div class="controls">
    <button class="ctrl-btn" on:click={() => { if(audio) audio.currentTime = Math.max(0, audio.currentTime - 10); }} title="Rewind 10s">
      <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8zm-1.1 11H10v-3.26L9 13.15V12.2l1.8-.63h.1V16zm4.08 0h-3.8v-.85l1.73-1.9c.19-.21.31-.38.38-.5.07-.13.1-.26.1-.39 0-.17-.04-.3-.12-.4s-.2-.14-.36-.14c-.16 0-.29.06-.39.17s-.14.26-.14.44h-1.06c0-.3.07-.56.21-.79.14-.23.34-.4.59-.53.25-.12.54-.18.86-.18.46 0 .83.12 1.09.35s.39.56.39.97c0 .21-.05.42-.14.62s-.27.45-.53.75l-1.01 1.08h1.75v.9z"/></svg>
    </button>

    <button class="play-btn" on:click={togglePlay}>
      {#if playing}
        <svg viewBox="0 0 24 24" fill="currentColor" width="22" height="22"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
      {:else}
        <svg viewBox="0 0 24 24" fill="currentColor" width="22" height="22"><path d="M8 5v14l11-7z"/></svg>
      {/if}
    </button>

    <button class="ctrl-btn" on:click={() => { if(audio) audio.currentTime = Math.min(duration, audio.currentTime + 10); }} title="Forward 10s">
      <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M18 13c0 3.31-2.69 6-6 6s-6-2.69-6-6 2.69-6 6-6v4l5-5-5-5v4c-4.42 0-8 3.58-8 8s3.58 8 8 8 8-3.58 8-8h-2zm-5.1 3H11.9v-3.26l-1-.59V11.2l1.8-.63h.1V16h.1zm4.08 0h-3.8v-.85l1.73-1.9c.19-.21.31-.38.38-.5.07-.13.1-.26.1-.39 0-.17-.04-.3-.12-.4s-.2-.14-.36-.14-.29.06-.39.17-.14.26-.14.44H13.4c0-.3.07-.56.21-.79.14-.23.34-.4.59-.53.25-.12.54-.18.86-.18.46 0 .83.12 1.09.35s.39.56.39.97c0 .21-.05.42-.14.62s-.27.45-.53.75l-1.01 1.08h1.75v.9z"/></svg>
    </button>
  </div>

  <!-- Seek bar -->
  <div class="seek-wrap">
    <span class="time">{fmt(currentSec)}</span>
    <div class="seek-bar" on:click={seek}>
      <div class="seek-fill" style="width:{progress}%"></div>
      <div class="seek-thumb" style="left:{progress}%"></div>
    </div>
    <span class="time">{fmt(duration)}</span>
  </div>

  <!-- Volume -->
  <div class="vol-wrap">
    <svg viewBox="0 0 24 24" fill="currentColor" width="13" height="13" style="color:rgba(255,255,255,0.4)"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>
    <input type="range" min="0" max="1" step="0.05" value={vol} class="vol-slider" on:input={setVolume} />
  </div>

  <!-- Hidden audio element -->
  {#if node.audioUrl}
    <audio bind:this={audio} src={node.audioUrl}
      on:timeupdate={onTimeUpdate}
      on:loadedmetadata={onLoadedMetadata}
      on:ended={onEnded}
    ></audio>
  {:else}
    <p class="no-audio">No audio data — drag an MP3/FLAC/WAV file into Finder to import it.</p>
  {/if}
</div>

<style>
  .player {
    background: linear-gradient(160deg, #1a1a2e, #16213e);
    border-radius: 14px;
    padding: 20px;
    display: flex; flex-direction: column; gap: 14px;
    color: #fff; max-width: 340px; margin: auto;
  }

  /* Waveform bars */
  .wave-vis {
    display: flex; align-items: center; justify-content: center;
    gap: 2px; height: 40px;
  }
  .bar {
    width: 3px; border-radius: 2px;
    background: rgba(255,255,255,0.18);
    transition: height 300ms;
  }
  .bar.active {
    background: linear-gradient(to top, #ff2d55, #af52de);
    animation: pulse 1.2s ease-in-out infinite alternate;
  }
  @keyframes pulse {
    from { opacity: 0.5; transform: scaleY(0.7); }
    to   { opacity: 1;   transform: scaleY(1.2); }
  }

  .track-info  { text-align: center; }
  .track-title { font-size: 14px; font-weight: 600; }
  .track-meta  { font-size: 11px; color: rgba(255,255,255,0.45); margin-top: 2px; }

  .controls {
    display: flex; align-items: center; justify-content: center; gap: 20px;
  }
  .ctrl-btn {
    background: none; border: none; cursor: pointer;
    color: rgba(255,255,255,0.6); padding: 6px;
    border-radius: 50%; transition: background 80ms, color 80ms;
  }
  .ctrl-btn:hover { background: rgba(255,255,255,0.1); color:#fff; }

  .play-btn {
    width: 46px; height: 46px; border-radius: 50%;
    background: linear-gradient(135deg, #ff2d55, #af52de);
    border: none; cursor: pointer; color: #fff;
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 4px 14px rgba(255,45,85,0.4);
    transition: transform 80ms, box-shadow 80ms;
  }
  .play-btn:hover { transform: scale(1.06); box-shadow: 0 6px 18px rgba(255,45,85,0.5); }

  .seek-wrap {
    display: flex; align-items: center; gap: 8px;
  }
  .time { font-size: 10.5px; color: rgba(255,255,255,0.4); min-width: 30px; }
  .time:last-child { text-align: right; }

  .seek-bar {
    flex: 1; height: 4px;
    background: rgba(255,255,255,0.12);
    border-radius: 2px; position: relative; cursor: pointer;
  }
  .seek-fill {
    position: absolute; top: 0; left: 0; bottom: 0;
    background: linear-gradient(90deg, #ff2d55, #af52de);
    border-radius: 2px; pointer-events: none;
  }
  .seek-thumb {
    position: absolute; top: 50%; transform: translate(-50%, -50%);
    width: 10px; height: 10px; border-radius: 50%;
    background: #fff; pointer-events: none;
    box-shadow: 0 1px 4px rgba(0,0,0,0.4);
  }

  .vol-wrap {
    display: flex; align-items: center; gap: 6px;
  }
  .vol-slider {
    flex: 1; accent-color: rgba(255,255,255,0.6);
    cursor: pointer;
  }

  .no-audio {
    font-size: 11px; color: rgba(255,255,255,0.3); text-align: center; margin: 0;
  }
</style>
