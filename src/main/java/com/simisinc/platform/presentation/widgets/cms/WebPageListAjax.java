/*
 * Copyright 2025-2026 Matt Rajkowski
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

package com.simisinc.platform.presentation.widgets.cms;

import java.util.List;

import org.apache.commons.lang3.StringUtils;

import com.github.rajkowski.database.DataConstraints;
import com.simisinc.platform.application.cms.WebPageXmlLayoutCommand;
import com.simisinc.platform.application.json.JsonCommand;
import com.simisinc.platform.domain.model.cms.WebPage;
import com.simisinc.platform.infrastructure.persistence.cms.WebPageRepository;
import com.simisinc.platform.infrastructure.persistence.cms.WebPageSpecification;
import com.simisinc.platform.presentation.controller.JsonServiceContext;
import com.simisinc.platform.presentation.services.GenericJsonService;
import com.zeroio.platform.infrastructure.permission.Permission;

/**
 * Returns a list of web pages for the visual page editor
 * Only returns pages the user has permission to edit
 *
 * @author matt rajkowski
 * @created 12/14/25 10:00 AM
 */
public class WebPageListAjax extends GenericJsonService {

  static final long serialVersionUID = -8484048371911908893L;

  public JsonServiceContext get(JsonServiceContext context) {

    // Check permissions
    if (!Permission.check("cms.web-page.list", context.getUserSession())) {
      LOG.debug("No permission to: " + WebPageListAjax.class.getSimpleName());
      return context.writeError("Permission Denied");
    }

    // Get sort parameter (modified, hierarchy, a-z)
    String sortBy = context.getParameter("sortBy", "modified");

    // Retrieve all enabled web pages
    WebPageSpecification specification = new WebPageSpecification();
    // specification.setEnabled(true);

    DataConstraints constraints = new DataConstraints();

    // Set sorting based on parameter
    if ("a-z".equals(sortBy)) {
      constraints.setColumnToSortBy("page_title", "asc");
    } else if ("hierarchy".equals(sortBy)) {
      // For hierarchy, we'll sort by path from the hierarchy table
      constraints.setColumnToSortBy("link", "asc");
    } else {
      // Default: last modified
      constraints.setColumnToSortBy("modified", "desc");
    }

    List<WebPage> pageList = WebPageRepository.findAll(specification, constraints);

    // Build JSON response
    StringBuilder sb = new StringBuilder();
    for (WebPage page : pageList) {
      if (page.hasWildcardLink()) {
        continue;
      }
      if (!sb.isEmpty()) {
        sb.append(",");
      }
      sb.append("{");
      sb.append("\"id\":").append(page.getId()).append(",");
      sb.append("\"link\":\"").append(JsonCommand.toJson(page.getLink())).append("\",");
      String pageTitle = StringUtils.isNotBlank(page.getTitle()) ? page.getTitle() : page.getLink();
      sb.append("\"title\":\"").append(JsonCommand.toJson(pageTitle)).append("\",");
      sb.append("\"modified\":").append(page.getModified() != null ? page.getModified().getTime() : "null").append(",");
      sb.append("\"draft\":").append(page.getDraft()).append(",");
      sb.append("\"redirectUrl\":\"").append(JsonCommand.toJson(StringUtils.defaultString(page.getRedirectUrl()))).append("\",");
      sb.append("\"hasPageXml\":").append(hasPageLayout(page)).append(",");
      sb.append("\"seoIncomplete\":").append(!"/".equals(page.getLink()) && StringUtils.isBlank(page.getTitle()));
      sb.append("}");
    }

    context.setJson("[" + sb.toString() + "]");
    return context;
  }

  private static boolean hasPageLayout(WebPage page) {
    return StringUtils.isNotBlank(page.getPageXml())
        || StringUtils.isNotBlank(page.getTemplate())
        || WebPageXmlLayoutCommand.containsPage(page.getLink());
  }
}
