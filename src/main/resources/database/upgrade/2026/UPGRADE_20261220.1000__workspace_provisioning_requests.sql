-- Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
-- Licensed under the Apache License, Version 2.0 (the "License").

-- Add site.public property if it doesn't exist
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type)
SELECT 20, 'Is public?', 'site.public', 'true', 'boolean'
WHERE NOT EXISTS (SELECT 1 FROM site_properties WHERE property_name = 'site.public');

-- Create workspace_provisioning_requests table and related indexes
CREATE TABLE IF NOT EXISTS workspace_provisioning_requests (
  workspace_provisioning_request_id BIGSERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  workspace_unique_id VARCHAR(63) NOT NULL,
  description TEXT NOT NULL,
  department VARCHAR(255),
  requested_by BIGINT NOT NULL REFERENCES users(user_id),
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  workspace_id BIGINT REFERENCES workspaces(workspace_id),
  reviewed_by BIGINT REFERENCES users(user_id),
  created TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed TIMESTAMP(3),
  CONSTRAINT workspace_provisioning_requests_status_check CHECK (status IN ('pending', 'approved', 'rejected'))
);

CREATE UNIQUE INDEX IF NOT EXISTS workspace_provisioning_requests_pending_unique_id_idx
  ON workspace_provisioning_requests (workspace_unique_id) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS workspace_provisioning_requests_requested_by_idx ON workspace_provisioning_requests (requested_by, created DESC);

-- Grant default access to workspace owners
INSERT INTO workspace_access_grants (workspace_id, user_id, active, roles, groups)
SELECT workspace_id, owner, TRUE, '["community-manager","content-manager","data-manager"]'::JSONB, '[]'::JSONB
FROM workspaces
WHERE owner IS NOT NULL
ON CONFLICT (workspace_id, user_id) DO UPDATE SET active = TRUE;
