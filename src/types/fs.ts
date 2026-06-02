// ─────────────────────────────────────────────────────────────
//  types/fs.ts  (v3 — expanded)
//  Every shared type lives here. Components only import from
//  this file — never from each other — so refactoring is easy.
// ─────────────────────────────────────────────────────────────

export type FileType =
  // Containers
  | "folder"
  // Images
  | "image" | "raw" | "heic" | "psd" | "ai" | "sketch"
  // Text / code
  | "text" | "code" | "markdown" | "json" | "csv"
  // Documents
  | "pdf" | "doc" | "xls" | "ppt"
  | "pages" | "numbers" | "keynote" | "epub" | "rtf"
  // Media
  | "music" | "video" | "gif_anim"
  // Archives
  | "archive"
  // macOS / system
  | "dmg" | "app" | "pkg" | "font" | "ipsw"
  // Web / data
  | "html" | "xml" | "db" | "iso"
  // 3D / design
  | "model3d" | "figma"
  // Executable / scripts
  | "script" | "binary"
  // Fallback
  | "unknown";

export type ViewMode  = "icons" | "list" | "columns" | "gallery";
export type SortField = "name"  | "size" | "modified" | "kind" | "created";
export type SortDir   = "asc"   | "desc";

export type TagColor =
  | "red" | "orange" | "yellow" | "green"
  | "blue" | "purple" | "grey";

export interface Tag {
  id:    string;
  label: string;
  color: TagColor;
}

// A single node in the virtual filesystem — file or folder
export interface FSNode {
  id:         string;
  parentId:   string | null;
  name:       string;
  type:       FileType;
  size:       number;        // bytes (0 for folders)
  createdAt:  number;        // Unix ms
  modifiedAt: number;        // Unix ms

  // Type-specific payloads
  content?:   string;        // text / code / markdown / csv
  dataUrl?:   string;        // images, fonts (base64)
  audioUrl?:  string;        // music
  videoUrl?:  string;        // video

  // Metadata
  iCloudSync?: boolean;
  color?:      string;       // folder accent tint
  tagIds?:     string[];     // references Tag.id
  starred?:    boolean;
  locked?:     boolean;
  hidden?:     boolean;
  comment?:    string;       // "Spotlight comment"

  // Image-specific
  width?:      number;
  height?:     number;

  // Music-specific
  artist?:     string;
  album?:      string;
  duration?:   number;       // seconds
}

// Clipboard entry — cut/copy
export interface ClipboardEntry {
  nodes:  FSNode[];
  action: "copy" | "cut";
}

// Trash bin entry
export interface TrashEntry extends FSNode {
  deletedAt:        number;
  originalParentId: string | null;
}

// Sidebar location descriptor
export interface SidebarLocation {
  id:       string;
  label:    string;
  icon:     string;
  fsId:     string | null;
  virtual?: "icloud" | "recents" | "home" | "trash" | "tags";
  tagId?:   string;
}

// Sort state
export interface SortState {
  field: SortField;
  dir:   SortDir;
}
