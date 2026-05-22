-- Image Hosting Schema for menggekkd-db (D1)
-- Run: npx wrangler d1 execute menggekkd-db --file=./schema.sql

-- Folders table
CREATE TABLE IF NOT EXISTS folders (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  parent_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (parent_id) REFERENCES folders(id) ON DELETE SET NULL
);

-- Images table — folder is a plain text field matching folders.name
CREATE TABLE IF NOT EXISTS images (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  r2_key TEXT NOT NULL,
  url TEXT NOT NULL,
  size INTEGER NOT NULL DEFAULT 0,
  width INTEGER,
  height INTEGER,
  aspect_ratio REAL,
  folder TEXT,
  tags TEXT DEFAULT '[]',
  alt_en TEXT DEFAULT '',
  alt_zh TEXT DEFAULT '',
  desc_en TEXT DEFAULT '',
  desc_zh TEXT DEFAULT '',
  uploaded_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_images_folder ON images(folder);
CREATE INDEX IF NOT EXISTS idx_images_uploaded ON images(uploaded_at DESC);
