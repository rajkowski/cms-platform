-- Copyright 2026 Matt Rajkowski (https://github.com/rajkowski), Licensed under the Apache License, Version 2.0 (the "License").
-- Tracks the content hash last processed for each vector-search source

CREATE TABLE search_chunk_sources (
  web_page_id BIGINT REFERENCES web_pages(web_page_id) ON DELETE CASCADE,
  post_id BIGINT REFERENCES blog_posts(post_id) ON DELETE CASCADE,
  event_id BIGINT REFERENCES calendar_events(event_id) ON DELETE CASCADE,
  file_id BIGINT REFERENCES files(file_id) ON DELETE CASCADE,
  item_id BIGINT REFERENCES items(item_id) ON DELETE CASCADE,
  item_file_id BIGINT REFERENCES item_files(file_id) ON DELETE CASCADE,
  content_hash VARCHAR(32) NOT NULL,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
  CHECK (num_nonnulls(web_page_id, post_id, event_id, file_id, item_id, item_file_id) = 1)
);

CREATE UNIQUE INDEX search_chunk_sources_web_page_idx ON search_chunk_sources (web_page_id) WHERE web_page_id IS NOT NULL;
CREATE UNIQUE INDEX search_chunk_sources_post_idx ON search_chunk_sources (post_id) WHERE post_id IS NOT NULL;
CREATE UNIQUE INDEX search_chunk_sources_event_idx ON search_chunk_sources (event_id) WHERE event_id IS NOT NULL;
CREATE UNIQUE INDEX search_chunk_sources_file_idx ON search_chunk_sources (file_id) WHERE file_id IS NOT NULL;
CREATE UNIQUE INDEX search_chunk_sources_item_idx ON search_chunk_sources (item_id) WHERE item_id IS NOT NULL;
CREATE UNIQUE INDEX search_chunk_sources_item_file_idx ON search_chunk_sources (item_file_id) WHERE item_file_id IS NOT NULL;
