/*
 * Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

package com.zeroio.platform.presentation.widgets.editor;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;

import com.simisinc.platform.domain.model.SiteProperty;
import com.simisinc.platform.domain.model.cms.Theme;

class VisualWorkspacePropertyCatalogTest {

        @Test
        void allowsSafeSitePropertiesAndSupportedThemeColors() {
                Assertions.assertTrue(VisualWorkspacePropertyCatalog.isEditableProperty(property("site.name", "text")));
                Assertions.assertTrue(VisualWorkspacePropertyCatalog.isEditableProperty(property("site.logo", "image")));
                Assertions.assertTrue(
                                VisualWorkspacePropertyCatalog.isEditableProperty(property("theme.body.backgroundColor", "color")));
                Assertions.assertFalse(VisualWorkspacePropertyCatalog.isEditableProperty(property("site.url", "url")));
                Assertions.assertFalse(VisualWorkspacePropertyCatalog.isEditableProperty(property("site.api", "boolean")));
                Assertions.assertFalse(VisualWorkspacePropertyCatalog.isEditableProperty(property("mail.apiKey", "text")));
        }

        @Test
        void mapsThemeColorsOnlyToSupportedPreviewTargets() {
                Assertions.assertEquals("body", VisualWorkspacePropertyCatalog.getPreviewTarget("theme.body.text.color"));
                Assertions.assertEquals("body", VisualWorkspacePropertyCatalog.getPreviewTarget("theme.body.dark.backgroundColor"));
                Assertions.assertEquals("topbar",
                                VisualWorkspacePropertyCatalog.getPreviewTarget("theme.topbar.dark.backgroundColor"));
                Assertions.assertEquals("button",
                                VisualWorkspacePropertyCatalog.getPreviewTarget("theme.button.primary.backgroundColor"));
                Assertions.assertEquals("pagination", VisualWorkspacePropertyCatalog.getPreviewTarget("theme.pagination.link.color"));
                Assertions.assertEquals("label",
                                VisualWorkspacePropertyCatalog.getPreviewTarget("theme.label.success.backgroundColor"));
                Assertions.assertEquals("badge", VisualWorkspacePropertyCatalog.getPreviewTarget("theme.badge.alert.text.color"));
                Assertions.assertEquals("progress",
                                VisualWorkspacePropertyCatalog.getPreviewTarget("theme.progress.meter.backgroundColor"));
                Assertions.assertNull(VisualWorkspacePropertyCatalog.getPreviewTarget("theme.fonts.body"));
                Assertions.assertTrue(VisualWorkspacePropertyCatalog.isDarkThemeProperty("theme.body.dark.backgroundColor"));
                Assertions.assertFalse(VisualWorkspacePropertyCatalog.isDarkThemeProperty("theme.body.backgroundColor"));
        }

        @Test
        void includesEveryLegacyAndRenderedThemeColorChoice() {
                String[] propertyNames = {
                                "theme.body.text.color",
                                "theme.body.link.color",
                                "theme.body.backgroundColor",
                                "theme.body.dark.backgroundColor",
                                "theme.body.dark.text.color",
                                "theme.body.dark.link.color",
                                "theme.utilitybar.text.color",
                                "theme.utilitybar.link.color",
                                "theme.utilitybar.backgroundColor",
                                "theme.utilitybar.dark.backgroundColor",
                                "theme.utilitybar.dark.text.color",
                                "theme.utilitybar.dark.link.color",
                                "theme.topbar.text.color",
                                "theme.topbar.backgroundColor",
                                "theme.topbar.menu.text.color",
                                "theme.topbar.menu.arrow.color",
                                "theme.topbar.menu.text.hoverBackgroundColor",
                                "theme.topbar.menu.hoverTextColor",
                                "theme.topbar.menu.dropdown.backgroundColor",
                                "theme.topbar.menu.dropdown.text.color",
                                "theme.topbar.menu.activeBackgroundColor",
                                "theme.topbar.menu.activeTextColor",
                                "theme.topbar.dark.backgroundColor",
                                "theme.topbar.dark.text.color",
                                "theme.topbar.dark.menu.text.color",
                                "theme.topbar.dark.menu.arrow.color",
                                "theme.topbar.dark.menu.hoverTextColor",
                                "theme.topbar.dark.menu.text.hoverBackgroundColor",
                                "theme.topbar.dark.menu.activeTextColor",
                                "theme.topbar.dark.menu.activeBackgroundColor",
                                "theme.topbar.dark.menu.dropdown.backgroundColor",
                                "theme.topbar.dark.menu.dropdown.text.color",
                                "theme.button.text.color",
                                "theme.button.default.text.color",
                                "theme.button.default.backgroundColor",
                                "theme.button.default.hoverBackgroundColor",
                                "theme.button.primary.text.color",
                                "theme.button.primary.backgroundColor",
                                "theme.button.primary.hoverBackgroundColor",
                                "theme.button.secondary.text.color",
                                "theme.button.secondary.backgroundColor",
                                "theme.button.secondary.hoverBackgroundColor",
                                "theme.button.success.text.color",
                                "theme.button.success.backgroundColor",
                                "theme.button.success.hoverBackgroundColor",
                                "theme.button.warning.text.color",
                                "theme.button.warning.backgroundColor",
                                "theme.button.warning.hoverBackgroundColor",
                                "theme.button.alert.text.color",
                                "theme.button.alert.backgroundColor",
                                "theme.button.alert.hoverBackgroundColor",
                                "theme.callout.backgroundColor",
                                "theme.callout.text.color",
                                "theme.callout.primary.backgroundColor",
                                "theme.callout.primary.text.color",
                                "theme.callout.secondary.backgroundColor",
                                "theme.callout.secondary.text.color",
                                "theme.callout.success.backgroundColor",
                                "theme.callout.success.text.color",
                                "theme.callout.warning.backgroundColor",
                                "theme.callout.warning.text.color",
                                "theme.callout.alert.backgroundColor",
                                "theme.callout.alert.text.color",
                                "theme.callout.box.backgroundColor",
                                "theme.callout.box.text.color",
                                "theme.callout.dark.backgroundColor",
                                "theme.callout.dark.text.color",
                                "theme.callout.dark.primary.backgroundColor",
                                "theme.callout.dark.primary.text.color",
                                "theme.callout.dark.secondary.backgroundColor",
                                "theme.callout.dark.secondary.text.color",
                                "theme.callout.dark.success.backgroundColor",
                                "theme.callout.dark.success.text.color",
                                "theme.callout.dark.warning.backgroundColor",
                                "theme.callout.dark.warning.text.color",
                                "theme.callout.dark.alert.backgroundColor",
                                "theme.callout.dark.alert.text.color",
                                "theme.callout.dark.box.backgroundColor",
                                "theme.callout.dark.box.text.color",
                                "theme.pagination.border.color",
                                "theme.pagination.link.color",
                                "theme.pagination.current.backgroundColor",
                                "theme.pagination.current.text.color",
                                "theme.pagination.dark.border.color",
                                "theme.pagination.dark.link.color",
                                "theme.pagination.dark.current.backgroundColor",
                                "theme.pagination.dark.current.text.color",
                                "theme.label.backgroundColor",
                                "theme.label.text.color",
                                "theme.label.primary.backgroundColor",
                                "theme.label.primary.text.color",
                                "theme.label.secondary.backgroundColor",
                                "theme.label.secondary.text.color",
                                "theme.label.success.backgroundColor",
                                "theme.label.success.text.color",
                                "theme.label.warning.backgroundColor",
                                "theme.label.warning.text.color",
                                "theme.label.alert.backgroundColor",
                                "theme.label.alert.text.color",
                                "theme.badge.backgroundColor",
                                "theme.badge.text.color",
                                "theme.badge.primary.backgroundColor",
                                "theme.badge.primary.text.color",
                                "theme.badge.secondary.backgroundColor",
                                "theme.badge.secondary.text.color",
                                "theme.badge.success.backgroundColor",
                                "theme.badge.success.text.color",
                                "theme.badge.warning.backgroundColor",
                                "theme.badge.warning.text.color",
                                "theme.badge.alert.backgroundColor",
                                "theme.badge.alert.text.color",
                                "theme.badge.dark.backgroundColor",
                                "theme.badge.dark.text.color",
                                "theme.progress.backgroundColor",
                                "theme.progress.text.color",
                                "theme.progress.meter.backgroundColor",
                                "theme.progress.meter.primary.backgroundColor",
                                "theme.progress.meter.secondary.backgroundColor",
                                "theme.progress.meter.success.backgroundColor",
                                "theme.progress.meter.warning.backgroundColor",
                                "theme.progress.meter.alert.backgroundColor",
                                "theme.progress.dark.backgroundColor",
                                "theme.progress.dark.text.color",
                                "theme.footer.backgroundColor",
                                "theme.footer.text.color",
                                "theme.footer.links.color",
                                "theme.footer.dark.backgroundColor",
                                "theme.footer.dark.text.color",
                                "theme.footer.dark.links.color"
                };

                for (String propertyName : propertyNames) {
                        Assertions.assertTrue(VisualWorkspacePropertyCatalog.isEditableProperty(property(propertyName, "color")),
                                        propertyName);
                        Assertions.assertNotNull(VisualWorkspacePropertyCatalog.getPreviewTarget(propertyName), propertyName);
                }
        }

        @Test
        void providesThirtyCompleteIncludedThemes() {
                List<SiteProperty> properties = List.of(
                                property("theme.body.backgroundColor", "color"),
                                property("theme.body.dark.backgroundColor", "color"),
                                property("theme.body.link.color", "color"),
                                property("theme.utilitybar.backgroundColor", "color"),
                                property("theme.topbar.dark.backgroundColor", "color"),
                                property("theme.button.default.text.color", "color"),
                                property("theme.button.primary.text.color", "color"),
                                property("theme.button.primary.backgroundColor", "color"),
                                property("theme.button.secondary.text.color", "color"),
                                property("theme.button.success.text.color", "color"),
                                property("theme.button.warning.text.color", "color"),
                                property("theme.button.alert.text.color", "color"),
                                property("theme.callout.text.color", "color"),
                                property("theme.callout.primary.text.color", "color"),
                                property("theme.callout.alert.backgroundColor", "color"),
                                property("theme.callout.box.backgroundColor", "color"),
                                property("theme.callout.box.text.color", "color"),
                                property("theme.callout.dark.box.backgroundColor", "color"),
                                property("theme.callout.dark.box.text.color", "color"),
                                property("theme.pagination.border.color", "color"),
                                property("theme.pagination.link.color", "color"),
                                property("theme.pagination.current.backgroundColor", "color"),
                                property("theme.pagination.dark.border.color", "color"),
                                property("theme.pagination.dark.link.color", "color"),
                                property("theme.pagination.dark.current.backgroundColor", "color"),
                                property("theme.label.success.backgroundColor", "color"),
                                property("theme.badge.text.color", "color"),
                                property("theme.progress.meter.warning.backgroundColor", "color"),
                                property("theme.footer.links.color", "color"));

                List<Theme> themes = VisualThemePresetCatalog.loadIncludedThemes(properties);

                Assertions.assertEquals(30, themes.size());
                for (Theme theme : themes) {
                        Assertions.assertEquals(properties.size(), theme.getSiteProperties().size());
                        Assertions.assertTrue(theme.getSiteProperties().stream()
                                        .allMatch(themeProperty -> themeProperty.getValue().matches("#[0-9a-fA-F]{6}")));
                        Assertions.assertEquals(
                                        propertyValue(theme, "theme.button.primary.backgroundColor"),
                                        propertyValue(theme, "theme.body.link.color"));
                        Assertions.assertTrue(theme.getSiteProperties().stream()
                                        .filter(themeProperty -> themeProperty.getName().startsWith("theme.button."))
                                        .filter(themeProperty -> themeProperty.getName().endsWith(".text.color"))
                                        .allMatch(themeProperty -> "#ffffff".equals(themeProperty.getValue())));
                        Assertions.assertEquals(
                                        propertyValue(theme, "theme.body.link.color"),
                                        propertyValue(theme, "theme.pagination.border.color"));
                        Assertions.assertEquals(
                                        propertyValue(theme, "theme.body.link.color"),
                                        propertyValue(theme, "theme.pagination.link.color"));
                        Assertions.assertEquals(
                                        propertyValue(theme, "theme.body.link.color"),
                                        propertyValue(theme, "theme.pagination.current.backgroundColor"));
                        Assertions.assertEquals(
                                        propertyValue(theme, "theme.body.link.color"),
                                        propertyValue(theme, "theme.pagination.dark.border.color"));
                        Assertions.assertEquals(
                                        propertyValue(theme, "theme.body.link.color"),
                                        propertyValue(theme, "theme.pagination.dark.link.color"));
                        Assertions.assertEquals(
                                        propertyValue(theme, "theme.body.link.color"),
                                        propertyValue(theme, "theme.pagination.dark.current.backgroundColor"));
                        Assertions.assertEquals("#000000", propertyValue(theme, "theme.badge.text.color"));
                        Assertions.assertEquals("#10151d", propertyValue(theme, "theme.body.dark.backgroundColor"));
                        Assertions.assertEquals("#eff4f8", propertyValue(theme, "theme.callout.box.backgroundColor"));
                        Assertions.assertEquals("#17202a", propertyValue(theme, "theme.callout.box.text.color"));
                        String lightCalloutText = List.of("Blacklight", "Cosmic Pudding", "Midnight", "Moon Cheese", "Neon Grid")
                                        .contains(theme.getName()) ? "#ffffff" : "#17202a";
                        Assertions.assertEquals(lightCalloutText, propertyValue(theme, "theme.callout.text.color"));
                        Assertions.assertEquals(lightCalloutText, propertyValue(theme, "theme.callout.primary.text.color"));
                        Assertions.assertEquals("#1c2229", propertyValue(theme, "theme.callout.dark.box.backgroundColor"));
                        Assertions.assertEquals("#e8edf2", propertyValue(theme, "theme.callout.dark.box.text.color"));
                        Assertions.assertNotEquals(
                                        propertyValue(theme, "theme.body.backgroundColor"),
                                        propertyValue(theme, "theme.body.dark.backgroundColor"));
                }
        }

        @Test
        void exportsAndImportsThemeColors() throws IOException {
                List<SiteProperty> properties = List.of(
                                property("theme.body.backgroundColor", "color"),
                                property("theme.body.link.color", "color"));

                byte[] contents = VisualThemePresetCatalog.createThemeFile("Ocean", Map.of(
                                "theme.body.backgroundColor", "#F8FBFF",
                                "theme.body.link.color", "#0077B6"));
                Theme imported = VisualThemePresetCatalog.loadThemeFile(
                                new ByteArrayInputStream(contents), properties);

                Assertions.assertEquals("Ocean", imported.getName());
                Assertions.assertEquals("#f8fbff",
                                propertyValue(imported, "theme.body.backgroundColor"));
                Assertions.assertEquals("#0077b6",
                                propertyValue(imported, "theme.body.link.color"));
        }

        @Test
        void rejectsUnsupportedAndInvalidUploadedColors() {
                String unsupportedColor = """
                                {
                                  "format": "cms-platform-theme-colors",
                                  "version": 1,
                                  "name": "Unsafe",
                                  "colors": {
                                    "site.url": "#ffffff"
                                  }
                                }
                                """;
                String invalidColor = """
                                {
                                  "format": "cms-platform-theme-colors",
                                  "version": 1,
                                  "name": "Invalid",
                                  "colors": {
                                    "theme.body.backgroundColor": "white"
                                  }
                                }
                                """;
                List<SiteProperty> properties = List.of(property("theme.body.backgroundColor", "color"));

                Assertions.assertThrows(IOException.class, () -> VisualThemePresetCatalog.loadThemeFile(
                                new ByteArrayInputStream(unsupportedColor.getBytes(StandardCharsets.UTF_8)), properties));
                Assertions.assertThrows(IOException.class, () -> VisualThemePresetCatalog.loadThemeFile(
                                new ByteArrayInputStream(invalidColor.getBytes(StandardCharsets.UTF_8)), properties));
        }

        private static String propertyValue(Theme theme, String propertyName) {
                return theme.getSiteProperties().stream()
                                .filter(property -> propertyName.equals(property.getName()))
                                .map(SiteProperty::getValue)
                                .findFirst()
                                .orElse(null);
        }

        private static SiteProperty property(String name, String type) {
                SiteProperty property = new SiteProperty();
                property.setName(name);
                property.setType(type);
                return property;
        }
}
