// ─────────────────────────────────────────────────────────────
//  lib/fs.ts  (v3)
//  Virtual Filesystem — expanded with every common file type,
//  clipboard support, tagging, starring, locking, and a
//  proper sort engine.
// ─────────────────────────────────────────────────────────────

import type { FSNode, FileType, SortState, Tag, ClipboardEntry } from "../types/fs";

const STORAGE_KEY = "macos_finder_fs_v3";
const TAGS_KEY    = "macos_finder_tags_v1";

// ── Extension → FileType ──────────────────────────────────────
const EXT_MAP: Record<string, FileType> = {
  // Images — raster
  jpg:"image",jpeg:"image",png:"image",webp:"image",bmp:"image",ico:"image",tiff:"image",tif:"image",
  // Images — raw / pro
  raw:"raw",cr2:"raw",cr3:"raw",nef:"raw",arw:"raw",dng:"raw",orf:"raw",rw2:"raw",
  heic:"heic",heif:"heic",
  // Images — design
  psd:"psd",psb:"psd",ai:"ai",eps:"ai",
  sketch:"sketch",xd:"figma",fig:"figma",
  // Animated
  gif:"gif_anim",apng:"gif_anim",avif:"image",
  // SVG — treat as code (can be opened in editor)
  svg:"code",
  // Text / plain
  txt:"text",log:"text",nfo:"text",
  // Markdown
  md:"markdown",mdx:"markdown",rst:"markdown",
  // Code
  ts:"code",tsx:"code",js:"code",jsx:"code",
  py:"code",rb:"code",go:"code",rs:"code",
  c:"code",cpp:"code",h:"code",hpp:"code",
  java:"code",kt:"code",swift:"code",
  php:"code",lua:"code",r:"code",
  sh:"code",bash:"code",zsh:"code",fish:"code",
  ps1:"code",bat:"code",
  // Data / config
  json:"json",jsonc:"json",json5:"json",
  yaml:"code",yml:"code",toml:"code",ini:"code",
  env:"code",cfg:"code",conf:"code",
  xml:"xml",
  csv:"csv",tsv:"csv",
  // Web
  html:"html",htm:"html",
  css:"code",scss:"code",sass:"code",less:"code",
  // Documents
  pdf:"pdf",
  doc:"doc",docx:"doc",odt:"doc",
  xls:"xls",xlsx:"xls",ods:"xls",
  ppt:"ppt",pptx:"ppt",odp:"ppt",
  pages:"pages",numbers:"numbers",key:"keynote",
  epub:"epub",mobi:"epub",azw:"epub",
  rtf:"rtf",
  // Media — audio
  mp3:"music",m4a:"music",flac:"music",wav:"music",
  aac:"music",ogg:"music",opus:"music",wma:"music",
  aiff:"music",aif:"music",alac:"music",
  // Media — video
  mp4:"video",mov:"video",avi:"video",mkv:"video",
  webm:"video",m4v:"video",wmv:"video",flv:"video",
  // Archives
  zip:"archive",gz:"archive",tar:"archive",rar:"archive",
  "7z":"archive",bz2:"archive",xz:"archive",
  // macOS / system
  dmg:"dmg",app:"app",pkg:"pkg",ipa:"pkg",
  ipsw:"ipsw",
  // Fonts
  ttf:"font",otf:"font",woff:"font",woff2:"font",
  // 3D
  obj:"model3d",fbx:"model3d",gltf:"model3d",glb:"model3d",stl:"model3d",blend:"model3d",
  // Database
  db:"db",sqlite:"db",sqlite3:"db",sql:"code",
  // Disk images
  iso:"iso",img:"iso",vmdk:"iso",
  // Binary / misc
  exe:"binary",dll:"binary",so:"binary",out:"binary",
};

export function detectType(filename: string): FileType {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  return EXT_MAP[ext] ?? "unknown";
}

