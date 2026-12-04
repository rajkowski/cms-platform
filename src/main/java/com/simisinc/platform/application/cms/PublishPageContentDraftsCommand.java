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

package com.simisinc.platform.application.cms;

import java.util.Iterator;
import java.util.LinkedHashSet;
import java.util.Set;

import org.apache.commons.lang3.StringUtils;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.simisinc.platform.application.DataException;
import com.simisinc.platform.domain.model.cms.Content;
import com.simisinc.platform.infrastructure.persistence.cms.ContentRepository;

/**
 * Publishes content drafts referenced by a visual page editor layout
 */
public class PublishPageContentDraftsCommand {

  private static final Set<String> CONTENT_WIDGET_NAMES = Set.of(
      "content", "contentHeadline", "contentParagraph", "contentTabs",
      "contentCards", "contentAccordion", "contentSlider", "contentReveal",
      "contentGallery", "contentCarousel");

  public static boolean hasDrafts(String designerJson) throws DataException {
    for (String uniqueId : extractContentUniqueIds(designerJson)) {
      Content content = ContentRepository.findByUniqueId(uniqueId);
      if (content != null && StringUtils.isNotBlank(content.getDraftContent())) {
        return true;
      }
    }
    return false;
  }

  public static int publishDrafts(String designerJson, long userId, String pageLink) throws DataException {
    Set<String> uniqueIds = extractContentUniqueIds(designerJson);
    int published = 0;
    for (String uniqueId : uniqueIds) {
      Content content = ContentRepository.findByUniqueId(uniqueId);
      if (content != null && StringUtils.isNotBlank(content.getDraftContent())) {
        PublishContentCommand.publishContent(uniqueId, userId, pageLink);
        published++;
      }
    }
    return published;
  }

  static Set<String> extractContentUniqueIds(String designerJson) throws DataException {
    try {
      JsonNode root = new ObjectMapper().readTree(designerJson);
      Set<String> uniqueIds = new LinkedHashSet<>();
      collectContentUniqueIds(root, uniqueIds);
      return uniqueIds;
    } catch (Exception e) {
      throw new DataException("Unable to inspect page content drafts: " + e.getMessage());
    }
  }

  private static void collectContentUniqueIds(JsonNode node, Set<String> uniqueIds) {
    if (node == null) {
      return;
    }
    if (node.isObject()) {
      String type = node.path("type").asText("");
      if (CONTENT_WIDGET_NAMES.contains(type)) {
        collectWidgetUniqueIds(node.path("properties"), uniqueIds);
      }
      node.forEach(child -> collectContentUniqueIds(child, uniqueIds));
    } else if (node.isArray()) {
      node.forEach(child -> collectContentUniqueIds(child, uniqueIds));
    }
  }

  private static void collectWidgetUniqueIds(JsonNode node, Set<String> uniqueIds) {
    if (node == null) {
      return;
    }
    if (node.isObject()) {
      Iterator<String> fieldNames = node.fieldNames();
      while (fieldNames.hasNext()) {
        String fieldName = fieldNames.next();
        JsonNode valueNode = node.get(fieldName);
        if ("uniqueId".equals(fieldName) || "contentUniqueId".equals(fieldName)) {
          String value = valueNode.asText("");
          if (StringUtils.isNotBlank(value)) {
            uniqueIds.add(value);
          }
        } else {
          collectWidgetUniqueIds(valueNode, uniqueIds);
        }
      }
    } else if (node.isArray()) {
      node.forEach(child -> collectWidgetUniqueIds(child, uniqueIds));
    }
  }

  private PublishPageContentDraftsCommand() {
  }
}
