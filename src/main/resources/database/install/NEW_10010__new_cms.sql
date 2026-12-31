-- Copyright 2022 SimIS Inc. (https://www.simiscms.com), Licensed under the Apache License, Version 2.0 (the "License").
-- Content Management System

CREATE TABLE themes (
  theme_id BIGSERIAL PRIMARY KEY,
  name VARCHAR(255) UNIQUE NOT NULL,
  entries JSONB,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE web_containers (
  container_id BIGSERIAL PRIMARY KEY,
  container_name VARCHAR(100) UNIQUE NOT NULL,
  label VARCHAR(100),
  image_path VARCHAR(150),
  draft BOOLEAN DEFAULT false,
  container_xml TEXT NOT NULL,
  draft_xml TEXT
);
CREATE INDEX web_containers_nm_idx ON web_containers(container_name);

CREATE TABLE menu_tabs (
  menu_tab_id BIGSERIAL PRIMARY KEY,
  tab_order INTEGER DEFAULT 100,
  name VARCHAR(255) NOT NULL,
  link VARCHAR(255),
  page_title VARCHAR(255),
  page_keywords VARCHAR(255),
  page_description VARCHAR(255),
  draft BOOLEAN DEFAULT false,
  enabled BOOLEAN DEFAULT true,
  comments TEXT,
  icon VARCHAR(20),
  roles JSONB,
  groups JSONB
);
CREATE INDEX menu_tabs_order_idx ON menu_tabs(tab_order);
CREATE INDEX menu_tabs_active_idx ON menu_tabs(draft, enabled);

INSERT INTO menu_tabs (tab_order, name, link) VALUES (1, 'Home', '/');
-- INSERT INTO menu_tabs (tab_order, name, link) VALUES (2, 'About Us', '/about');
-- INSERT INTO menu_tabs (tab_order, name, link) VALUES (3, 'Calendar', '/calendar');
-- INSERT INTO menu_tabs (tab_order, name, link) VALUES (4, 'Community', '/community');
-- INSERT INTO menu_tabs (tab_order, name, link) VALUES (5, 'Directories', '/directories');


CREATE TABLE menu_items (
  menu_item_id BIGSERIAL PRIMARY KEY,
  menu_tab_id BIGINT REFERENCES menu_tabs(menu_tab_id),
  item_order INTEGER DEFAULT 100,
  name VARCHAR(255),
  link VARCHAR(255),
  page_title VARCHAR(255),
  page_keywords VARCHAR(255),
  page_description VARCHAR(255),
  draft BOOLEAN DEFAULT false,
  enabled BOOLEAN DEFAULT true,
  comments TEXT,
  roles JSONB,
  groups JSONB,
  icon VARCHAR(20)
);
CREATE INDEX menu_items_ord_idx ON menu_items(item_order);
CREATE INDEX menu_items_act_idx ON menu_items(draft, enabled);
CREATE INDEX menu_items_tab_idx ON menu_items(menu_tab_id);

CREATE TABLE web_page_templates (
  template_id BIGSERIAL PRIMARY KEY,
  template_order INTEGER DEFAULT 10,
  name VARCHAR(100) NOT NULL,
  image_path VARCHAR(150) NOT NULL,
  page_xml TEXT NOT NULL,
  description TEXT,
  rules JSONB,
  css TEXT,
  category VARCHAR(100)
);


/* consider file-based templates like emails)
CREATE TABLE email_templates (
  template_id BIGSERIAL PRIMARY KEY,
  template_order INTEGER DEFAULT 10,
  template_name VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  comments VARCHAR(255),
  subject VARCHAR(200),
  html_content TEXT,
  text_content TEXT
);

INSERT INTO email_templates (template_name, name, subject, html_content, text_content)
  VALUES (
  'new.user.email.validation',
  'Validation email for new users',
  '${siteName} - Please confirm your email address',
  '',
  '');
*/


CREATE TABLE web_pages (
  web_page_id BIGSERIAL PRIMARY KEY,
  link VARCHAR(255) UNIQUE NOT NULL,
  redirect_url VARCHAR(512),
  page_title VARCHAR(255),
  page_keywords VARCHAR(255),
  page_description VARCHAR(255),
  draft BOOLEAN DEFAULT false,
  enabled BOOLEAN DEFAULT true,
  created_by BIGINT REFERENCES users(user_id),
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified_by BIGINT REFERENCES users(user_id),
  template VARCHAR(255),
  page_xml TEXT,
  comments TEXT,
  draft_page_xml TEXT,
  page_image_url VARCHAR(512),
  searchable BOOLEAN DEFAULT true,
  show_in_sitemap BOOLEAN DEFAULT true,
  has_redirect BOOLEAN DEFAULT false,
  sitemap_priority NUMERIC(2,1) DEFAULT 0.5,
  sitemap_changefreq VARCHAR(20),
  tags JSONB,
  page_text TEXT,
  tsv TSVECTOR,
  submitted_by BIGINT REFERENCES users(user_id),
  approved_by BIGINT REFERENCES users(user_id),
  publish_at TIMESTAMP(3),
  expires_at TIMESTAMP(3),
  locale VARCHAR(35) NOT NULL DEFAULT 'en',
  roles JSONB,
  groups JSONB
);
CREATE INDEX web_pages_link_idx ON web_pages(link);
CREATE INDEX web_pages_search_idx ON web_pages(searchable);
CREATE INDEX web_pages_draft_idx ON web_pages(draft);
CREATE INDEX web_pages_enabled_idx ON web_pages(enabled);
CREATE INDEX web_pages_sitemap_idx ON web_pages(show_in_sitemap);
CREATE INDEX web_pages_redirect_idx ON web_pages(has_redirect);
CREATE INDEX web_pages_tags_idx ON web_pages USING gin(tags);
CREATE INDEX web_pages_tsv_idx ON web_pages USING gin(tsv);
-- CREATE INDEX web_pages_bm25_idx ON web_pages USING bm25 (page_text) WITH (text_config = 'english');

CREATE TEXT SEARCH DICTIONARY web_page_stem (
    TEMPLATE = snowball,
    Language = english
);
CREATE TEXT SEARCH CONFIGURATION web_page_stem (copy = english);
ALTER TEXT SEARCH CONFIGURATION web_page_stem
   ALTER MAPPING FOR asciihword, asciiword, hword, hword_asciipart, hword_part, word
   WITH web_page_stem;

CREATE OR REPLACE FUNCTION web_page_tsv_trigger() RETURNS trigger AS $$
begin
  new.tsv :=
    setweight(to_tsvector('web_page_stem', coalesce(new.page_title,'')), 'A') ||
    setweight(to_tsvector('web_page_stem', coalesce(new.page_keywords,'')), 'B') ||
    setweight(to_tsvector('web_page_stem', coalesce(new.page_description,'')), 'C') ||
    setweight(to_tsvector('web_page_stem', coalesce(new.page_text,'')), 'D');
  return new;
end
$$ LANGUAGE plpgsql;

CREATE TRIGGER tsvectorupdate BEFORE INSERT OR UPDATE
ON web_pages FOR EACH ROW EXECUTE PROCEDURE web_page_tsv_trigger();

CREATE TABLE web_page_hierarchy (
  page_hierarchy_id BIGSERIAL PRIMARY KEY,
  web_page_id BIGINT UNIQUE NOT NULL REFERENCES web_pages(web_page_id) ON DELETE CASCADE,
  parent_page_id BIGINT REFERENCES web_pages(web_page_id) ON DELETE SET NULL,
  sort_order INTEGER DEFAULT 100 NOT NULL,
  depth INTEGER DEFAULT 0 NOT NULL,
  path TEXT DEFAULT '/' NOT NULL,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX web_page_hierarchy_parent_idx ON web_page_hierarchy(parent_page_id, sort_order);
CREATE INDEX web_page_hierarchy_path_idx ON web_page_hierarchy(path);
CREATE INDEX web_page_hierarchy_depth_idx ON web_page_hierarchy(depth);

CREATE TABLE web_page_versions (
  version_id BIGSERIAL PRIMARY KEY,
  web_page_id BIGINT REFERENCES web_pages(web_page_id) NOT NULL,
  page_xml TEXT,
  created_by BIGINT REFERENCES users(user_id) NOT NULL,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  notes TEXT
);
CREATE INDEX web_page_ver_pg_idx ON web_page_versions(web_page_id);
CREATE INDEX web_page_ver_creat_idx ON web_page_versions(created);

CREATE TABLE content (
  content_id BIGSERIAL PRIMARY KEY,
  content_unique_id VARCHAR(255) UNIQUE,
  content TEXT,
  created_by BIGINT REFERENCES users(user_id),
  modified_by BIGINT REFERENCES users(user_id),
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  draft_content TEXT,
  content_text TEXT,
  tsv TSVECTOR,
  tags JSONB,
  content_format INTEGER NOT NULL DEFAULT 0,
  draft_content_format INTEGER NOT NULL DEFAULT 0,
  submitted_by BIGINT REFERENCES users(user_id),
  approved_by BIGINT REFERENCES users(user_id),
  locale VARCHAR(35) NOT NULL DEFAULT 'en'
);
CREATE INDEX content_uni_idx ON content(content_unique_id);
CREATE INDEX content_tsv_idx ON content USING gin(tsv);
CREATE INDEX content_tags_idx ON content USING gin(tags);

CREATE TEXT SEARCH DICTIONARY content_stem (
    TEMPLATE = snowball,
    Language = english
);
CREATE TEXT SEARCH CONFIGURATION content_stem (copy = english);
ALTER TEXT SEARCH CONFIGURATION content_stem
   ALTER MAPPING FOR asciihword, asciiword, hword, hword_asciipart, hword_part, word
   WITH content_stem;

CREATE OR REPLACE FUNCTION content_tsv_trigger() RETURNS trigger AS $$
begin
  new.tsv :=
    setweight(to_tsvector('content_stem', new.content_text), 'A');
  return new;
end
$$ LANGUAGE plpgsql;

CREATE TRIGGER tsvectorupdate BEFORE INSERT OR UPDATE
ON content FOR EACH ROW EXECUTE PROCEDURE content_tsv_trigger();

-- INSERT INTO content (content_unique_id, content) VALUES ('setup-hello', 'Hello from the setup content database!');
-- INSERT INTO content (content_unique_id, content) VALUES ('login-hello', 'Hello from the Login Page''s Content Widget database!');
-- INSERT INTO content (content_unique_id, content) VALUES ('register-hello', 'Hello from the Register Page''s Content Widget database!');

CREATE TABLE content_versions (
  version_id BIGSERIAL PRIMARY KEY,
  content_id BIGINT REFERENCES content(content_id) NOT NULL,
  version_number INTEGER NOT NULL,
  content TEXT,
  created_by BIGINT REFERENCES users(user_id) NOT NULL,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  notes TEXT,
  CONSTRAINT content_ver_unique_num UNIQUE (content_id, version_number)
);
CREATE INDEX content_ver_cont_idx ON content_versions(content_id);
CREATE INDEX content_ver_creat_idx ON content_versions(created);
CREATE INDEX content_ver_num_idx ON content_versions(content_id, version_number);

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

CREATE TABLE images (
  image_id BIGSERIAL PRIMARY KEY,
  filename VARCHAR(255) NOT NULL,
  path VARCHAR(255) NOT NULL,
  created_by BIGINT REFERENCES users(user_id) NOT NULL,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  processed TIMESTAMP(3),
  file_length BIGINT DEFAULT 0,
  file_type VARCHAR(20),
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  processed_path VARCHAR(255),
  processed_file_length BIGINT DEFAULT 0,
  processed_file_type VARCHAR(20),
  processed_width INTEGER NOT NULL DEFAULT 0,
  processed_height INTEGER NOT NULL DEFAULT 0,
  web_path VARCHAR(50) NOT NULL,
  title VARCHAR(255),
  alt_text VARCHAR(500),
  description TEXT,
  version_number INTEGER DEFAULT 1,
  modified_by BIGINT REFERENCES users(user_id) NOT NULL,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  focal_point_x NUMERIC(5, 2),
  focal_point_y NUMERIC(5, 2),
  CONSTRAINT images_focal_point_x_range CHECK (focal_point_x IS NULL OR (focal_point_x >= 0 AND focal_point_x <= 100)),
  CONSTRAINT images_focal_point_y_range CHECK (focal_point_y IS NULL OR (focal_point_y >= 0 AND focal_point_y <= 100)),
  CONSTRAINT images_focal_point_pair CHECK ((focal_point_x IS NULL) = (focal_point_y IS NULL))
);
CREATE INDEX images_created_idx ON images(created);
CREATE INDEX images_web_path_idx ON images(web_path);
CREATE INDEX images_title_idx ON images(title);
CREATE INDEX images_filename_lower_idx ON images(LOWER(filename) text_pattern_ops);
CREATE INDEX images_title_lower_idx ON images(LOWER(title) text_pattern_ops);
CREATE INDEX images_alt_text_lower_idx ON images(LOWER(alt_text) text_pattern_ops);
CREATE INDEX images_description_lower_idx ON images(LOWER(description) text_pattern_ops);

-- Create image_versions table to track all versions of an image
CREATE TABLE image_versions (
  version_id BIGSERIAL PRIMARY KEY,
  image_id BIGINT REFERENCES images(image_id) NOT NULL,
  version_number INTEGER NOT NULL,
  filename VARCHAR(255) NOT NULL,
  path VARCHAR(255) NOT NULL,
  file_length BIGINT DEFAULT 0,
  file_type VARCHAR(20),
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  is_current BOOLEAN DEFAULT false,
  created_by BIGINT REFERENCES users(user_id) NOT NULL,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  notes TEXT,
  focal_point_x NUMERIC(5, 2),
  focal_point_y NUMERIC(5, 2),
  CONSTRAINT image_versions_focal_point_x_range CHECK (focal_point_x IS NULL OR (focal_point_x >= 0 AND focal_point_x <= 100)),
  CONSTRAINT image_versions_focal_point_y_range CHECK (focal_point_y IS NULL OR (focal_point_y >= 0 AND focal_point_y <= 100)),
  CONSTRAINT image_versions_focal_point_pair CHECK ((focal_point_x IS NULL) = (focal_point_y IS NULL))
);
CREATE INDEX image_versions_img_idx ON image_versions(image_id);
CREATE INDEX image_versions_current_idx ON image_versions(image_id, is_current);
CREATE INDEX image_versions_created_idx ON image_versions(created);

-- database-backed field configuration for FormWidget, as an alternative to
-- the XML <fields> preference. submissions are matched to a form by form_unique_id (a plain string), never by a foreign key to
-- form_definitions, so deleting a form definition never blocks on or orphans prior submissions.
CREATE TABLE form_definitions (
  form_definition_id BIGSERIAL PRIMARY KEY,
  unique_id VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  title VARCHAR(255),
  subtitle VARCHAR(255),
  button_name VARCHAR(100),
  success_title VARCHAR(255),
  success_message TEXT,
  email_to VARCHAR(512),
  use_captcha BOOLEAN DEFAULT FALSE,
  check_for_spam BOOLEAN DEFAULT TRUE,
  enabled BOOLEAN DEFAULT TRUE,
  show_privacy_notice BOOLEAN DEFAULT FALSE,
  send_confirmation_to_submitter BOOLEAN DEFAULT FALSE,
  notification_subject VARCHAR(255),
  confirmation_subject VARCHAR(255),
  confirmation_message TEXT,
  created_by BIGINT REFERENCES users(user_id),
  modified_by BIGINT REFERENCES users(user_id),
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX form_definitions_unique_id_idx ON form_definitions(unique_id);
CREATE INDEX form_definitions_enabled_idx ON form_definitions(enabled);

-- field_type is one of: text, email, textarea, select, checkbox, date -- validated in application code,
-- not a DB CHECK constraint (matching how this file leaves other small admin-defined enums, e.g.
-- form_submission_failures.reason, unconstrained at the DB level). options stores select/checkbox
-- choices using the same comma-separated "key=value,key2=value2" string the XML <field list="..."/>
-- preference already produces (see FormFieldCommand#parseFieldContent), so both configuration sources
-- share one options format.
CREATE TABLE form_fields (
  form_field_id BIGSERIAL PRIMARY KEY,
  form_definition_id BIGINT NOT NULL REFERENCES form_definitions(form_definition_id),
  field_order INTEGER DEFAULT 100,
  name VARCHAR(255) NOT NULL,
  label VARCHAR(255) NOT NULL,
  field_type VARCHAR(30) DEFAULT 'text',
  required BOOLEAN DEFAULT FALSE,
  placeholder VARCHAR(255),
  default_value VARCHAR(255),
  options TEXT,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX form_fields_form_definition_idx ON form_fields(form_definition_id);
CREATE INDEX form_fields_order_idx ON form_fields(field_order);

CREATE TABLE form_data (
  form_data_id BIGSERIAL PRIMARY KEY,
  form_unique_id VARCHAR(255),
  field_values JSONB,
  ip_address VARCHAR(200),
  created_by BIGINT REFERENCES users(user_id),
  modified_by BIGINT REFERENCES users(user_id),
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  claimed TIMESTAMP(3) DEFAULT NULL,
  claimed_by BIGINT REFERENCES users(user_id),
  dismissed TIMESTAMP(3) DEFAULT NULL,
  url VARCHAR(512),
  query_params VARCHAR(512),
  flagged_as_spam BOOLEAN DEFAULT FALSE,
  session_id VARCHAR(255),
  dismissed_by BIGINT REFERENCES users(user_id),
  processed TIMESTAMP(3) DEFAULT NULL,
  processed_by BIGINT REFERENCES users(user_id),
  processed_system VARCHAR(255)
);
CREATE INDEX form_data_created_idx ON form_data(created);
CREATE INDEX form_data_session_idx ON form_data(session_id);
CREATE INDEX form_data_claimed_idx ON form_data(claimed);
CREATE INDEX form_data_claimed_by_idx ON form_data(claimed_by);
CREATE INDEX form_data_dismissed_idx ON form_data(dismissed);
CREATE INDEX form_data_processed_idx ON form_data(processed);

CREATE TABLE form_submission_failures (
  failure_id BIGSERIAL PRIMARY KEY,
  form_unique_id VARCHAR(255),
  occurred TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
  reason VARCHAR(30) NOT NULL,
  ip_address VARCHAR(200),
  url VARCHAR(512)
);
CREATE INDEX form_sub_fail_form_idx ON form_submission_failures(form_unique_id);
CREATE INDEX form_sub_fail_occurred_idx ON form_submission_failures(occurred);
CREATE INDEX form_sub_fail_reason_idx ON form_submission_failures(reason);

CREATE TABLE performance_metrics (
    metric_id BIGSERIAL NOT NULL,
    request_type VARCHAR(10) NOT NULL,
    status_code INT NOT NULL DEFAULT 200,
    duration_ms BIGINT NOT NULL,
    metric_date TIMESTAMP NOT NULL DEFAULT now(),
    CONSTRAINT performance_metrics_pkey PRIMARY KEY (metric_id)
);

CREATE INDEX performance_metrics_type_date_idx ON performance_metrics(request_type, metric_date);
CREATE INDEX performance_metrics_date_idx ON performance_metrics(metric_date);

-- We want to know popular page_path
-- We want to know popular web_page_id
-- We want to know geolocation of ip_address
-- We want to know if this is a user or not
CREATE TABLE web_page_hits (
  hit_id BIGSERIAL PRIMARY KEY,
  method VARCHAR(6),
  page_path VARCHAR(255),
  web_page_id BIGINT,
  ip_address VARCHAR(200),
  hit_date TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  session_id VARCHAR(255),
  is_logged_in BOOLEAN DEFAULT FALSE
);

CREATE INDEX web_pg_hits_wpid_idx ON web_page_hits(web_page_id);
CREATE INDEX web_pg_hits_dt_idx ON web_page_hits(hit_date);
CREATE INDEX web_pg_hits_ss_idx ON web_page_hits(session_id);
-- CREATE INDEX web_page_hits_session_bot_idx ON web_page_hits(session_id, is_bot);
CREATE INDEX web_page_hits_page_path_idx ON web_page_hits(page_path);
CREATE INDEX web_page_hits_composite_analytics_idx ON web_page_hits(hit_date, page_path, session_id) INCLUDE (ip_address, method);
CREATE INDEX web_page_hits_hit_date_method_idx ON web_page_hits(hit_date, method);

CREATE TABLE web_page_hit_snapshots (
  snapshot_id BIGSERIAL PRIMARY KEY,
  snapshot_date TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  date_value VARCHAR(10) UNIQUE NOT NULL,
  unique_sessions BIGINT DEFAULT 0,
  web_page_hits BIGINT DEFAULT 0,
  content_hits BIGINT DEFAULT 0,
  item_hits BIGINT DEFAULT 0
--   file_hits BIGINT DEFAULT 0
);

CREATE INDEX web_pg_hit_snp_dt_idx ON web_page_hit_snapshots(snapshot_date);

CREATE TABLE web_searches (
  search_id BIGSERIAL PRIMARY KEY,
  page_path VARCHAR(255),
  query VARCHAR(255),
  ip_address VARCHAR(200),
  search_date TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  session_id VARCHAR(255),
  is_logged_in BOOLEAN DEFAULT FALSE,
  created_by BIGINT REFERENCES users(user_id),
  region BIGINT REFERENCES regions(region_id)
);

CREATE TABLE search_analytics (
  search_analytics_id BIGSERIAL PRIMARY KEY,
  query VARCHAR(255) NOT NULL,
  search_type VARCHAR(50) NOT NULL,
  result_count INTEGER NOT NULL DEFAULT 0,
  page_path VARCHAR(255),
  facet_key VARCHAR(100),
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX search_analytics_created_idx ON search_analytics(created);
CREATE INDEX search_analytics_query_idx ON search_analytics(query);


--
-- CREATE TABLE content_hits (
--   hit_id BIGSERIAL PRIMARY KEY,
--   content_id BIGINT,
--   ip_address VARCHAR(200),
--   hit_date TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
--   is_logged_in BOOLEAN DEFAULT FALSE,
--   is_rest BOOLEAN DEFAULT FALSE
-- );
--
-- CREATE TABLE item_hits (
--   hit_id BIGSERIAL PRIMARY KEY,
--   item_id BIGINT,
--   ip_address VARCHAR(200),
--   hit_date TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
--   is_logged_in BOOLEAN DEFAULT FALSE,
--   is_rest BOOLEAN DEFAULT FALSE
-- );

CREATE TABLE table_of_contents (
  toc_id BIGSERIAL PRIMARY KEY,
  toc_unique_id VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  entries JSONB,
  created_by BIGINT REFERENCES users(user_id) NOT NULL,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified_by BIGINT REFERENCES users(user_id) NOT NULL,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX table_con_uniq_id_idx ON table_of_contents(toc_unique_id);

-- Blogs (Blog, Press Releases, News, etc.)
CREATE TABLE blogs (
  blog_id BIGSERIAL PRIMARY KEY,
  blog_unique_id VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  created_by BIGINT REFERENCES users(user_id) NOT NULL,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified_by BIGINT REFERENCES users(user_id) NOT NULL,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  enabled BOOLEAN DEFAULT true
);
CREATE INDEX blogs_unique_id_idx ON blogs(blog_unique_id);

CREATE TABLE lookup_blog_post_tags (
  tag_id BIGSERIAL PRIMARY KEY,
  blog_id BIGINT REFERENCES blogs(blog_id) NOT NULL,
  tag_unique_id VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  created_by BIGINT REFERENCES users(user_id) NOT NULL,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX lookup_bl_po_tag_uidx ON lookup_blog_post_tags (blog_id, tag_unique_id);

CREATE TABLE blog_posts (
  post_id BIGSERIAL PRIMARY KEY,
  blog_id BIGINT REFERENCES blogs(blog_id) NOT NULL,
  post_unique_id VARCHAR(255) NOT NULL,
  title VARCHAR(255) NOT NULL,
  body TEXT,
  summary TEXT,
  created_by BIGINT REFERENCES users(user_id) NOT NULL,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified_by BIGINT REFERENCES users(user_id) NOT NULL,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  published TIMESTAMP(3) DEFAULT NULL,
  archived TIMESTAMP(3) DEFAULT NULL,
  start_date TIMESTAMP(3) DEFAULT NULL,
  end_date TIMESTAMP(3) DEFAULT NULL,
  latitude FLOAT DEFAULT 0,
  longitude FLOAT DEFAULT 0,
  location_name VARCHAR(255),
  street VARCHAR(100),
  address_line_2 VARCHAR(100),
  address_line_3 VARCHAR(100),
  city VARCHAR(100),
  state VARCHAR(100),
  country VARCHAR(100),
  postal_code VARCHAR(100),
  county VARCHAR(100),
  geom geometry(Point,4326),
  tsv TSVECTOR,
  image_url VARCHAR(512),
  video_url VARCHAR(512),
  video_embed VARCHAR(512),
  script_embed VARCHAR(512),
  tags_list VARCHAR(255),
  keywords VARCHAR(255),
  body_text TEXT,
  source_url VARCHAR(512),
  submitted_by BIGINT REFERENCES users(user_id),
  approved_by BIGINT REFERENCES users(user_id),
  locale VARCHAR(35) NOT NULL DEFAULT 'en'
);
CREATE UNIQUE INDEX blog_posts_unique_idx ON blog_posts(blog_id, post_unique_id);
CREATE INDEX blog_posts_geom_gix ON blog_posts USING GIST (geom);
CREATE INDEX blog_posts_tsv_idx ON blog_posts USING gin(tsv);
CREATE INDEX blog_posts_pub_idx ON blog_posts(published);
CREATE INDEX blog_posts_start_idx ON blog_posts(start_date);
CREATE INDEX blog_posts_end_idx ON blog_posts(end_date);

CREATE OR REPLACE FUNCTION blog_posts_tsv_trigger() RETURNS trigger AS $$
begin
  new.tsv :=
    setweight(to_tsvector('title_stem', new.title), 'A') ||
    setweight(to_tsvector(coalesce(new.keywords,'')), 'B') ||
    setweight(to_tsvector('title_stem', coalesce(new.summary,'')), 'C') ||
    setweight(to_tsvector('title_stem', coalesce(new.body_text,'')), 'D');
  return new;
end
$$ LANGUAGE plpgsql;

CREATE TRIGGER tsvectorupdate BEFORE INSERT OR UPDATE
ON blog_posts FOR EACH ROW EXECUTE PROCEDURE blog_posts_tsv_trigger();


CREATE TABLE blog_post_tags (
  post_tag_id BIGSERIAL PRIMARY KEY,
  post_id BIGINT REFERENCES blog_posts(post_id),
  tag_id BIGINT REFERENCES lookup_blog_post_tags(tag_id)
);


-- Calendars (Events, Training, etc.)
CREATE TABLE calendars (
  calendar_id BIGSERIAL PRIMARY KEY,
  calendar_unique_id VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  color VARCHAR(7),
  created_by BIGINT REFERENCES users(user_id) NOT NULL,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified_by BIGINT REFERENCES users(user_id) NOT NULL,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  enabled BOOLEAN DEFAULT true,
  event_count INTEGER DEFAULT 0
);
CREATE TABLE calendar_events (
  event_id BIGSERIAL PRIMARY KEY,
  calendar_id BIGINT REFERENCES calendars(calendar_id) NOT NULL,
  event_unique_id VARCHAR(255) NOT NULL,
  title VARCHAR(255) NOT NULL,
  body TEXT,
  summary TEXT,
  created_by BIGINT REFERENCES users(user_id) NOT NULL,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified_by BIGINT REFERENCES users(user_id) NOT NULL,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  published TIMESTAMP(3) DEFAULT NULL,
  archived TIMESTAMP(3) DEFAULT NULL,
  all_day BOOLEAN DEFAULT false,
  start_date TIMESTAMP(3) NOT NULL,
  end_date TIMESTAMP(3) NOT NULL,
  details_url VARCHAR(512),
  sign_up_url VARCHAR(512),
  latitude FLOAT DEFAULT 0,
  longitude FLOAT DEFAULT 0,
  location_name VARCHAR(255),
  street VARCHAR(100),
  address_line_2 VARCHAR(100),
  address_line_3 VARCHAR(100),
  city VARCHAR(100),
  state VARCHAR(100),
  country VARCHAR(100),
  postal_code VARCHAR(100),
  county VARCHAR(100),
  geom geometry(Point,4326),
  tsv TSVECTOR,
  image_url VARCHAR(512),
  video_url VARCHAR(512),
  video_embed VARCHAR(512),
  script_embed VARCHAR(512),
  tags_list VARCHAR(255),
  organizer_name VARCHAR(255),
  organizer_url VARCHAR(255),
  performer_name VARCHAR(255),
  performer_url VARCHAR(255)
);
CREATE UNIQUE INDEX cal_events_unique_idx ON calendar_events(calendar_id, event_unique_id);
CREATE INDEX cal_events_geom_gix ON calendar_events USING GIST (geom);
CREATE INDEX cal_events_tsv_idx ON calendar_events USING gin(tsv);
CREATE INDEX cal_events_pub_idx ON calendar_events(published);
CREATE INDEX cal_events_start_idx ON calendar_events(start_date);
CREATE INDEX cal_events_end_idx ON calendar_events(end_date);

CREATE OR REPLACE FUNCTION cal_events_tsv_trigger() RETURNS trigger AS $$
begin
  new.tsv :=
    setweight(to_tsvector('title_stem', new.title), 'A') ||
    setweight(to_tsvector('title_stem', coalesce(new.summary,'')), 'B') ||
    setweight(to_tsvector('title_stem', coalesce(new.body,'')), 'D');
  return new;
end
$$ LANGUAGE plpgsql;

CREATE TRIGGER tsvectorupdate BEFORE INSERT OR UPDATE
ON calendar_events FOR EACH ROW EXECUTE PROCEDURE cal_events_tsv_trigger();

-- 2018/11/27 1530121196430-2.png or 99FFC992-1234-4CF9-B1F9-E5EF049D00C5.pdf
-- Version
-- Create a folder for all sorts of digital assets

CREATE TABLE folders (
  folder_id BIGSERIAL PRIMARY KEY,
  folder_unique_id VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) UNIQUE NOT NULL,
  summary TEXT,
  created_by BIGINT REFERENCES users(user_id) NOT NULL,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified_by BIGINT REFERENCES users(user_id) NOT NULL,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  file_count INTEGER NOT NULL DEFAULT 0,
  privacy_types VARCHAR(100),
  has_allowed_groups BOOLEAN DEFAULT FALSE,
  allows_guests BOOLEAN DEFAULT FALSE,
  guest_privacy_type INTEGER NOT NULL,
  enabled BOOLEAN DEFAULT true,
  has_categories BOOLEAN DEFAULT FALSE
);
CREATE INDEX folders_nm_idx ON folders(name);
CREATE INDEX folders_ag_idx ON folders(has_allowed_groups);
CREATE INDEX folders_agu_idx ON folders(allows_guests);

CREATE TABLE folder_groups (
  allowed_id BIGSERIAL PRIMARY KEY,
  folder_id BIGINT REFERENCES folders(folder_id) NOT NULL,
  group_id BIGINT REFERENCES groups(group_id) NOT NULL,
  privacy_type INTEGER NOT NULL,
  view_all BOOLEAN DEFAULT false,
  add_permission BOOLEAN DEFAULT false,
  edit_permission BOOLEAN DEFAULT false,
  delete_permission BOOLEAN DEFAULT false
);
CREATE INDEX fldr_group_fol_idx ON folder_groups(folder_id);
CREATE INDEX fldr_group_grp_idx ON folder_groups(group_id);
CREATE INDEX fldr_group_view_idx ON folder_groups(view_all);
CREATE INDEX fldr_group_add_idx ON folder_groups(add_permission);
CREATE INDEX fldr_group_edit_idx ON folder_groups(edit_permission);
CREATE INDEX fldr_group_delete_idx ON folder_groups(delete_permission);

CREATE TABLE folder_categories (
  category_id BIGSERIAL PRIMARY KEY,
  folder_id BIGINT REFERENCES folders(folder_id) NOT NULL,
  name VARCHAR(255) NOT NULL,
  enabled BOOLEAN DEFAULT true
);

CREATE TABLE sub_folders (
  sub_folder_id BIGSERIAL PRIMARY KEY,
  folder_id BIGINT REFERENCES folders(folder_id) NOT NULL,
  name VARCHAR(255) NOT NULL,
  summary TEXT,
  created_by BIGINT REFERENCES users(user_id) NOT NULL,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified_by BIGINT REFERENCES users(user_id) NOT NULL,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  start_date TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
  end_date TIMESTAMP(3) DEFAULT NULL,
  file_count INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX sub_folders_start_idx ON sub_folders(start_date);

CREATE TABLE files (
  file_id BIGSERIAL PRIMARY KEY,
  folder_id BIGINT REFERENCES folders(folder_id) NOT NULL,
  filename VARCHAR(255) NOT NULL,
  title VARCHAR(1000),
  barcode VARCHAR(1024),
  version VARCHAR(15),
  extension VARCHAR(15),
  path VARCHAR(255),
  file_length BIGINT DEFAULT 0,
  file_type VARCHAR(50),
  mime_type VARCHAR(100),
  file_hash VARCHAR(1024),
  width INTEGER,
  height INTEGER,
  summary TEXT,
  created_by BIGINT REFERENCES users(user_id) NOT NULL,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified_by BIGINT REFERENCES users(user_id) NOT NULL,
  processed TIMESTAMP(3) DEFAULT NULL,
  thumbnail_processed TIMESTAMP(3),
  processed_path VARCHAR(255),
  processed_file_length BIGINT DEFAULT 0,
  processed_file_type VARCHAR(100),
  processed_width INTEGER DEFAULT 0,
  processed_height INTEGER DEFAULT 0,
  expiration_date TIMESTAMP(3) DEFAULT NULL,
  privacy_type INTEGER NOT NULL,
  default_token VARCHAR(255),
  version_count INTEGER DEFAULT 0,
  download_count BIGINT DEFAULT 0,
  document_text TEXT,
  tsv TSVECTOR,
  sub_folder_id BIGINT REFERENCES sub_folders(sub_folder_id),
  category_id BIGINT REFERENCES folder_categories(category_id),
  web_path VARCHAR(50) NOT NULL,
  tags JSONB
);
CREATE INDEX files_tsv_idx ON files USING gin(tsv);
CREATE INDEX files_folder_id_idx ON files(folder_id);
CREATE INDEX files_created_idx ON files(created);
CREATE INDEX files_title_idx ON files(title);
CREATE INDEX files_sub_folder_idx ON files(sub_folder_id);
CREATE INDEX files_category_idx ON files(category_id);
CREATE INDEX files_web_path_idx ON files(web_path);
CREATE INDEX files_tags_idx ON files USING gin(tags);

CREATE TEXT SEARCH DICTIONARY file_stem (
    TEMPLATE = snowball,
    Language = english
);
CREATE TEXT SEARCH CONFIGURATION file_stem (copy = english);
ALTER TEXT SEARCH CONFIGURATION file_stem
   ALTER MAPPING FOR asciihword, asciiword, hword, hword_asciipart, hword_part, word
   WITH file_stem;

CREATE OR REPLACE FUNCTION files_tsv_trigger() RETURNS trigger AS $$
begin
  new.tsv :=
    setweight(to_tsvector('file_stem', new.filename), 'A') ||
    setweight(to_tsvector('file_stem', coalesce(new.title,'')), 'B') ||
    setweight(to_tsvector('file_stem', coalesce(new.summary,'')), 'C') ||
    setweight(to_tsvector('file_stem', coalesce(new.document_text,'')), 'D');
  return new;
end
$$ LANGUAGE plpgsql;

CREATE TRIGGER tsvectorupdate BEFORE INSERT OR UPDATE
ON files FOR EACH ROW EXECUTE PROCEDURE files_tsv_trigger();

CREATE TABLE file_versions (
  version_id BIGSERIAL PRIMARY KEY,
  file_id BIGINT REFERENCES files(file_id) NOT NULL,
  folder_id BIGINT REFERENCES folders(folder_id) NOT NULL,
  filename VARCHAR(255) NOT NULL,
  title VARCHAR(1000),
  version VARCHAR(15),
  extension VARCHAR(15),
  path VARCHAR(255),
  file_length BIGINT DEFAULT 0,
  file_type VARCHAR(50),
  mime_type VARCHAR(100),
  file_hash VARCHAR(1024),
  width INTEGER,
  height INTEGER,
  summary TEXT,
  created_by BIGINT REFERENCES users(user_id) NOT NULL,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  download_count BIGINT DEFAULT 0,
  sub_folder_id BIGINT REFERENCES sub_folders(sub_folder_id),
  category_id BIGINT REFERENCES folder_categories(category_id),
  web_path VARCHAR(50) NOT NULL
);
CREATE INDEX file_ver_file_id_idx ON file_versions(file_id);
CREATE INDEX file_ver_fold_id_idx ON file_versions(folder_id);
CREATE INDEX file_ver_created_idx ON file_versions(created);
CREATE INDEX file_ver_sub_fold_idx ON file_versions(sub_folder_id);
CREATE INDEX file_ver_web_path_idx ON file_versions(web_path);

CREATE TABLE file_downloads (
  id BIGSERIAL PRIMARY KEY,
  file_id BIGINT NOT NULL,
  version_id BIGINT,
  download_by BIGINT REFERENCES users(user_id),
  download_date TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  ip_address VARCHAR(200),
  session_id VARCHAR(255),
  is_logged_in BOOLEAN DEFAULT FALSE
);
CREATE INDEX file_downloads_fid_idx ON file_downloads(file_id);
CREATE INDEX file_downloads_dt_idx ON file_downloads(download_date);

CREATE TABLE file_download_snapshots (
  snapshot_id BIGSERIAL PRIMARY KEY,
  snapshot_date TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  date_value VARCHAR(10) NOT NULL,
  file_id BIGINT,
  downloads BIGINT DEFAULT 0
);
CREATE INDEX file_dl_snp_dt_idx ON file_download_snapshots(snapshot_date);
CREATE INDEX file_dl_snp_fid_idx ON file_download_snapshots(file_id);

-- Image Categories/Images
-- Video Categories/Videos

CREATE TABLE web_page_files (
  web_page_file_id BIGSERIAL PRIMARY KEY,
  web_page_id BIGINT REFERENCES web_pages(web_page_id),
  file_id BIGINT REFERENCES files(file_id),
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  created_by BIGINT REFERENCES users(user_id) NOT NULL
);
CREATE INDEX web_page_files_web_page_idx ON web_page_files(web_page_id);
CREATE INDEX web_page_files_file_idx ON web_page_files(file_id);

CREATE TABLE stylesheets (
  stylesheet_id BIGSERIAL PRIMARY KEY,
  web_page_id BIGINT REFERENCES web_pages(web_page_id),
  css TEXT,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX stylesheets_web_idx ON stylesheets(web_page_id);

-- Web Site Exports

CREATE TABLE site_exports (
  export_id BIGSERIAL PRIMARY KEY,
  export_date TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  export_by BIGINT REFERENCES users(user_id),
  export_path VARCHAR(255) NOT NULL,
  export_size BIGINT DEFAULT 0,
  notes TEXT
);
CREATE INDEX site_exports_dt_idx ON site_exports(export_date);

CREATE TABLE git_publish_settings (
  settings_id BIGSERIAL PRIMARY KEY,
  enabled BOOLEAN DEFAULT false,
  git_provider VARCHAR(50) NOT NULL,
  repository_url VARCHAR(500) NOT NULL,
  branch_name VARCHAR(255) DEFAULT 'main',
  base_branch VARCHAR(255) DEFAULT 'main',
  access_token TEXT,
  username VARCHAR(255),
  email VARCHAR(255),
  commit_message_template VARCHAR(500) DEFAULT 'Static site update: ${timestamp}',
  auto_create_pr BOOLEAN DEFAULT true,
  pr_title_template VARCHAR(255) DEFAULT 'Static site update: ${timestamp}',
  pr_description_template TEXT DEFAULT 'Automated static site export',
  target_directory VARCHAR(500) DEFAULT '/',
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  created_by BIGINT REFERENCES users(user_id),
  modified_by BIGINT REFERENCES users(user_id)
);
CREATE INDEX git_pub_sett_en_idx ON git_publish_settings(enabled);