// ── Human-readable kind label ─────────────────────────────────
export const KIND_LABEL: Record<FileType, string> = {
  folder:"Folder", image:"Image", raw:"RAW Image", heic:"HEIC Image",
  psd:"Photoshop Document", ai:"Illustrator File", sketch:"Sketch File",
  figma:"Figma File", gif_anim:"Animated GIF",
  text:"Plain Text", code:"Source Code", markdown:"Markdown", json:"JSON",
  csv:"CSV Spreadsheet", xml:"XML Document", html:"HTML Document",
  pdf:"PDF Document", doc:"Word Document", xls:"Excel Spreadsheet",
  ppt:"PowerPoint", pages:"Pages Document", numbers:"Numbers Spreadsheet",
  keynote:"Keynote Presentation", epub:"E-Book", rtf:"Rich Text",
  music:"Audio File", video:"Video File",
  archive:"Archive", dmg:"Disk Image", app:"Application",
  pkg:"Installer Package", ipsw:"iOS Firmware",
  font:"Font File", model3d:"3D Model", db:"Database",
  iso:"Disk Image", script:"Script", binary:"Unix Executable",
  unknown:"Document",
};

// ── Emoji for each type ───────────────────────────────────────
export const TYPE_EMOJI: Record<FileType, string> = {
  folder:"📁", image:"🖼️", raw:"📷", heic:"📷", psd:"🎨", ai:"🎨",
  sketch:"🎨", figma:"🎨", gif_anim:"🎞️",
  text:"📄", code:"👨‍💻", markdown:"📝", json:"🗂️", csv:"📊",
  xml:"📋", html:"🌐",
  pdf:"📑", doc:"📝", xls:"📊", ppt:"📊",
  pages:"📄", numbers:"📊", keynote:"📊", epub:"📚", rtf:"📝",
  music:"🎵", video:"🎬",
  archive:"📦", dmg:"💿", app:"📱", pkg:"📦", ipsw:"📲",
  font:"🔤", model3d:"🧊", db:"🗄️", iso:"💿",
  script:"⚙️", binary:"⚙️", unknown:"📄",
};

// ── Accent colour per type ─────────────────────────────────────
export const TYPE_COLOR: Record<FileType, string> = {
  folder:"#4CAAEE",
  image:"#34C759", raw:"#30B050", heic:"#34C759",
  psd:"#31A8FF", ai:"#FF9A00", sketch:"#F7B500", figma:"#A259FF",
  gif_anim:"#34C759",
  text:"#8E8E93", code:"#636AFF", markdown:"#8E8E93",
  json:"#F7B500", csv:"#34C759", xml:"#8E8E93", html:"#E44D26",
  pdf:"#FF3B30",
  doc:"#2B5796", xls:"#1D7044", ppt:"#C43E1C",
  pages:"#007AFF", numbers:"#34C759", keynote:"#FF6B00",
  epub:"#FF9500", rtf:"#8E8E93",
  music:"#FF2D55", video:"#AF52DE",
  archive:"#FF9500", dmg:"#636366", app:"#007AFF",
  pkg:"#FF9500", ipsw:"#636366",
  font:"#8E8E93", model3d:"#00B4D8",
  db:"#F4A261", iso:"#636366",
  script:"#8E8E93", binary:"#636366", unknown:"#8E8E93",
};

// ── Built-in tags ─────────────────────────────────────────────
const DEFAULT_TAGS: Tag[] = [
  { id:"tag_red",    label:"Red",    color:"red"    },
  { id:"tag_orange", label:"Orange", color:"orange" },
  { id:"tag_yellow", label:"Yellow", color:"yellow" },
  { id:"tag_green",  label:"Green",  color:"green"  },
  { id:"tag_blue",   label:"Blue",   color:"blue"   },
  { id:"tag_purple", label:"Purple", color:"purple" },
  { id:"tag_grey",   label:"Grey",   color:"grey"   },
];

const TAG_COLORS: Record<string, string> = {
  red:"#FF3B30", orange:"#FF9500", yellow:"#FFCC00",
  green:"#34C759", blue:"#007AFF", purple:"#AF52DE", grey:"#8E8E93",
};

export function tagColor(color: string): string {
  return TAG_COLORS[color] ?? "#8E8E93";
}

