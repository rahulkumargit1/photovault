-- PhotoVault Database Schema
-- Migration 001: Initial tables

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- USERS
-- ============================================
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name          VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- ============================================
-- ALBUMS
-- ============================================
CREATE TABLE IF NOT EXISTS albums (
  id             SERIAL PRIMARY KEY,
  user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name           VARCHAR(255) NOT NULL,
  description    TEXT,
  cover_photo_id UUID,
  created_at     TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  photo_count    INTEGER DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_albums_user ON albums(user_id);

-- ============================================
-- PHOTOS
-- ============================================
CREATE TABLE IF NOT EXISTS photos (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  filename        VARCHAR(500) NOT NULL,
  original_key    VARCHAR(500) NOT NULL,
  thumb_key       VARCHAR(500),
  web_key         VARCHAR(500),
  title           VARCHAR(500),
  description     TEXT,
  taken_at        TIMESTAMP WITH TIME ZONE,
  uploaded_at     TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  size_bytes      BIGINT,
  width           INTEGER,
  height          INTEGER,
  camera_make     VARCHAR(255),
  camera_model    VARCHAR(255),
  lens            VARCHAR(255),
  focal_length    VARCHAR(50),
  iso             INTEGER,
  aperture        VARCHAR(50),
  shutter_speed   VARCHAR(50),
  gps_lat         DOUBLE PRECISION,
  gps_lng         DOUBLE PRECISION,
  album_id        INTEGER REFERENCES albums(id) ON DELETE SET NULL,
  aesthetic_score REAL DEFAULT 0,
  is_processed    BOOLEAN DEFAULT FALSE,
  is_flagged      BOOLEAN DEFAULT FALSE,
  face_count      INTEGER DEFAULT 0,
  dominant_color  VARCHAR(7)
);

CREATE INDEX IF NOT EXISTS idx_photos_user       ON photos(user_id);
CREATE INDEX IF NOT EXISTS idx_photos_album      ON photos(album_id);
CREATE INDEX IF NOT EXISTS idx_photos_uploaded    ON photos(uploaded_at DESC);
CREATE INDEX IF NOT EXISTS idx_photos_processed   ON photos(is_processed);
CREATE INDEX IF NOT EXISTS idx_photos_title       ON photos USING gin(to_tsvector('english', COALESCE(title, '')));

-- ============================================
-- FACES
-- ============================================
CREATE TABLE IF NOT EXISTS faces (
  id                  SERIAL PRIMARY KEY,
  photo_id            UUID NOT NULL REFERENCES photos(id) ON DELETE CASCADE,
  rekognition_face_id VARCHAR(255),
  collection_id       VARCHAR(255),
  person_name         VARCHAR(255),
  bounding_box        JSONB,
  confidence          REAL,
  emotions            JSONB,
  age_range           JSONB,
  gender              VARCHAR(50),
  smile_confidence    REAL,
  eyes_open           BOOLEAN
);

CREATE INDEX IF NOT EXISTS idx_faces_photo      ON faces(photo_id);
CREATE INDEX IF NOT EXISTS idx_faces_person     ON faces(person_name);
CREATE INDEX IF NOT EXISTS idx_faces_rek_id     ON faces(rekognition_face_id);

-- ============================================
-- TAGS
-- ============================================
CREATE TABLE IF NOT EXISTS tags (
  id          SERIAL PRIMARY KEY,
  photo_id    UUID NOT NULL REFERENCES photos(id) ON DELETE CASCADE,
  label       VARCHAR(255) NOT NULL,
  confidence  REAL,
  source      VARCHAR(50) DEFAULT 'rekognition',
  category    VARCHAR(100)
);

CREATE INDEX IF NOT EXISTS idx_tags_photo    ON tags(photo_id);
CREATE INDEX IF NOT EXISTS idx_tags_label    ON tags(label);
CREATE INDEX IF NOT EXISTS idx_tags_source   ON tags(source);

-- ============================================
-- SHARE LINKS
-- ============================================
CREATE TABLE IF NOT EXISTS share_links (
  id            SERIAL PRIMARY KEY,
  photo_id      UUID REFERENCES photos(id) ON DELETE CASCADE,
  album_id      INTEGER REFERENCES albums(id) ON DELETE CASCADE,
  token         VARCHAR(64) UNIQUE NOT NULL,
  password_hash VARCHAR(255),
  expires_at    TIMESTAMP WITH TIME ZONE,
  view_count    INTEGER DEFAULT 0,
  created_at    TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  is_active     BOOLEAN DEFAULT TRUE,
  allow_download BOOLEAN DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_share_token ON share_links(token);

-- ============================================
-- JOBS
-- ============================================
CREATE TABLE IF NOT EXISTS jobs (
  id            SERIAL PRIMARY KEY,
  photo_id      UUID NOT NULL REFERENCES photos(id) ON DELETE CASCADE,
  job_type      VARCHAR(100) NOT NULL,
  status        VARCHAR(50) DEFAULT 'pending',
  error         TEXT,
  created_at    TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at  TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_jobs_photo   ON jobs(photo_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status  ON jobs(status);

-- Add foreign key for album cover after photos table exists
ALTER TABLE albums 
  DROP CONSTRAINT IF EXISTS fk_albums_cover_photo;
ALTER TABLE albums 
  ADD CONSTRAINT fk_albums_cover_photo 
  FOREIGN KEY (cover_photo_id) REFERENCES photos(id) ON DELETE SET NULL;
