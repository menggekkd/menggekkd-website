-- Canonical D1 bootstrap schema. The same SQL is versioned as
-- worker/migrations/0001_initial.sql for repeatable local/remote setup.

-- Image Hosting v2: Nested folders + multi-folder membership

CREATE TABLE folders (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  parent_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (parent_id) REFERENCES folders(id) ON DELETE CASCADE
);

CREATE TABLE images (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  r2_key TEXT NOT NULL,
  url TEXT NOT NULL,
  size INTEGER NOT NULL DEFAULT 0,
  width INTEGER,
  height INTEGER,
  aspect_ratio REAL,
  tags TEXT DEFAULT '[]',
  alt_en TEXT DEFAULT '',
  alt_zh TEXT DEFAULT '',
  desc_en TEXT DEFAULT '',
  desc_zh TEXT DEFAULT '',
  uploaded_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE image_folders (
  image_id TEXT NOT NULL,
  folder_name TEXT NOT NULL,
  PRIMARY KEY (image_id, folder_name),
  FOREIGN KEY (image_id) REFERENCES images(id) ON DELETE CASCADE
);

CREATE INDEX idx_if_image ON image_folders(image_id);
CREATE INDEX idx_if_folder ON image_folders(folder_name);
CREATE INDEX idx_images_uploaded ON images(uploaded_at DESC);
CREATE INDEX idx_folders_parent ON folders(parent_id);

-- Document Pages: D1-backed with KV as hot cache

CREATE TABLE documents (
  slug TEXT PRIMARY KEY,
  meta TEXT NOT NULL DEFAULT '{}',
  content_en TEXT NOT NULL DEFAULT '',
  content_zh TEXT NOT NULL DEFAULT '',
  section TEXT NOT NULL DEFAULT 'docs',
  visibility TEXT NOT NULL DEFAULT 'public',
  seo_enabled INTEGER NOT NULL DEFAULT 1,
  seo_title_en TEXT DEFAULT '',
  seo_title_zh TEXT DEFAULT '',
  seo_desc_en TEXT DEFAULT '',
  seo_desc_zh TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_docs_updated ON documents(updated_at DESC);

-- Document file system: nested folders like Image Hosting

CREATE TABLE doc_folders (
  id TEXT PRIMARY KEY,
  section TEXT NOT NULL,
  name TEXT NOT NULL,
  parent_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE document_folders (
  doc_slug TEXT NOT NULL,
  folder_id TEXT NOT NULL,
  PRIMARY KEY (doc_slug, folder_id),
  FOREIGN KEY (folder_id) REFERENCES doc_folders(id) ON DELETE CASCADE
);

CREATE INDEX idx_df_folder ON document_folders(folder_id);
CREATE INDEX idx_df_parent ON doc_folders(parent_id);
CREATE INDEX idx_df_section ON doc_folders(section);