// ── Seed data ─────────────────────────────────────────────────
function buildSeed(): FSNode[] {
  const now = Date.now();
  const day = 86_400_000;
  return [
    // Folders
    { id:"desktop",    parentId:null, name:"Desktop",      type:"folder", size:0, createdAt:now, modifiedAt:now, iCloudSync:true },
    { id:"documents",  parentId:null, name:"Documents",    type:"folder", size:0, createdAt:now, modifiedAt:now, iCloudSync:true },
    { id:"downloads",  parentId:null, name:"Downloads",    type:"folder", size:0, createdAt:now, modifiedAt:now },
    { id:"apps_folder",parentId:null, name:"Applications", type:"folder", size:0, createdAt:now, modifiedAt:now },
    { id:"pictures",   parentId:null, name:"Pictures",     type:"folder", size:0, createdAt:now, modifiedAt:now, iCloudSync:true },
    { id:"music_folder",parentId:null,name:"Music",        type:"folder", size:0, createdAt:now, modifiedAt:now, iCloudSync:true },
    { id:"movies",     parentId:null, name:"Movies",       type:"folder", size:0, createdAt:now, modifiedAt:now },
    { id:"dev_folder", parentId:null, name:"Developer",    type:"folder", size:0, createdAt:now, modifiedAt:now, color:"#636AFF" },

    // Desktop files
    { id:"f1", parentId:"desktop", name:"wallpaper.jpg",     type:"image",   size:3_840_000, createdAt:now-day*5,  modifiedAt:now-day*5  },
    { id:"f2", parentId:"desktop", name:"notes.txt",         type:"text",    size:420,       createdAt:now-day*2,  modifiedAt:now-day,
      content:"Quick notes\n\n- Buy groceries\n- Call dentist\n- Push Finder update to GitHub\n" },
    { id:"f3", parentId:"desktop", name:"design-mockup.fig", type:"figma",   size:14_400_000,createdAt:now-day*3,  modifiedAt:now-day*3  },
    { id:"f4", parentId:"desktop", name:"invoice.pdf",       type:"pdf",     size:892_000,   createdAt:now-day*7,  modifiedAt:now-day*7, tagIds:["tag_red"] },
    { id:"f5", parentId:"desktop", name:"scan.heic",         type:"heic",    size:2_100_000, createdAt:now-day,    modifiedAt:now-day    },

    // Documents
    { id:"d1", parentId:"documents", name:"Resume.docx",        type:"doc",  size:48_000,    createdAt:now-day*60, modifiedAt:now-day*5, tagIds:["tag_blue"] },
    { id:"d2", parentId:"documents", name:"Budget 2025.xlsx",   type:"xls",  size:92_000,    createdAt:now-day*14, modifiedAt:now-day*2  },
    { id:"d3", parentId:"documents", name:"Presentation.pptx",  type:"ppt",  size:4_200_000, createdAt:now-day*10, modifiedAt:now-day*4  },
    { id:"d4", parentId:"documents", name:"book.epub",           type:"epub", size:1_800_000, createdAt:now-day*30, modifiedAt:now-day*30 },
    { id:"d5", parentId:"documents", name:"README.md",           type:"markdown", size:2400,  createdAt:now-day*20, modifiedAt:now-day*1,
      content:"# macOS Finder VFS\n\nA browser-based virtual filesystem built in Svelte.\n\n## Features\n- All file types supported\n- localStorage persistence\n- Tagging + starring\n- Full search\n- 4 view modes\n" },
    { id:"d6", parentId:"documents", name:"data.json",           type:"json", size:8800,      createdAt:now-day*5,  modifiedAt:now-day*5,
      content:'{\n  "project": "macos-finder-vfs",\n  "version": "3.0.0",\n  "features": ["vfs","tags","search","preview","editor"]\n}\n' },
    { id:"d7", parentId:"documents", name:"contacts.csv",        type:"csv",  size:3200,      createdAt:now-day*8,  modifiedAt:now-day*8,
      content:"Name,Email,Phone\nAlice Smith,alice@example.com,555-0100\nBob Jones,bob@example.com,555-0101\n" },
    { id:"d8", parentId:"documents", name:"draft.rtf",           type:"rtf",  size:14_000,    createdAt:now-day*12, modifiedAt:now-day*12 },

    // Downloads
    { id:"dl1", parentId:"downloads", name:"Xcode.dmg",       type:"dmg",     size:10_737_418_240, createdAt:now-day*2, modifiedAt:now-day*2 },
    { id:"dl2", parentId:"downloads", name:"report.pdf",       type:"pdf",     size:1_048_576,     createdAt:now-day*4, modifiedAt:now-day*4 },
    { id:"dl3", parentId:"downloads", name:"archive.zip",      type:"archive", size:8_388_608,     createdAt:now-day*6, modifiedAt:now-day*6 },
    { id:"dl4", parentId:"downloads", name:"font-pack.zip",    type:"archive", size:42_000_000,    createdAt:now-day*9, modifiedAt:now-day*9 },
    { id:"dl5", parentId:"downloads", name:"Helvetica.ttf",    type:"font",    size:380_000,       createdAt:now-day*3, modifiedAt:now-day*3 },
    { id:"dl6", parentId:"downloads", name:"model.glb",        type:"model3d", size:2_400_000,     createdAt:now-day*5, modifiedAt:now-day*5 },
    { id:"dl7", parentId:"downloads", name:"firmware.ipsw",    type:"ipsw",    size:6_835_937_500, createdAt:now-day*11,modifiedAt:now-day*11 },
    { id:"dl8", parentId:"downloads", name:"database.sqlite",  type:"db",      size:524_288,       createdAt:now-day*1, modifiedAt:now-day*1 },
    { id:"dl9", parentId:"downloads", name:"ubuntu.iso",       type:"iso",     size:1_572_864_000, createdAt:now-day*15,modifiedAt:now-day*15 },

    // Developer folder
    { id:"dev_src", parentId:"dev_folder", name:"src",       type:"folder", size:0, createdAt:now-day*30, modifiedAt:now-day*2 },
    { id:"dev_pkg", parentId:"dev_folder", name:"package.json", type:"json", size:1200, createdAt:now-day*30, modifiedAt:now-day*1,
      content:'{\n  "name": "macos-finder-vfs",\n  "version": "3.0.0",\n  "scripts": { "dev": "vite", "build": "vite build" }\n}\n' },
    { id:"dev_git", parentId:"dev_folder", name:".gitignore", type:"code",  size:340,  createdAt:now-day*30, modifiedAt:now-day*30,
      content:"node_modules/\ndist/\n.DS_Store\n*.local\n" },
    { id:"dev_ts",  parentId:"dev_src",    name:"main.ts",    type:"code",  size:880,  createdAt:now-day*28, modifiedAt:now-day*2,
      content:'import Finder from "./Finder.svelte";\n\nnew Finder({\n  target: document.getElementById("app")!,\n});\n' },
    { id:"dev_css", parentId:"dev_src",    name:"global.css", type:"code",  size:640,  createdAt:now-day*28, modifiedAt:now-day*5,
      content:"*,*::before,*::after { box-sizing: border-box; }\nbody { margin: 0; font-family: -apple-system, sans-serif; }\n" },
    { id:"dev_sh",  parentId:"dev_folder", name:"deploy.sh",  type:"code",  size:260,  createdAt:now-day*14, modifiedAt:now-day*14,
      content:"#!/usr/bin/env bash\nnpm run build\nvercel deploy --prod\n" },

    // Pictures subfolder
    { id:"pics_raw", parentId:"pictures", name:"RAW",         type:"folder", size:0, createdAt:now-day*20, modifiedAt:now-day*5 },
    { id:"pic1",     parentId:"pictures", name:"photo_01.jpg",type:"image", size:4_200_000, createdAt:now-day*7, modifiedAt:now-day*7 },
    { id:"pic2",     parentId:"pictures", name:"photo_02.jpg",type:"image", size:3_900_000, createdAt:now-day*6, modifiedAt:now-day*6 },
    { id:"pic3",     parentId:"pictures", name:"photo_03.png",type:"image", size:8_100_000, createdAt:now-day*4, modifiedAt:now-day*4 },
    { id:"pic4",     parentId:"pics_raw", name:"IMG_001.CR3",  type:"raw",  size:28_000_000,createdAt:now-day*3, modifiedAt:now-day*3 },
    { id:"pic5",     parentId:"pics_raw", name:"IMG_002.CR3",  type:"raw",  size:26_500_000,createdAt:now-day*2, modifiedAt:now-day*2 },
    { id:"pic6",     parentId:"pictures", name:"scan.psd",     type:"psd",  size:92_000_000,createdAt:now-day*10,modifiedAt:now-day*10 },

    // Music folder
    { id:"m1", parentId:"music_folder", name:"Track 01.mp3", type:"music", size:8_200_000, createdAt:now-day*20, modifiedAt:now-day*20, artist:"Artist", album:"Album", duration:210 },
    { id:"m2", parentId:"music_folder", name:"Track 02.flac",type:"music", size:42_000_000,createdAt:now-day*19, modifiedAt:now-day*19, artist:"Artist", album:"Album", duration:264 },
    { id:"m3", parentId:"music_folder", name:"Track 03.m4a", type:"music", size:9_800_000, createdAt:now-day*18, modifiedAt:now-day*18, artist:"Artist", album:"Album", duration:187 },
  ];
}

