/*
 * Copyright 2025-2026 Matt Rajkowski (https://github.com/rajkowski)
 * Copyright 2022 SimIS Inc. (https://www.simiscms.com)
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

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.lang3.Strings;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.nodes.Entities;
import org.jsoup.safety.Cleaner;
import org.jsoup.safety.Safelist;
import org.jsoup.select.Elements;
import org.jsoup.select.Selector;

import com.github.benmanes.caffeine.cache.Cache;
import com.simisinc.platform.application.cms.UrlCommand;
import com.simisinc.platform.application.http.HttpGetCommand;
import com.simisinc.platform.infrastructure.cache.CacheManager;
import com.simisinc.platform.presentation.controller.WidgetContext;
import com.simisinc.platform.presentation.widgets.GenericWidget;

/**
 * Accesses remote html, cleans it, and embeds the results
 *
 * @author matt rajkowski
 * @created 5/4/18 9:45 AM
 */
public class RemoteContentWidget extends GenericWidget {

  static final long serialVersionUID = -8484048371911908893L;
  protected static Log LOG = LogFactory.getLog(RemoteContentWidget.class);

  static String JSP = "/cms/remote_content_wrapper.jsp";
  static String TEMPLATE = "/cms/remote_content_wrapper.html";

  public WidgetContext execute(WidgetContext context) {

    // Use the widget preferences
    String url = context.getPreferences().get("url");
    if (url == null) {
      return null;
    }
    boolean includeTags = Boolean.parseBoolean(context.getPreferences().getOrDefault("includeTags", "true"));
    String selector = StringUtils.trimToNull(context.getPreferences().get("selector"));
    String selectorMatch = context.getPreferences().getOrDefault("selectorMatch", "all");
    boolean includeSelector = Boolean.parseBoolean(context.getPreferences().getOrDefault("includeSelector", "true"));
    String startTag = StringUtils.trimToNull(context.getPreferences().get("startTag"));
    String endTag = StringUtils.trimToNull(context.getPreferences().get("endTag"));

    // Check the cache
    Cache cache = CacheManager.getCache(CacheManager.CONTENT_REMOTE_URL_CACHE);
    String cacheKey = "v2:" + url + "|" + selector + "|" + selectorMatch + "|" + includeSelector + "|" + startTag + "|" + endTag + "|" + includeTags + "|"
        + context.getPreferences().getOrDefault("adjustTable", "false");
    String content = (String) cache.getIfPresent(cacheKey);
    if (content != null) {
      return useReturnType(context, content);
    }

    // Create a wrapper for images
    if (url.endsWith(".gif") || url.endsWith(".png") || url.endsWith(".jpg")) {
      String safeUrl = UrlCommand.sanitizeUrl(url);
      if (safeUrl == null) {
        return null;
      }
      content = "<img src=\"" + safeUrl + "\" />";
      cache.put(cacheKey, content);
      return useReturnType(context, content);
    }

    // Get the remote data, and cache it
    // @todo if this fails we don't want many more requests...
    try {
      long startRequestTime = System.currentTimeMillis();
      String remoteContent = HttpGetCommand.executeUserUrl(url);
      if (StringUtils.isBlank(remoteContent)) {
        return null;
      }
      long endRequestTime = System.currentTimeMillis();
      long totalTime = endRequestTime - startRequestTime;
      LOG.info("Remote request: " + url + " " + totalTime + "ms");

      if (StringUtils.isNotBlank(selector)) {
        try {
          remoteContent = extractSelectedContent(remoteContent, url, selector, selectorMatch, includeSelector);
          if (remoteContent == null) {
            LOG.warn("The content selector '" + selector + "' did not match url: " + url);
            return null;
          }
        } catch (Selector.SelectorParseException e) {
          LOG.warn("Invalid remote content selector '" + selector + "' for url: " + url, e);
          return null;
        }
      } else if (startTag != null && endTag != null) {
        remoteContent = extractMarkedContent(remoteContent, startTag, endTag, includeTags);
        if (remoteContent == null) {
          LOG.warn("The content could not be trimmed for url: " + url);
          return null;
        }
      }

      content = sanitizeRemoteContent(remoteContent, url);
      if (StringUtils.isBlank(content)) {
        return null;
      }

      // Check for additional processing
      if ("true".equals(context.getPreferences().get("adjustTable"))) {
        content = Strings.CI.replace(content, "<table>", "<table class=\"scroll\">");
      }

      cache.put(cacheKey, content);
      return useReturnType(context, content);
    } catch (Exception e) {
      LOG.warn("Could not get content from: " + url, e);
    }
    return null;
  }

  static String extractSelectedContent(String remoteContent, String baseUrl, String selector, String selectorMatch, boolean includeSelector) {
    Document document = Jsoup.parse(remoteContent, baseUrl);
    Elements matches = document.select(selector);
    if (matches.isEmpty()) {
      return null;
    }
    StringBuilder content = new StringBuilder();
    int size = "first".equalsIgnoreCase(selectorMatch) ? 1 : matches.size();
    for (int i = 0; i < size; i++) {
      Element match = matches.get(i);
      if (includeSelector) {
        content.append(match.outerHtml());
      } else {
        content.append(match.html());
      }
    }
    return content.toString();
  }

  static String extractMarkedContent(String remoteContent, String startTag, String endTag, boolean includeTags) {
    int startIdx = remoteContent.indexOf(startTag);
    if (startIdx < 0) {
      return null;
    }
    int endIdx = remoteContent.indexOf(endTag, startIdx + startTag.length());
    if (endIdx < 0) {
      return null;
    }
    if (includeTags) {
      endIdx += endTag.length();
      return remoteContent.substring(startIdx, endIdx);
    }
    return remoteContent.substring(startIdx + startTag.length(), endIdx);
  }

  static String sanitizeRemoteContent(String remoteContent, String baseUrl) {
    Document dirty = Jsoup.parseBodyFragment(remoteContent, baseUrl);
    for (Element element : dirty.select("[href]")) {
      String absoluteUrl = element.absUrl("href");
      if (StringUtils.isNotBlank(absoluteUrl)) {
        element.attr("href", absoluteUrl);
      }
    }
    for (Element element : dirty.select("[src]")) {
      String absoluteUrl = element.absUrl("src");
      if (StringUtils.isNotBlank(absoluteUrl)) {
        element.attr("src", absoluteUrl);
      }
    }

    Document clean = new Cleaner(Safelist.relaxed()).clean(dirty);
    for (Element link : clean.select("a[href]")) {
      link.attr("target", "_blank");
      link.attr("rel", "noopener noreferrer nofollow");
    }

    Document.OutputSettings settings = clean.outputSettings();
    settings.prettyPrint(false);
    settings.escapeMode(Entities.EscapeMode.extended);
    settings.charset("ASCII");
    return clean.body().html();
  }

  private WidgetContext useReturnType(WidgetContext context, String content) {
    // Determine if the content will be wrapped in a JSP
    String title = context.getPreferences().get("title");
    if (title != null) {
      // Wrap in a JSP
      context.getRequest().setAttribute("icon", context.getPreferences().get("icon"));
      context.getRequest().setAttribute("title", context.getPreferences().get("title"));
      context.getRequest().setAttribute("content", content);
      context.setJsp(JSP);
      context.setTemplate(TEMPLATE);
      return context;
    }

    // Output directly
    context.setHtml(content);
    return context;
  }
}
