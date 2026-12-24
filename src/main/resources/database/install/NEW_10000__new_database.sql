-- Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
-- Copyright 2022 SimIS Inc. (https://www.simiscms.com)
-- Licensed under the Apache License, Version 2.0 (the "License").
-- Core Database

-- Have the admin create it
DO $$
BEGIN
    CREATE EXTENSION postgis;
EXCEPTION
    WHEN duplicate_object THEN
        RAISE NOTICE 'PostGIS extension already exists.';
    WHEN others THEN
        RAISE WARNING 'An error occurred: %', SQLERRM;
END $$;

DO $$
BEGIN
    CREATE EXTENSION vector;
EXCEPTION
    WHEN duplicate_object THEN
        RAISE NOTICE 'PG Vector extension already exists.';
    WHEN others THEN
        RAISE WARNING 'An error occurred: %', SQLERRM;
END $$;

CREATE TABLE database_version (
  version_id BIGSERIAL PRIMARY KEY,
  file VARCHAR(100) UNIQUE NOT NULL,
  version VARCHAR(100) NOT NULL,
  installed TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP
);

-- Site Properties

CREATE TABLE site_properties (
  property_id SERIAL PRIMARY KEY,
  property_order INTEGER DEFAULT 100,
  property_label VARCHAR(50),
  property_name VARCHAR(50) UNIQUE NOT NULL,
  property_value VARCHAR(255) NOT NULL,
  property_type VARCHAR(100)
);

-- System

INSERT INTO site_properties (property_label, property_name, property_value) VALUES ('SSL Required', 'system.ssl', 'true');
INSERT INTO site_properties (property_label, property_name, property_value) VALUES ('WWW Context', 'system.www.context', '');
INSERT INTO site_properties (property_label, property_name, property_value) VALUES ('Customizations path', 'system.customizations.filepath', '/opt/cms-platform/customization');
INSERT INTO site_properties (property_label, property_name, property_value) VALUES ('File server path', 'system.filepath', '/opt/cms-platform/files');
INSERT INTO site_properties (property_label, property_name, property_value) VALUES ('Configuration path', 'system.configpath', '/opt/cms-platform/config');
INSERT INTO site_properties (property_label, property_name, property_value) VALUES ('Static Site path', 'system.staticsite.filepath', '/opt/cms-platform/static-site');
INSERT INTO site_properties (property_label, property_name, property_value) VALUES ('Models Path', 'system.models.filepath', '/opt/cms-platform/models');

-- Site

INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (5, 'Name of the site', 'site.name', 'New Site');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (8, 'Site Url', 'site.url', '', 'url');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (11, 'Additional title keyword or brand name', 'site.name.keyword', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (12, 'Search engine description', 'site.description', 'A site for sharing information with others');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (14, 'Search engine keywords', 'site.keywords', 'community, groups, calendar');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (16, 'Site Open Graph Image', 'site.image', '', 'image');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (20, 'Is online?', 'site.online', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (20, 'Is public?', 'site.public', 'true', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (21, 'Is API enabled?', 'site.api', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (22, 'Is Sitemap.xml enabled?', 'site.sitemap.xml', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (23, 'Show cart?', 'site.cart', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (24, 'Allow registrations?', 'site.registrations', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (26, 'Show login?', 'site.login', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (29, 'Show announcement?', 'site.header', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (30, 'Text to display', 'site.header.line1', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (31, 'Optional title for link', 'site.header.link', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (32, 'Optional page to link to (/page)', 'site.header.page', '', 'web-page');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (50, 'Footer line 1', 'site.footer.line1', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (51, 'Footer line 2', 'site.footer.line2', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (60, 'Show privacy policy link?', 'site.privacy.policy', 'true', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (61, 'Show terms and conditions link?', 'site.terms.conditions', 'true', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (100, 'Default Timezone', 'site.timezone', 'America/New_York', 'timezone');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (145, 'Show global page hierarchy button?', 'site.pageChildren.overlay.enabled', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (147, 'Use regions?', 'site.regions.enabled', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (150, 'Show site confirmation?', 'site.confirmation', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (152, 'Confirmation line 1', 'site.confirmation.line1', 'To visit this site, you must be 21.');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (153, 'Confirmation line 2', 'site.confirmation.line2', 'Please confirm that you are 21 years of age or older.');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (155, 'Message when declined', 'site.confirmation.declined.text', 'Sorry, you must be 21 years of age or older to visit this site');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (160, 'Show subscribe to newsletter overlay?', 'site.newsletter.overlay', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (161, 'Newsletter Headline', 'site.newsletter.headline', 'Be the first to know');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (162, 'Newsletter Message', 'site.newsletter.message', 'Enter your email for the latest trends, product info, and deals.');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (165, 'Newsletter Text Color', 'site.newsletter.color', '#000000', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (166, 'Newsletter Background Color', 'site.newsletter.backgroundColor', '#FFFFFF', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (200, 'Standard Logo', 'site.logo', '', 'image');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (210, 'Dark Mode Logo', 'site.logo.mixed', '', 'image');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (220, 'All White Logo', 'site.logo.white', '', 'image');

-- Theme

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (14, 'Web Page Background', 'theme.body.backgroundColor', '#ffffff', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (15, 'Web Page Text Color', 'theme.body.text.color', '#000000', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (16, 'Web Page Link Color', 'theme.body.link.color', '#1779ba', 'color');

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (17, 'Bar Background Color', 'theme.utilitybar.backgroundColor', '#0067ff', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (18, 'Bar Text Color', 'theme.utilitybar.text.color', '#ffffff', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (19, 'Bar Link Color', 'theme.utilitybar.link.color', '#ffffff', 'color');

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (20, 'Top Bar', 'theme.topbar.backgroundColor', '#353535', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (21, 'Top Bar Text Color', 'theme.topbar.text.color', '#ffffff', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (22, 'Menu Tab Text', 'theme.topbar.menu.text.color', '#FFFFFF', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (24, 'Menu Tab Arrow', 'theme.topbar.menu.arrow.color', '#FFFFFF', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (26, 'Menu Tab Hover Text', 'theme.topbar.menu.hoverTextColor', '#FFFFFF', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (28, 'Menu Tab Hover Bg', 'theme.topbar.menu.text.hoverBackgroundColor', '#4d4d4d', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (29, 'Menu Tab Active Text', 'theme.topbar.menu.activeTextColor', '#FFFFFF', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (30, 'Menu Tab Active Bg', 'theme.topbar.menu.activeBackgroundColor', '#4d4d4d', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (31, 'Drop Down Menu', 'theme.topbar.menu.dropdown.backgroundColor', '#2e2e2e', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (32, 'Drop Down Menu Text', 'theme.topbar.menu.dropdown.text.color', '#FFFFFF', 'color');
-- INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (33, 'Drop Down Menu Hover Text', 'theme.topbar.menu.dropdown.text.color', '#FFFFFF', 'color');
-- INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (34, 'Drop Down Menu Hover Bg', 'theme.topbar.menu.dropdown.text.color', '#FFFFFF', 'color');

-- Top Bar Dark Theme Properties
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (38, 'Dark Top Bar', 'theme.topbar.dark.backgroundColor', '#1a1a1a', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (39, 'Dark Top Bar Text Color', 'theme.topbar.dark.text.color', '#e0e0e0', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (40, 'Dark Menu Tab Text', 'theme.topbar.dark.menu.text.color', '#e0e0e0', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (41, 'Dark Menu Tab Arrow', 'theme.topbar.dark.menu.arrow.color', '#e0e0e0', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (42, 'Dark Menu Tab Hover Text', 'theme.topbar.dark.menu.hoverTextColor', '#ffffff', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (43, 'Dark Menu Tab Hover Bg', 'theme.topbar.dark.menu.text.hoverBackgroundColor', '#3a3a3a', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (44, 'Dark Menu Tab Active Text', 'theme.topbar.dark.menu.activeTextColor', '#ffffff', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (45, 'Dark Menu Tab Active Bg', 'theme.topbar.dark.menu.activeBackgroundColor', '#3a3a3a', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (46, 'Dark Drop Down Menu', 'theme.topbar.dark.menu.dropdown.backgroundColor', '#2a2a2a', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (47, 'Dark Drop Down Menu Text', 'theme.topbar.dark.menu.dropdown.text.color', '#e0e0e0', 'color');

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (50, 'Button Text', 'theme.button.text.color', '#FFFFFF', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (51, 'Default Button Text', 'theme.button.default.text.color', '#FFFFFF', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (52, 'Default Button', 'theme.button.default.backgroundColor', '#1779ba', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (54, 'Default Button Hover', 'theme.button.default.hoverBackgroundColor', '#126195', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (55, 'Primary Button Text', 'theme.button.primary.text.color', '#FFFFFF', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (56, 'Primary Button', 'theme.button.primary.backgroundColor', '#1779ba', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (58, 'Primary Button Hover', 'theme.button.primary.hoverBackgroundColor', '#126195', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (59, 'Secondary Button Text', 'theme.button.secondary.text.color', '#FFFFFF', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (60, 'Secondary Button', 'theme.button.secondary.backgroundColor', '#767676', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (62, 'Secondary Button Hover', 'theme.button.secondary.hoverBackgroundColor', '#5e5e5e', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (63, 'Success Button Text', 'theme.button.success.text.color', '#FFFFFF', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (64, 'Success Button', 'theme.button.success.backgroundColor', '#43AC6A', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (66, 'Success Button Hover', 'theme.button.success.hoverBackgroundColor', '#3a9158', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (67, 'Warning Button Text', 'theme.button.warning.text.color', '#FFFFFF', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (68, 'Warning Button', 'theme.button.warning.backgroundColor', '#ffae00', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (70, 'Warning Button Hover', 'theme.button.warning.hoverBackgroundColor', '#cc8b00', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (71, 'Alert Button Text', 'theme.button.alert.text.color', '#FFFFFF', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (72, 'Alert Button', 'theme.button.alert.backgroundColor', '#cc4b37', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (74, 'Alert Button Hover', 'theme.button.alert.hoverBackgroundColor', '#a53b2a', 'color');

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (80, 'Callout Background', 'theme.callout.backgroundColor', '#ffffea', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (81, 'Callout Text Color', 'theme.callout.text.color', '#0a0a0a', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (83, 'Primary Callout Background', 'theme.callout.primary.backgroundColor', '#d7ecfa', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (84, 'Primary Callout Text Color', 'theme.callout.primary.text.color', '#0a0a0a', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (86, 'Secondary Callout Background', 'theme.callout.secondary.backgroundColor', '#eaeaea', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (87, 'Secondary Callout Text Color', 'theme.callout.secondary.text.color', '#0a0a0a', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (89, 'Success Callout Background', 'theme.callout.success.backgroundColor', '#e1faea', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (90, 'Success Callout Text Color', 'theme.callout.success.text.color', '#0a0a0a', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (92, 'Warning Callout Background', 'theme.callout.warning.backgroundColor', '#fff3d9', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (93, 'Warning Callout Text Color', 'theme.callout.warning.text.color', '#0a0a0a', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (95, 'Alert Callout Background', 'theme.callout.alert.backgroundColor', '#f7e4e1', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (96, 'Alert Callout Text Color', 'theme.callout.alert.text.color', '#0a0a0a', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (97, 'Box Callout Background', 'theme.callout.box.backgroundColor', '#e7e7e7', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (97, 'Box Callout Text Color', 'theme.callout.box.text.color', '#0a0a0a', 'color');

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (98, 'Pagination Border Color', 'theme.pagination.border.color', '#d1d1d1', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (99, 'Pagination Link Color', 'theme.pagination.link.color', '#1779ba', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (100, 'Current Page Background', 'theme.pagination.current.backgroundColor', '#1779ba', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (101, 'Current Page Text', 'theme.pagination.current.text.color', '#ffffff', 'color');

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (140, 'Label Background', 'theme.label.backgroundColor', '#1779ba', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (141, 'Label Text', 'theme.label.text.color', '#ffffff', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (142, 'Primary Label Background', 'theme.label.primary.backgroundColor', '#1779ba', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (143, 'Primary Label Text', 'theme.label.primary.text.color', '#ffffff', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (144, 'Secondary Label Background', 'theme.label.secondary.backgroundColor', '#767676', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (145, 'Secondary Label Text', 'theme.label.secondary.text.color', '#ffffff', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (146, 'Success Label Background', 'theme.label.success.backgroundColor', '#43ac6a', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (147, 'Success Label Text', 'theme.label.success.text.color', '#ffffff', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (148, 'Warning Label Background', 'theme.label.warning.backgroundColor', '#ffae00', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (149, 'Warning Label Text', 'theme.label.warning.text.color', '#ffffff', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (150, 'Alert Label Background', 'theme.label.alert.backgroundColor', '#cc4b37', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (151, 'Alert Label Text', 'theme.label.alert.text.color', '#ffffff', 'color');

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (152, 'Badge Background', 'theme.badge.backgroundColor', '#dfe1e6', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (153, 'Badge Text', 'theme.badge.text.color', '#000000', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (154, 'Primary Badge Background', 'theme.badge.primary.backgroundColor', '#1779ba', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (155, 'Primary Badge Text', 'theme.badge.primary.text.color', '#ffffff', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (156, 'Secondary Badge Background', 'theme.badge.secondary.backgroundColor', '#767676', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (157, 'Secondary Badge Text', 'theme.badge.secondary.text.color', '#ffffff', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (158, 'Success Badge Background', 'theme.badge.success.backgroundColor', '#43ac6a', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (159, 'Success Badge Text', 'theme.badge.success.text.color', '#ffffff', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (160, 'Warning Badge Background', 'theme.badge.warning.backgroundColor', '#ffae00', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (161, 'Warning Badge Text', 'theme.badge.warning.text.color', '#ffffff', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (162, 'Alert Badge Background', 'theme.badge.alert.backgroundColor', '#cc4b37', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (163, 'Alert Badge Text', 'theme.badge.alert.text.color', '#ffffff', 'color');

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (164, 'Progress Track', 'theme.progress.backgroundColor', '#e6e6e6', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (165, 'Progress Text', 'theme.progress.text.color', '#ffffff', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (166, 'Progress Meter', 'theme.progress.meter.backgroundColor', '#1779ba', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (167, 'Primary Progress Meter', 'theme.progress.meter.primary.backgroundColor', '#1779ba', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (168, 'Secondary Progress Meter', 'theme.progress.meter.secondary.backgroundColor', '#767676', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (169, 'Success Progress Meter', 'theme.progress.meter.success.backgroundColor', '#43ac6a', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (170, 'Warning Progress Meter', 'theme.progress.meter.warning.backgroundColor', '#ffae00', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (171, 'Alert Progress Meter', 'theme.progress.meter.alert.backgroundColor', '#cc4b37', 'color');

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (112, 'Footer Background', 'theme.footer.backgroundColor', '', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (114, 'Footer Text Color', 'theme.footer.text.color', '', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (116, 'Footer Links Color', 'theme.footer.links.color', '', 'color');

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (214, 'Dark Web Page Background', 'theme.body.dark.backgroundColor', '#10151d', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (215, 'Dark Web Page Text Color', 'theme.body.dark.text.color', '#e8edf2', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (216, 'Dark Web Page Link Color', 'theme.body.dark.link.color', '#60a5fa', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (217, 'Dark Bar Background Color', 'theme.utilitybar.dark.backgroundColor', '#17212c', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (218, 'Dark Bar Text Color', 'theme.utilitybar.dark.text.color', '#f3f4f6', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (219, 'Dark Bar Link Color', 'theme.utilitybar.dark.link.color', '#f3f4f6', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (280, 'Dark Callout Background', 'theme.callout.dark.backgroundColor', '#252d38', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (281, 'Dark Callout Text Color', 'theme.callout.dark.text.color', '#e8edf2', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (283, 'Dark Primary Callout Background', 'theme.callout.dark.primary.backgroundColor', '#17283a', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (284, 'Dark Primary Callout Text Color', 'theme.callout.dark.primary.text.color', '#e8edf2', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (286, 'Dark Secondary Callout Background', 'theme.callout.dark.secondary.backgroundColor', '#252d38', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (287, 'Dark Secondary Callout Text Color', 'theme.callout.dark.secondary.text.color', '#e8edf2', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (289, 'Dark Success Callout Background', 'theme.callout.dark.success.backgroundColor', '#173d2b', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (290, 'Dark Success Callout Text Color', 'theme.callout.dark.success.text.color', '#e8edf2', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (292, 'Dark Warning Callout Background', 'theme.callout.dark.warning.backgroundColor', '#4a3513', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (293, 'Dark Warning Callout Text Color', 'theme.callout.dark.warning.text.color', '#fff4d6', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (295, 'Dark Alert Callout Background', 'theme.callout.dark.alert.backgroundColor', '#492423', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (296, 'Dark Alert Callout Text Color', 'theme.callout.dark.alert.text.color', '#fde8e7', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (297, 'Dark Box Callout Background', 'theme.callout.dark.box.backgroundColor', '#252d38', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (297, 'Dark Box Callout Text Color', 'theme.callout.dark.box.text.color', '#e8edf2', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (298, 'Dark Pagination Border Color', 'theme.pagination.dark.border.color', '#46505d', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (299, 'Dark Pagination Link Color', 'theme.pagination.dark.link.color', '#60a5fa', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (300, 'Dark Current Page Background', 'theme.pagination.dark.current.backgroundColor', '#60a5fa', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (301, 'Dark Current Page Text', 'theme.pagination.dark.current.text.color', '#ffffff', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (352, 'Dark Badge Background', 'theme.badge.dark.backgroundColor', '#3b4654', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (353, 'Dark Badge Text', 'theme.badge.dark.text.color', '#f3f4f6', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (364, 'Dark Progress Track', 'theme.progress.dark.backgroundColor', '#343d49', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (365, 'Dark Progress Text', 'theme.progress.dark.text.color', '#ffffff', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (412, 'Dark Footer Background', 'theme.footer.dark.backgroundColor', '#0b1118', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (414, 'Dark Footer Text Color', 'theme.footer.dark.text.color', '#dce2e8', 'color');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (416, 'Dark Footer Links Color', 'theme.footer.dark.links.color', '#60a5fa', 'color');

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (130, 'Header XML Name', 'theme.header.name', '', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (132, 'Footer XML Name', 'theme.footer.name', '', 'text');

-- Mail

INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (10, 'Default From Address', 'mail.from_address', 'auto-sender@site.local');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (20, 'Default From Name', 'mail.from_name', 'New Site');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (30, 'Host Name', 'mail.host_name', '127.0.0.1');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (40, 'SMTP Port', 'mail.port', '25');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (50, 'SMTP Username', 'mail.username', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (60, 'SMTP Password', 'mail.password', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (70, 'SMTP SSL', 'mail.ssl', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (80, 'SMTP TLS', 'mail.tls', 'false', 'boolean');

-- Mailing List

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (10, 'Mailing List Service', 'mailing-list.service', 'None', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (20, 'MailChimp API Key', 'mailing-list.mailchimp.apiKey', '', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (22, 'MailChimp List Id', 'mailing-list.mailchimp.listId', '', 'text');

-- Maps

INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (10, 'Map Tiles Service', 'maps.service.tiles', 'openstreetmap');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (20, 'Map Geocoder Service', 'maps.service.geocoder', 'nominatim');
-- UPDATE site_properties SET property_value = 'mapbox' WHERE property_name = 'maps.service.tiles';
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (30, 'Map Box Access Token', 'maps.mapbox.accesstoken', '');
-- UPDATE site_properties SET property_value = 'google' WHERE property_name = 'maps.service.tiles';
-- INSERT INTO site_properties (property_label, property_name, property_value) VALUES ('Google Maps Access Token', 'maps.google.accesstoken', '');

-- Analytics

INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (10, 'Analytics Service', 'analytics.service', 'google');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (20, 'Google Analytics GA Key', 'analytics.google.key', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (22, 'Google Tag Manager GTM Key', 'analytics.google.tagmanager', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (25, 'SimpliFi Tag Value', 'analytics.simplifi.value', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (26, 'Brand CDN Path Value', 'analytics.brandcdn.value', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (27, 'Brand CDN Path Value 2', 'analytics.brandcdn.value2', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (50, 'Image Pixel URL', 'analytics.pixel.url', '', 'url');

-- Captcha

INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (10, 'Captcha Service', 'captcha.service', 'google');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (20, 'Google reCAPTCHA Site Key', 'captcha.google.sitekey', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (30, 'Google reCAPTCHA Secret Key', 'captcha.google.secretkey', '');

-- Social Media

INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (5, 'Email Address', 'social.email', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (10, 'Telephone', 'social.phone', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (15, 'Email Subscribe Link', 'social.subscribe.url', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (20, 'Facebook', 'social.facebook.url', '', 'url');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (25, 'Instagram', 'social.instagram.url', '', 'url');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (27, 'Instagram Access Token', 'social.instagram.accessToken', '', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (28, 'Instagram Facebook Page Value', 'social.instagram.facebookPageValue', '', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (30, 'LinkedIn', 'social.linkedin.url', '', 'url');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (35, 'Twitter', 'social.twitter.url', '', 'url');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (40, 'Flickr', 'social.flickr.url', '', 'url');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (45, 'Youtube', 'social.youtube.url', '', 'url');

-- Unsplash

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (10, 'Unsplash Application Name', 'unsplash.applicationName', 'CMS Platform', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (20, 'Unsplash Access Key', 'unsplash.accessKey', '', 'disabled');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (30, 'Unsplash Secret Key', 'unsplash.secretKey', '', 'disabled');

-- AI

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (1, 'Enable AI?', 'ai.enabled', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (4, 'Enable AI Editing?', 'ai.editing.enabled', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (8, 'Enable Reranking?', 'ai.reranking.enabled', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (10, 'Enable Ask AI?', 'ai.askai.enabled', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (12, 'Ask AI Control Type', 'ai.askai.control', 'drawer', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (14, 'Ask AI Text', 'ai.askai.text', 'Ask AI', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (15, 'Ask AI Link', 'ai.askai.link', '/ask-ai', 'web-page');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (16, 'Ask AI Icon', 'ai.askai.icon', 'fa-brain', 'icon');

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (20, 'LLM Provider', 'ai.llm.provider', 'ollama', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (22, 'LLM Max Connections', 'ai.llm.maxConnections', '10', 'number');

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (30, 'Ollama URL', 'ai.llm.ollama.url', 'http://localhost:11434', 'url');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (31, 'Ollama API Key', 'ai.llm.ollama.apiKey', '', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (32, 'Ollama Model', 'ai.llm.ollama.model', 'mistral:7b', 'text');

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (35, 'OpenAI URL', 'ai.llm.openai.url', 'https://api.openai.com', 'url');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (36, 'OpenAI API Key', 'ai.llm.openai.apiKey', '', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (37, 'OpenAI Model', 'ai.llm.openai.model', 'gpt-4o-mini', 'text');

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (40, 'Azure URL', 'ai.llm.azure.url', 'https://openai.azure.com', 'url');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (41, 'Azure API Key', 'ai.llm.azure.apiKey', '', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (42, 'Azure API Version', 'ai.llm.azure.apiVersion', '2024-06-01', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (43, 'Azure Model', 'ai.llm.azure.model', 'gpt-4o-mini', 'text');

-- BI

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (1, 'Enable BI?', 'bi.enabled', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (10, 'Superset Url', 'bi.superset.url', '', 'url');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (12, 'Superset Id', 'bi.superset.id', '', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (14, 'Superset Secret', 'bi.superset.secret', '', 'text');

-- E-Commerce

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (1, 'Enable e-commerce?', 'ecommerce.enabled', 'false', 'disabled');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (3, 'Enable real orders?', 'ecommerce.production', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (7, 'Last Order Date', 'ecommerce.lastOrderDate', 'None', 'disabled');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (10, 'Payment Processor API', 'ecommerce.paymentProcessor', 'None', 'disabled');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (12, 'Address Validation API', 'ecommerce.addressValidation', 'None', 'disabled');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (15, 'Sales Tax API', 'ecommerce.salesTaxService', 'None', 'disabled');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (20, 'Order Fulfillment API', 'ecommerce.orderFulfillment', 'None', 'disabled');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (25, 'Order Number Format', 'ecommerce.orderNumberFormat', 'yymmdd-####-****', 'disabled');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (26, 'Customer Number Format', 'ecommerce.customerNumberFormat', 'C-#######-*****-??', 'disabled');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (27, 'Vendor Number Format', 'ecommerce.vendorNumberFormat', 'V-#######-*****-??', 'disabled');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (40, 'Order From Name', 'ecommerce.from.name', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (41, 'Order From Phone Number', 'ecommerce.from.phone', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (42, 'Order From Email Address', 'ecommerce.from.email', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (43, 'Order From Address Line 1', 'ecommerce.from.address1', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (44, 'Order From Address Line 2', 'ecommerce.from.address2', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (45, 'Order From Address City', 'ecommerce.from.city', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (46, 'Order From Address State Code', 'ecommerce.from.stateCode', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (47, 'Order From Address Country Code', 'ecommerce.from.countryCode', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value) VALUES (48, 'Order From Address Postal Code', 'ecommerce.from.postalCode', '');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (50, 'Default Currency', 'ecommerce.defaultCurrency', 'USD', 'disabled');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (100, 'USPS Web Tools User Id', 'ecommerce.usps.webtools.userid', '', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (200, 'Stripe Test Key', 'ecommerce.stripe.test.key', '', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (205, 'Stripe Test Secret', 'ecommerce.stripe.test.secret', '', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (210, 'Stripe Production Key', 'ecommerce.stripe.production.key', '', 'disabled');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (215, 'Stripe Production Secret', 'ecommerce.stripe.production.secret', '', 'disabled');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (220, 'Square Test App Id', 'ecommerce.square.test.key', '', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (221, 'Square Test Secret', 'ecommerce.square.test.secret', '', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (222, 'Square Test Location Id', 'ecommerce.square.test.location', '', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (223, 'Square Production App Id', 'ecommerce.square.production.key', '', 'disabled');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (224, 'Square Production Secret', 'ecommerce.square.production.secret', '', 'disabled');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (225, 'Square Production LocationId', 'ecommerce.square.production.location', '', 'disabled');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (230, 'Boxzooka Customer Id', 'ecommerce.boxzooka.production.id', '', 'disabled');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (231, 'Boxzooka Secret', 'ecommerce.boxzooka.production.secret', '', 'disabled');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (240, 'TaxJar API Key', 'ecommerce.taxjar.apiKey', '', 'text');

-- E-Learning

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (1, 'Enable e-learning?', 'elearning.enabled', 'false', 'boolean');

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (10, 'Enable LRS xAPI?', 'elearning.xapi.enabled', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (12, 'LRS URL', 'elearning.lrs.url', '', 'url');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (13, 'LRS Key', 'elearning.lrs.key', '', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (14, 'LRS Secret', 'elearning.lrs.secret', '', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (16, 'LRS Auth Header', 'elearning.lrs.authHeader', '', 'text');

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (20, 'Enable Moodle?', 'elearning.moodle.enabled', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (22, 'Moodle URL', 'elearning.moodle.url', '', 'url');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (24, 'Moodle Token', 'elearning.moodle.token', '', 'text');

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (30, 'Enable PERLS?', 'elearning.perls.enabled', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (32, 'PERLS URL', 'elearning.perls.url', '', 'url');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (34, 'PERLS Client Id', 'elearning.perls.clientId', '', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (36, 'PERLS Secret', 'elearning.perls.secret', '', 'text');

-- Web Conferencing

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (1, 'Enable web conferencing?', 'conferencing.enabled', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (10, 'BBB URL', 'conferencing.bbb.url', '', 'url');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (12, 'BBB Secret', 'conferencing.bbb.secret', '', 'text');

-- Authentication

INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (10, 'OpenAuth Provider', 'oauth.provider', 'SSO', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (12, 'OpenAuth Client Id', 'oauth.clientId', '', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (14, 'OpenAuth Client Secret', 'oauth.clientSecret', '', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (16, 'OpenAuth Server URL', 'oauth.serverUrl', '', 'url');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (18, 'OpenAuth Redirect Guests', 'oauth.redirectGuests', 'true', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (20, 'OpenAuth Enabled', 'oauth.enabled', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (21, 'OpenAuth Allow Public Access?', 'oauth.allowPublicAccess', 'false', 'boolean');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (22, 'OpenAuth Role Attribute', 'oauth.role.attribute', 'roles', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (24, 'OpenAuth Group Attribute', 'oauth.group.attribute', 'groups', 'text');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (26, 'OpenAuth Role Admin', 'oauth.role.admin', '', 'disabled');
INSERT INTO site_properties (property_order, property_label, property_name, property_value, property_type) VALUES (28, 'OpenAuth Group List', 'oauth.group.list', '', 'disabled');

CREATE TABLE lookup_role (
  role_id SERIAL PRIMARY KEY,
  level INTEGER NOT NULL,
  code VARCHAR(20),
  title VARCHAR(100),
  oauth_path VARCHAR(255)
);

INSERT INTO lookup_role (level, code, title) VALUES (70, 'content-editor', 'Content Editor');
INSERT INTO lookup_role (level, code, title) VALUES (80, 'content-manager', 'Content Manager');
INSERT INTO lookup_role (level, code, title) VALUES (90, 'community-manager', 'Community Manager');
INSERT INTO lookup_role (level, code, title) VALUES (92, 'data-editor', 'Data Editor');
INSERT INTO lookup_role (level, code, title) VALUES (93, 'data-manager', 'Data Manager');
INSERT INTO lookup_role (level, code, title) VALUES (95, 'ecommerce-manager', 'E-commerce Manager');
INSERT INTO lookup_role (level, code, title) VALUES (100, 'admin', 'System Administrator');

CREATE TABLE users (
  user_id BIGSERIAL PRIMARY KEY,
  unique_id VARCHAR(255) UNIQUE NOT NULL,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  organization VARCHAR(100),
  nickname VARCHAR(100),
  email VARCHAR(255) UNIQUE,
  username VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  enabled BOOLEAN DEFAULT true,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  created_by BIGINT REFERENCES users(user_id),
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified_by BIGINT REFERENCES users(user_id),
  account_token VARCHAR(255),
  validated TIMESTAMP(3),
  title VARCHAR(100),
  department VARCHAR(100),
  timezone VARCHAR(100),
  city VARCHAR(100),
  state VARCHAR(100),
  country VARCHAR(100),
  postal_code VARCHAR(100),
  latitude FLOAT DEFAULT 0,
  longitude FLOAT DEFAULT 0,
  geom geometry(Point,4326),
  description TEXT,
  description_text TEXT,
  image_url VARCHAR(512),
  video_url VARCHAR(512),
  field_values JSONB,
  account_token_expires TIMESTAMP(3),
  mfa_secret VARCHAR(64),
  mfa_enabled BOOLEAN DEFAULT false,
  failed_attempt_count INTEGER DEFAULT 0,
  locked_until TIMESTAMP(3),
  last_password_changed_at TIMESTAMP(3),
  suspension_reason VARCHAR(255)
);
CREATE UNIQUE INDEX users_lc_email ON users (LOWER(email));
CREATE UNIQUE INDEX users_lc_username ON users (LOWER(username));
CREATE INDEX users_act_token_idx ON users(account_token);
CREATE INDEX users_created_idx ON users(created);
CREATE INDEX users_unique_id ON users(unique_id);
CREATE INDEX users_geom_gix ON users USING GIST (geom);

CREATE TABLE user_roles (
  user_role_id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES users(user_id) NOT NULL,
  role_id BIGINT REFERENCES lookup_role(role_id) NOT NULL,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX user_roles_rol_idx ON user_roles(role_id);
CREATE INDEX user_roles_usr_idx ON user_roles(user_id);

-- Groups

CREATE TABLE groups (
  group_id BIGSERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  user_count BIGINT NOT NULL DEFAULT 0,
  unique_id VARCHAR(255) UNIQUE NOT NULL,
  oauth_path VARCHAR(255)
);

INSERT INTO groups (name, unique_id) VALUES ('All Users', 'users');

CREATE TABLE user_groups (
  user_group_id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES users(user_id) NOT NULL,
  group_id BIGINT REFERENCES groups(group_id) NOT NULL,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  is_manager BOOLEAN DEFAULT FALSE NOT NULL
);
CREATE INDEX user_group_grp_idx ON user_groups(group_id);
CREATE INDEX user_group_usr_idx ON user_groups(user_id);

-- Permission Engine tables
-- Stores runtime overrides for Cedar permission policies.
-- Rows with matching group_code OVERRIDE the .cedar file;
-- rows with new group_codes ADD new policies to the engine.

CREATE TABLE permission_policies (
  policy_id BIGSERIAL PRIMARY KEY,
  group_code VARCHAR(100) UNIQUE NOT NULL,
  group_name VARCHAR(200),
  policy_text TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE permission_group_members (
  member_id BIGSERIAL PRIMARY KEY,
  group_code VARCHAR(100) NOT NULL REFERENCES permission_policies(group_code) ON DELETE CASCADE,
  action_name VARCHAR(500) NOT NULL,
  member_type VARCHAR(20) NOT NULL DEFAULT 'WIDGET'
);

CREATE INDEX idx_permission_group_members_group_code ON permission_group_members(group_code);

-- Pool of Data Sources

CREATE TABLE IF NOT EXISTS data_source_pools (
  pool_id BIGSERIAL PRIMARY KEY,
  pool_unique_id VARCHAR(255) UNIQUE NOT NULL,  
  ds_class_name VARCHAR(255),
  driver_class_name VARCHAR(255),
  server_name VARCHAR(255) NOT NULL,
  port_number INT DEFAULT 5432,
  ssl BOOLEAN NOT NULL DEFAULT FALSE,
  username VARCHAR(255) NOT NULL,
  password VARCHAR(2048),
  auth_method VARCHAR(50),
  azure_tenant_id VARCHAR(255),
  azure_client_id VARCHAR(255),
  azure_client_secret VARCHAR(2048),
  max_connections INT NOT NULL DEFAULT 8
);

CREATE TABLE IF NOT EXISTS pool_databases (
  pool_database_id BIGSERIAL PRIMARY KEY,
  pool_id BIGINT NOT NULL REFERENCES data_source_pools(pool_id) ON DELETE CASCADE,
  database_name VARCHAR(255) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT FALSE,
  available BOOLEAN NOT NULL DEFAULT TRUE,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP
);

-- Workspaces

CREATE TABLE IF NOT EXISTS workspaces (
  workspace_id BIGSERIAL PRIMARY KEY,
  workspace_unique_id VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  site_url VARCHAR(512) NOT NULL,
  canonical_domain VARCHAR(255) NOT NULL UNIQUE,
  file_root VARCHAR(1024) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  show_in_catalog BOOLEAN NOT NULL DEFAULT TRUE,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  created_by BIGINT REFERENCES users(user_id),
  modified_by BIGINT REFERENCES users(user_id),
  owner BIGINT REFERENCES users(user_id),
  department VARCHAR(255),
  description TEXT
);
CREATE INDEX workspace_unique_id_idx ON workspaces(workspace_unique_id);

CREATE TABLE IF NOT EXISTS workspace_domains (
  workspace_domain_id BIGSERIAL PRIMARY KEY,
  workspace_id BIGINT NOT NULL REFERENCES workspaces(workspace_id) ON DELETE CASCADE,
  host_pattern VARCHAR(255) NOT NULL,
  wildcard BOOLEAN NOT NULL DEFAULT FALSE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (host_pattern, wildcard)
);

CREATE INDEX IF NOT EXISTS workspace_domains_active_idx ON workspace_domains (host_pattern, wildcard) WHERE active;

CREATE TABLE IF NOT EXISTS workspace_data_sources (
  workspace_id BIGINT PRIMARY KEY REFERENCES workspaces(workspace_id) ON DELETE CASCADE,
  pool_database_id BIGINT REFERENCES pool_databases(pool_database_id) ON DELETE CASCADE,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE workspace_data_sources
ADD CONSTRAINT unique_workspace_pool_database UNIQUE (workspace_id, pool_database_id);

CREATE TABLE IF NOT EXISTS workspace_access_grants (
  workspace_id BIGINT NOT NULL REFERENCES workspaces(workspace_id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  roles JSONB,
  groups JSONB,
  PRIMARY KEY (workspace_id, user_id)
);
ALTER TABLE workspace_access_grants
ADD CONSTRAINT unique_workspace_user UNIQUE (workspace_id, user_id);

CREATE INDEX IF NOT EXISTS workspace_access_grants_user_idx ON workspace_access_grants (user_id) WHERE active;

CREATE TABLE IF NOT EXISTS workspace_session_handoff_tokens (
  workspace_session_handoff_token_id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  workspace_id BIGINT NOT NULL REFERENCES workspaces(workspace_id) ON DELETE CASCADE,
  resource VARCHAR(512) NOT NULL,
  token VARCHAR(100) NOT NULL UNIQUE,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  consumed_at TIMESTAMP(3)
);

CREATE INDEX IF NOT EXISTS workspace_handoff_tok_idx ON workspace_session_handoff_tokens (token);
CREATE INDEX IF NOT EXISTS workspace_handoff_cre_idx ON workspace_session_handoff_tokens (created);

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

-- Regions

CREATE TABLE regions (
  region_id BIGSERIAL PRIMARY KEY,
  level INTEGER NOT NULL DEFAULT 0,
  code VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(100),
  values JSONB,
  enabled BOOLEAN DEFAULT true
);

-- Apps which use API keys for tracking and analytics, or for third party integrations.

CREATE TABLE apps (
  app_id BIGSERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  summary TEXT,
  created_by BIGINT REFERENCES users(user_id),
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  public_key VARCHAR(255) UNIQUE,
  private_key VARCHAR(255),
  enabled BOOLEAN DEFAULT true
);
-- INSERT INTO apps(name, public_key, enabled) VALUES ('Default Test', '253C36E3-67C5-47A8-A5D2-6555A8AED071', false);

CREATE TABLE visitors (
  visitor_id BIGSERIAL PRIMARY KEY,
  token VARCHAR(255),
  session_id VARCHAR(255),
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE sessions (
  id BIGSERIAL PRIMARY KEY,
  session_id VARCHAR(255),
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  ip_address VARCHAR(200) NOT NULL,
  user_agent VARCHAR(255),
  referer VARCHAR(255),
  continent VARCHAR(20),
  country_iso VARCHAR(2),
  country VARCHAR(100),
  city VARCHAR(100),
  state_iso VARCHAR(3),
  state VARCHAR(100),
  postal_code VARCHAR(50),
  timezone VARCHAR(50),
  latitude float,
  longitude float,
  metro_code INTEGER,
  source VARCHAR(50),
  app_id BIGINT REFERENCES apps(app_id),
  visitor_id BIGINT REFERENCES visitors(visitor_id),
  is_bot BOOLEAN DEFAULT false,
  host VARCHAR(255)
);

CREATE INDEX sessions_created_idx ON sessions(created);
CREATE INDEX sessions_sess_id_idx ON sessions(session_id);
CREATE INDEX sessions_is_bot_idx ON sessions(is_bot);
CREATE INDEX sessions_bot_created_idx ON sessions(is_bot, created);
CREATE INDEX sessions_referer_idx ON sessions(referer);
CREATE INDEX sessions_referer_created_idx ON sessions(referer, created);

-- CREATE TABLE session_country_snapshots (
--   snapshot_id BIGSERIAL PRIMARY KEY,
--   snapshot_date TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
--   date_value VARCHAR(10) UNIQUE NOT NULL,
--   unique_sessions BIGINT DEFAULT 0
-- );
--
-- CREATE INDEX sess_ctry_snp_dt_idx ON session_country_snapshots(snapshot_date);


CREATE TABLE user_logins (
  login_id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES users(user_id) NOT NULL,
  ip_address VARCHAR(200) NOT NULL,
  user_agent VARCHAR(255) NOT NULL,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  session_id VARCHAR(255),
  source VARCHAR(50)
);
CREATE INDEX user_logins_date_idx ON user_logins(created);
CREATE INDEX user_logins_user_id_idx ON user_logins(user_id);
CREATE INDEX user_logins_user_id_created_idx ON user_logins(user_id, created DESC);

CREATE TABLE user_tokens (
  token_id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES users(user_id) NOT NULL,
  login_id BIGINT REFERENCES user_logins(login_id) NOT NULL,
  token VARCHAR(255) UNIQUE,
  expires TIMESTAMP(3) NOT NULL,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX user_tokens_token_idx ON user_tokens(token);

-- Append-only; no foreign key on actor_user_id so a record survives the deletion of the user it
-- references; the full source IP is retained for forensics. previous_hash/record_hash form a tamper-evident
-- SHA-256 hash chain: record_hash = SHA-256(previous_hash || canonical(row)), previous_hash is the
-- record_hash of the row inserted just before. Any edit, delete, reorder, or mid-chain insert breaks the
-- chain (see AuditLogIntegrityCommand). They are populated by the application, not the database.
CREATE TABLE audit_log (
  audit_id BIGSERIAL PRIMARY KEY,
  occurred TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
  event_category VARCHAR(50) NOT NULL,
  event_type VARCHAR(100) NOT NULL,
  outcome VARCHAR(20) NOT NULL,
  actor_user_id BIGINT,
  actor_username VARCHAR(255),
  source_ip VARCHAR(200),
  target_type VARCHAR(50),
  target_id VARCHAR(255),
  target_label VARCHAR(255),
  details TEXT,
  session_id VARCHAR(255),
  schema_version INTEGER DEFAULT 1 NOT NULL,
  previous_hash VARCHAR(64),
  record_hash VARCHAR(64)
);
CREATE INDEX audit_log_occurred_idx ON audit_log(occurred);
CREATE INDEX audit_log_actor_idx ON audit_log(actor_user_id);
CREATE INDEX audit_log_category_type_idx ON audit_log(event_category, event_type);
CREATE INDEX audit_log_target_idx ON audit_log(target_type, target_label);

-- Strictly cold storage: never read by AuditLogIntegrityCommand or the audit log viewer.
-- Values are always copied from the live table, never generated.
CREATE TABLE audit_log_archive (
  audit_id BIGINT PRIMARY KEY,
  occurred TIMESTAMP(3) NOT NULL,
  event_category VARCHAR(50) NOT NULL,
  event_type VARCHAR(100) NOT NULL,
  outcome VARCHAR(20) NOT NULL,
  actor_user_id BIGINT,
  actor_username VARCHAR(255),
  source_ip VARCHAR(200),
  target_type VARCHAR(50),
  target_id VARCHAR(255),
  target_label VARCHAR(255),
  details TEXT,
  session_id VARCHAR(255),
  schema_version INTEGER NOT NULL,
  previous_hash VARCHAR(64),
  record_hash VARCHAR(64),
  archived TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Check AuditLogIntegrityCommand for how the watermark is used to detect oldest-prefix deletion.
CREATE TABLE audit_log_watermark (
  id                     INTEGER PRIMARY KEY DEFAULT 1,
  lowest_hashed_audit_id BIGINT  NOT NULL DEFAULT 0
);

-- Multi-factor authentication recovery codes: one-time backup codes, stored as SHA-256 hashes
CREATE TABLE user_mfa_recovery_codes (
  recovery_code_id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES users(user_id) NOT NULL,
  code_hash VARCHAR(64) NOT NULL,
  used BOOLEAN DEFAULT false,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX user_mfa_recovery_codes_user_idx ON user_mfa_recovery_codes(user_id);

CREATE TABLE oauth_tokens (
  token_id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES users(user_id) NOT NULL,
  user_token_id BIGINT REFERENCES user_tokens(token_id) NOT NULL,
  provider VARCHAR(50) NOT NULL,
  access_token TEXT NOT NULL,
  token_type VARCHAR(100) NOT NULL,
  expires_in INTEGER DEFAULT NULL,
  refresh_token TEXT,
  refresh_expires_in INTEGER DEFAULT NULL,
  scope VARCHAR(100),
  expires TIMESTAMP(3),
  refresh_expires TIMESTAMP(3),
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  enabled BOOLEAN DEFAULT true
);
CREATE INDEX oauth_user_id_idx ON oauth_tokens(user_id);
CREATE INDEX oauth_provider_idx ON oauth_tokens(provider);

CREATE TABLE oauth_state_values (
  state_id BIGSERIAL PRIMARY KEY,
  state VARCHAR(50) NOT NULL,
  resource VARCHAR(512) NOT NULL,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  workspace_id BIGINT,
  destination_domain VARCHAR(255)
);
CREATE INDEX oauth_state_sta_idx ON oauth_state_values(state);
CREATE INDEX oauth_state_cre_idx ON oauth_state_values(created);

CREATE TABLE block_list (
  block_list_id BIGSERIAL PRIMARY KEY,
  ip_address VARCHAR(200) UNIQUE NOT NULL,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  reason VARCHAR(255)
);

CREATE TABLE redirects (
  redirect_id BIGSERIAL PRIMARY KEY,
  redirect_from VARCHAR(500) NOT NULL,
  redirect_to VARCHAR(2000) NOT NULL,
  status_code INTEGER NOT NULL DEFAULT 301,
  enabled BOOLEAN DEFAULT true,
  created TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  created_by BIGINT REFERENCES users(user_id),
  modified TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  modified_by BIGINT REFERENCES users(user_id),
  CONSTRAINT redirects_status_code_check CHECK (status_code IN (301, 302))
);
CREATE UNIQUE INDEX redirects_from_idx ON redirects(redirect_from);
CREATE INDEX redirects_enabled_idx ON redirects(enabled);

CREATE TABLE world_cities (
  country VARCHAR(2),
  city VARCHAR(100),
  accent_city VARCHAR(100),
  region VARCHAR(2),
  latitude float,
  longitude float,
  population int,
  geom geometry(Point,4326)
);
-- CREATE INDEX world_cit_country_idx ON world_cities(country);
CREATE INDEX world_cit_city_idx ON world_cities(city);
CREATE INDEX world_cit_reg_idx ON world_cities(region);
CREATE INDEX world_cit_pop_idx ON world_cities(population);
-- CREATE INDEX world_cit_geom_gix ON world_cities USING GIST (geom);

-- COPY world_cities(country,city,accent_city,region,latitude,longitude,population,geom)
-- FROM '/opt/cms-platform/data/world_cities.csv' DELIMITER ',' CSV HEADER;
--
-- UPDATE world_cities SET geom = ST_SetSRID(ST_MakePoint(latitude, longitude), 4326) WHERE latitude IS NOT NULL AND longitude IS NOT NULL AND geom IS NULL;
-- UPDATE world_cities SET population = 0 WHERE population IS NULL;

-- Find most likely based on name
-- SELECT * FROM world_cities WHERE population = (SELECT MAX(population) FROM world_cities WHERE city = 'london') OR city = 'london' ORDER BY population DESC;

-- SELECT round(ST_DistanceSphere(
--  (SELECT coordinates FROM houses WHERE id = 1),
--  (SELECT coordinates FROM points ORDER BY coordinates <->
--     (select coordinates from houses where id = 1) LIMIT 1 )
--  ))
-- as Distance;

-- Things closest to the specified point
-- SELECT item_id, name FROM items ORDER BY geom <-> st_setsrid(st_makepoint(-90,40),4326) LIMIT 10;

-- Things closest to the specified city
-- SELECT item_id, name
-- FROM items
-- WHERE
-- collection_id = 31
-- AND geom IS NOT NULL
-- AND ST_DWithin(geom::geography, (SELECT geom::geography FROM world_cities WHERE population = (SELECT MAX(population) FROM world_cities WHERE city = 'cary') OR city = 'cary' ORDER BY population DESC LIMIT 1), 48280)
-- ORDER BY geom <->
-- (SELECT geom FROM world_cities WHERE population = (SELECT MAX(population) FROM world_cities WHERE city = 'cary') OR city = 'cary' ORDER BY population DESC LIMIT 1)
-- LIMIT 20;


-- Things searched on and closest to the specified city
-- SELECT item_id, name, TS_RANK_CD(tsv, PLAINTO_TSQUERY('school')) AS rank, city
-- FROM items
-- WHERE
-- collection_id = 31
-- AND tsv @@ PLAINTO_TSQUERY('school')
-- AND geom IS NOT NULL
-- AND ST_DWithin(geom::geography, (SELECT geom::geography FROM world_cities WHERE population = (SELECT MAX(population) FROM world_cities WHERE city = 'cary') ORDER BY population DESC LIMIT 1), 48280)
-- ORDER BY geom <-> (SELECT geom FROM world_cities WHERE population = (SELECT MAX(population) FROM world_cities WHERE city = 'cary') ORDER BY population DESC LIMIT 1),
-- rank DESC
-- ;

-- SELECT item_id, name
-- FROM items
-- WHERE geom IS NOT NULL AND
-- ST_DWithin(geom::geography, (SELECT geom::geography FROM world_cities WHERE population = (SELECT MAX(population) FROM world_cities WHERE city = 'london') OR city = 'london' ORDER BY population DESC LIMIT 1), 5000)
-- ORDER BY geom <->
-- (SELECT geom FROM world_cities WHERE population = (SELECT MAX(population) FROM world_cities WHERE city = 'london') OR city = 'london' ORDER BY population DESC LIMIT 1) LIMIT 20;

CREATE TABLE zip_codes (
  code VARCHAR(5),
  code_type VARCHAR(15),
  city VARCHAR(27),
  state VARCHAR(2),
  location_type VARCHAR(7),
  latitude float,
  longitude float,
  location VARCHAR(52),
  decommissioned boolean,
  tax_returns int,
  population int,
  total_wages int,
  geom geometry(Point,4326)
);

CREATE INDEX zip_codes_code_idx ON zip_codes(code);

-- COPY zip_codes
-- FROM '/opt/cms-platform/data/zipcodes.csv' DELIMITER ',' CSV HEADER;
--
-- UPDATE zip_codes SET geom = ST_SetSRID(ST_MakePoint(latitude, longitude), 4326) WHERE latitude IS NOT NULL AND longitude IS NOT NULL AND geom IS NULL;

CREATE TABLE distributed_lock (
  name VARCHAR(64) PRIMARY KEY NOT NULL,
  locked_at TIMESTAMP(3) NOT NULL,
  lock_until TIMESTAMP(3) NOT NULL,
  uuid VARCHAR(255) NOT NULL
);