// ── FinderFS ──────────────────────────────────────────────────
export class FinderFS {
  // The whole filesystem lives here — id → node
  nodes    = new Map<string, FSNode>();
  private listeners: Array<() => void> = [];

  // Tag registry
  private tagMap  = new Map<string, import("../types/fs").Tag>();

  // In-memory clipboard
  clipboard: import("../types/fs").ClipboardEntry | null = null;

  constructor() {
    this.loadTags();
    this.load();
  }

  // ── Persistence ────────────────────────────────────────────

  private load(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        (JSON.parse(raw) as FSNode[]).forEach(n => this.nodes.set(n.id, n));
        return;
      }
    } catch { /* corrupt — fall to seed */ }
    buildSeed().forEach(n => this.nodes.set(n.id, n));
    this.save();
  }

  save(): void {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...this.nodes.values()])); } catch {}
    this.listeners.forEach(fn => fn());
  }

  private loadTags(): void {
    try {
      const raw = localStorage.getItem(TAGS_KEY);
      const tags: import("../types/fs").Tag[] = raw ? JSON.parse(raw) : DEFAULT_TAGS;
      tags.forEach(t => this.tagMap.set(t.id, t));
    } catch {
      DEFAULT_TAGS.forEach(t => this.tagMap.set(t.id, t));
    }
  }

  saveTags(): void {
    localStorage.setItem(TAGS_KEY, JSON.stringify([...this.tagMap.values()]));
    this.listeners.forEach(fn => fn());
  }

  subscribe(fn: () => void): () => void {
    this.listeners.push(fn);
    return () => { this.listeners = this.listeners.filter(l => l !== fn); };
  }

  // ── Tags ───────────────────────────────────────────────────

  getTags(): import("../types/fs").Tag[] { return [...this.tagMap.values()]; }

  getTag(id: string): import("../types/fs").Tag | undefined { return this.tagMap.get(id); }

  createTag(label: string, color: import("../types/fs").TagColor): import("../types/fs").Tag {
    const tag = { id: this.uid(), label, color };
    this.tagMap.set(tag.id, tag);
    this.saveTags();
    return tag;
  }

  deleteTag(id: string): void {
    this.tagMap.delete(id);
    // Remove from all nodes
    this.nodes.forEach(n => {
      if (n.tagIds?.includes(id)) {
        n.tagIds = n.tagIds.filter(t => t !== id);
      }
    });
    this.saveTags();
    this.save();
  }

  toggleTag(nodeId: string, tagId: string): void {
    const n = this.nodes.get(nodeId);
    if (!n) return;
    const tags = new Set(n.tagIds ?? []);
    tags.has(tagId) ? tags.delete(tagId) : tags.add(tagId);
    n.tagIds = [...tags];
    n.modifiedAt = Date.now();
    this.save();
  }

  // ── Read ───────────────────────────────────────────────────

  getNode(id: string): FSNode | undefined { return this.nodes.get(id); }

  getChildren(parentId: string | null, sort?: import("../types/fs").SortState): FSNode[] {
    let items = [...this.nodes.values()].filter(n => n.parentId === parentId);
    return this.sortNodes(items, sort);
  }

  sortNodes(items: FSNode[], sort?: import("../types/fs").SortState): FSNode[] {
    const field = sort?.field ?? "name";
    const dir   = sort?.dir   ?? "asc";

    return [...items].sort((a, b) => {
      // Always folders first regardless of sort
      if (a.type === "folder" && b.type !== "folder") return -1;
      if (a.type !== "folder" && b.type === "folder") return  1;

      let cmp = 0;
      switch (field) {
        case "name":     cmp = a.name.localeCompare(b.name); break;
        case "size":     cmp = a.size - b.size; break;
        case "modified": cmp = a.modifiedAt - b.modifiedAt; break;
        case "created":  cmp = a.createdAt  - b.createdAt;  break;
        case "kind":     cmp = (KIND_LABEL[a.type] ?? "").localeCompare(KIND_LABEL[b.type] ?? ""); break;
      }
      return dir === "asc" ? cmp : -cmp;
    });
  }

  getPath(id: string | null): FSNode[] {
    const path: FSNode[] = [];
    let cur = id ? this.nodes.get(id) : undefined;
    while (cur) { path.unshift(cur); cur = cur.parentId ? this.nodes.get(cur.parentId) : undefined; }
    return path;
  }

  // Search by name + content (text files) + tag names
  search(query: string): FSNode[] {
    const q = query.toLowerCase().trim();
    if (!q) return [];
    return [...this.nodes.values()].filter(n => {
      if (n.name.toLowerCase().includes(q)) return true;
      if (n.content?.toLowerCase().includes(q)) return true;
      // Match tag labels
      return n.tagIds?.some(id => this.tagMap.get(id)?.label.toLowerCase().includes(q));
    });
  }

  // Returns nodes that have a given tag
  getByTag(tagId: string): FSNode[] {
    return [...this.nodes.values()].filter(n => n.tagIds?.includes(tagId));
  }

  // Returns starred files
  getStarred(): FSNode[] {
    return [...this.nodes.values()].filter(n => n.starred);
  }

  // Recently modified non-folder nodes
  getRecents(limit = 25): FSNode[] {
    return [...this.nodes.values()]
      .filter(n => n.type !== "folder")
      .sort((a, b) => b.modifiedAt - a.modifiedAt)
      .slice(0, limit);
  }

  // ── Write ──────────────────────────────────────────────────

  createFolder(parentId: string | null, name: string): FSNode {
    const node: FSNode = {
      id: this.uid(), parentId, name, type: "folder", size: 0,
      createdAt: Date.now(), modifiedAt: Date.now(),
    };
    this.nodes.set(node.id, node);
    this.save();
    return node;
  }

  createFile(
    parentId: string | null,
    name: string,
    opts: Partial<FSNode> = {}
  ): FSNode {
    const node: FSNode = {
      id: this.uid(), parentId, name,
      type: detectType(name),
      size: opts.content?.length ?? opts.size ?? 0,
      createdAt: Date.now(), modifiedAt: Date.now(),
      ...opts,
    };
    this.nodes.set(node.id, node);
    this.save();
    return node;
  }

  updateContent(id: string, content: string): void {
    const n = this.nodes.get(id);
    if (!n) return;
    n.content    = content;
    n.size       = content.length;
    n.modifiedAt = Date.now();
    this.save();
  }

  rename(id: string, newName: string): void {
    const n = this.nodes.get(id);
    if (!n) return;
    n.name       = newName;
    if (n.type !== "folder") n.type = detectType(newName);
    n.modifiedAt = Date.now();
    this.save();
  }

  move(id: string, newParentId: string | null): void {
    const n = this.nodes.get(id);
    if (!n || n.id === newParentId) return;
    n.parentId   = newParentId;
    n.modifiedAt = Date.now();
    this.save();
  }

  setStarred(id: string, val: boolean): void {
    const n = this.nodes.get(id);
    if (!n) return;
    n.starred    = val;
    n.modifiedAt = Date.now();
    this.save();
  }

  setLocked(id: string, val: boolean): void {
    const n = this.nodes.get(id);
    if (!n) return;
    n.locked = val;
    this.save();
  }

  setComment(id: string, comment: string): void {
    const n = this.nodes.get(id);
    if (!n) return;
    n.comment = comment;
    this.save();
  }

  setFolderColor(id: string, color: string): void {
    const n = this.nodes.get(id);
    if (!n || n.type !== "folder") return;
    n.color = color;
    this.save();
  }

  delete(id: string, onTrash?: (node: FSNode) => void): void {
    const node = this.nodes.get(id);
    if (!node) return;
    if (node.locked) return; // locked files can't be deleted
    this.getChildren(id).forEach(c => this.delete(c.id, onTrash));
    onTrash?.(node);
    this.nodes.delete(id);
    this.save();
  }

  permanentDelete(id: string): void {
    this.getChildren(id).forEach(c => this.permanentDelete(c.id));
    this.nodes.delete(id);
    this.save();
  }

  duplicate(id: string): FSNode | null {
    const orig = this.nodes.get(id);
    if (!orig) return null;
    const dot  = orig.name.lastIndexOf(".");
    const node: FSNode = {
      ...orig, id: this.uid(),
      name: dot === -1 ? orig.name + " copy" : orig.name.slice(0, dot) + " copy" + orig.name.slice(dot),
      createdAt: Date.now(), modifiedAt: Date.now(),
    };
    this.nodes.set(node.id, node);
    this.save();
    return node;
  }

  // ── Clipboard ──────────────────────────────────────────────

  copy(ids: string[]): void {
    this.clipboard = { nodes: ids.map(id => this.nodes.get(id)!).filter(Boolean), action: "copy" };
  }

  cut(ids: string[]): void {
    this.clipboard = { nodes: ids.map(id => this.nodes.get(id)!).filter(Boolean), action: "cut" };
  }

  paste(targetParentId: string | null): FSNode[] {
    if (!this.clipboard) return [];
    const pasted: FSNode[] = [];

    for (const src of this.clipboard.nodes) {
      const node: FSNode = {
        ...src, id: this.uid(), parentId: targetParentId,
        createdAt: Date.now(), modifiedAt: Date.now(),
      };
      if (this.clipboard.action === "copy") {
        const dot = node.name.lastIndexOf(".");
        node.name = dot === -1 ? node.name + " copy" : node.name.slice(0, dot) + " copy" + node.name.slice(dot);
      }
      this.nodes.set(node.id, node);
      pasted.push(node);
    }

    if (this.clipboard.action === "cut") {
      this.clipboard.nodes.forEach(n => this.nodes.delete(n.id));
      this.clipboard = null;
    }

    this.save();
    return pasted;
  }

  // ── Utilities ──────────────────────────────────────────────

  formatSize(bytes: number | undefined): string {
    if (!bytes) return "--";
    if (bytes < 1024)            return `${bytes} B`;
    if (bytes < 1_048_576)       return `${(bytes/1024).toFixed(1)} KB`;
    if (bytes < 1_073_741_824)   return `${(bytes/1_048_576).toFixed(1)} MB`;
    return `${(bytes/1_073_741_824).toFixed(2)} GB`;
  }

  totalSize(ids: string[]): number {
    return ids.reduce((sum, id) => sum + (this.nodes.get(id)?.size ?? 0), 0);
  }

  canPreview(node: FSNode): boolean {
    return ["image","heic","text","code","markdown","json","csv","xml","html","music","video","gif_anim"].includes(node.type);
  }

  canEdit(node: FSNode): boolean {
    return ["text","code","markdown","json","csv","xml","html"].includes(node.type);
  }

  private uid(): string {
    return "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }
}
