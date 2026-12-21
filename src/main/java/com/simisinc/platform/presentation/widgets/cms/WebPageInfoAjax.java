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

package com.simisinc.platform.presentation.widgets.cms;

import java.util.Map;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.simisinc.platform.application.cms.WebPageXmlLayoutCommand;
import com.simisinc.platform.application.json.JsonCommand;
import com.simisinc.platform.domain.model.cms.SitemapChangeFrequencyOptions;
import com.simisinc.platform.domain.model.cms.WebPage;
import com.simisinc.platform.infrastructure.persistence.cms.WebPageRepository;
import com.simisinc.platform.presentation.controller.JsonServiceContext;
import com.simisinc.platform.presentation.services.GenericJsonService;
import com.zeroio.platform.infrastructure.permission.Permission;

/**
 * Returns a web page's metadata/info for the visual page editor Info tab
 * Only returns pages the user has permission to edit
 *
 * @author matt rajkowski
 * @created 1/10/26 10:00 AM
 */
public class WebPageInfoAjax extends GenericJsonService {

  static final long serialVersionUID = -8484048371911908894L;
  private static Log LOG = LogFactory.getLog(WebPageInfoAjax.class);

  public JsonServiceContext get(JsonServiceContext context) {

    LOG.debug("WebPageInfoAjax...");

    // Check permissions
    if (!Permission.check("cms.web-page.info", context.getUserSession())) {
      LOG.debug("No permission to: " + WebPageInfoAjax.class.getSimpleName());
      return context.writeError("Permission Denied");
    }

    // Determine the page link
    String link = context.getParameter("link");
    LOG.debug("Requested link: " + link);
    if (StringUtils.isBlank(link)) {
      LOG.debug("Link is empty");
      context.setJson("{\"error\":\"Link is required\"}");
      return context;
    }

    // Retrieve the web page
    WebPage page = WebPageRepository.findByLink(link);
    if (page == null) {
      LOG.debug("Web page not found for link: " + link);
      context.setJson("{\"error\":\"Page not found\"}");
      return context;
    }

    // Build JSON response with page info
    StringBuilder sb = new StringBuilder();
    sb.append("{");
    sb.append("\"id\":").append(page.getId()).append(",");
    sb.append("\"link\":\"").append(JsonCommand.toJson(page.getLink())).append("\",");
    sb.append("\"redirectUrl\":\"").append(JsonCommand.toJson(StringUtils.defaultString(page.getRedirectUrl()))).append("\",");
    sb.append("\"title\":\"").append(JsonCommand.toJson(StringUtils.defaultString(page.getTitle()))).append("\",");
    sb.append("\"keywords\":\"").append(JsonCommand.toJson(StringUtils.defaultString(page.getKeywords()))).append("\",");
    sb.append("\"description\":\"").append(JsonCommand.toJson(StringUtils.defaultString(page.getDescription()))).append("\",");
    sb.append("\"imageUrl\":\"").append(JsonCommand.toJson(StringUtils.defaultString(page.getImageUrl()))).append("\",");
    sb.append("\"hasPageXml\":").append(hasPageLayout(page)).append(",");
    sb.append("\"seoIncomplete\":").append(!"/".equals(page.getLink()) && StringUtils.isBlank(page.getTitle())).append(",");
    sb.append("\"tags\":").append(jsonArray(page.getTags())).append(",");
    sb.append("\"roles\":").append(jsonArray(page.getRoles())).append(",");
    sb.append("\"groups\":").append(jsonArray(page.getGroups())).append(",");
    sb.append("\"draft\":").append(page.getDraft()).append(",");
    sb.append("\"searchable\":").append(page.isSearchable()).append(",");
    sb.append("\"showInSitemap\":").append(page.isShowInSitemap()).append(",");
    sb.append("\"sitemapPriority\":").append(page.getSitemapPriority() != null ? page.getSitemapPriority().toString() : "0.5")
        .append(",");
    sb.append("\"sitemapChangeFrequency\":\"").append(JsonCommand.toJson(StringUtils.defaultString(page.getSitemapChangeFrequency())))
        .append("\",");

    // Include sitemap change frequency options for the dropdown
    sb.append("\"sitemapChangeFrequencyOptions\":{");
    boolean first = true;
    for (Map.Entry<String, String> entry : SitemapChangeFrequencyOptions.map.entrySet()) {
      if (!first) {
        sb.append(",");
      }
      sb.append("\"").append(entry.getKey()).append("\":\"").append(entry.getValue()).append("\"");
      first = false;
    }
    sb.append("}");

    sb.append("}");

    context.setJson(sb.toString());
    return context;
  }

  private static String jsonArray(String[] values) {
    String json = JsonCommand.toJsonArray(values);
    return StringUtils.isBlank(json) ? "[]" : json;
  }

  private static boolean hasPageLayout(WebPage page) {
    return StringUtils.isNotBlank(page.getPageXml())
        || StringUtils.isNotBlank(page.getTemplate())
        || WebPageXmlLayoutCommand.containsPage(page.getLink());
  }
}
