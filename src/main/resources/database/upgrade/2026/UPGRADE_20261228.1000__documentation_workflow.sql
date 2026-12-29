-- Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
-- Licensed under the Apache License, Version 2.0 (the "License").

CREATE TABLE documentation_workflows (
  workflow_id BIGSERIAL PRIMARY KEY,
  element_type VARCHAR(100) NOT NULL,
  element_id BIGINT NOT NULL,
  title VARCHAR(500),
  stage VARCHAR(20) NOT NULL DEFAULT 'Draft',
  approved_date DATE,
  effective_date DATE,
  proposed_obsolescence_date DATE,
  obsolescence_approved BOOLEAN NOT NULL DEFAULT false,
  obsolete_date DATE,
  periodic_review_frequency INTEGER NOT NULL DEFAULT 36,
  days_before_periodic_review INTEGER NOT NULL DEFAULT 180,
  periodic_review_start_date DATE,
  next_periodic_review_date DATE,
  notifications_enabled BOOLEAN NOT NULL DEFAULT true,
  created_by BIGINT REFERENCES users(user_id),
  modified_by BIGINT REFERENCES users(user_id),
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT documentation_workflows_element_uidx UNIQUE (element_type, element_id),
  CONSTRAINT documentation_workflows_stage_check CHECK (stage IN ('Draft', 'Review', 'Approval', 'Issued', 'Effective', 'Obsolete')),
  CONSTRAINT documentation_workflows_frequency_check CHECK (periodic_review_frequency > 0),
  CONSTRAINT documentation_workflows_lead_time_check CHECK (days_before_periodic_review >= 0)
);
CREATE INDEX documentation_workflows_type_idx ON documentation_workflows(element_type);
CREATE INDEX documentation_workflows_stage_idx ON documentation_workflows(stage);
CREATE INDEX documentation_workflows_review_idx ON documentation_workflows(next_periodic_review_date, periodic_review_start_date);

CREATE TABLE documentation_workflow_history (
  history_id BIGSERIAL PRIMARY KEY,
  workflow_id BIGINT NOT NULL REFERENCES documentation_workflows(workflow_id) ON DELETE CASCADE,
  previous_stage VARCHAR(20),
  stage VARCHAR(20) NOT NULL,
  notes TEXT,
  created_by BIGINT REFERENCES users(user_id),
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX documentation_workflow_history_workflow_idx ON documentation_workflow_history(workflow_id, created DESC);

CREATE TABLE documentation_workflow_notifications (
  notification_id BIGSERIAL PRIMARY KEY,
  workflow_id BIGINT NOT NULL REFERENCES documentation_workflows(workflow_id) ON DELETE CASCADE,
  notification_type VARCHAR(50) NOT NULL,
  due_date DATE NOT NULL,
  notified_at TIMESTAMP(3),
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT documentation_workflow_notifications_uidx UNIQUE (workflow_id, notification_type, due_date)
);
CREATE INDEX documentation_workflow_notifications_due_idx ON documentation_workflow_notifications(notified_at, due_date);
