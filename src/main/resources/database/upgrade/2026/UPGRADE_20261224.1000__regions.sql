-- Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
-- Licensed under the Apache License, Version 2.0 (the "License").

ALTER TABLE regions
  ADD COLUMN IF NOT EXISTS enabled BOOLEAN DEFAULT true;

ALTER TABLE web_searches
  ADD COLUMN IF NOT EXISTS region BIGINT REFERENCES regions(region_id);
