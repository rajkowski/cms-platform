/*
 * Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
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

import java.util.List;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.lang3.math.NumberUtils;

import com.simisinc.platform.application.cms.ContentHtmlCommand;
import com.simisinc.platform.presentation.controller.WidgetContext;
import com.simisinc.platform.presentation.widgets.GenericWidget;

/**
 * Displays slider based on content from the content repository or from embedded HTML
 *
 * @author matt rajkowski
 * @created 4/6/18 9:26 PM
 */
public class ContentSliderWidget extends GenericWidget {

  static final long serialVersionUID = -8484048371911908893L;

  static String JSP = "/cms/content-card-slider.jsp";
  static String TEMPLATE = "/cms/content-card-slider.html";

  public WidgetContext execute(WidgetContext context) {

    // Common attributes
    context.getRequest().setAttribute("icon", context.getPreferences().get("icon"));
    context.getRequest().setAttribute("title", context.getPreferences().get("title"));

    // Determine if the editor button is shown
    if (ContentHtmlCommand.canEditContent(context)) {
      context.getRequest().setAttribute("showEditor", "true");
      context.getRequest().setAttribute("returnPage", context.getRequest().getRequestURI());
    }

    // Look for saved content using preferences:uniqueId, preferences:html
    // Set the html editor if the user has permission
    String html = ContentHtmlCommand.getHtmlFromPreferences(context);

    // A message is being shown to the content manager
    if (context.hasJsp()) {
      return context;
    }

    // No content is being shown because it's not set
    if (StringUtils.isBlank(html)) {
      return null;
    }

    // Preferences
    context.getRequest().setAttribute("carouselClass", context.getPreferences().get("carouselClass"));
    context.getRequest().setAttribute("showControls", context.getPreferences().getOrDefault("showControls", "true"));
    context.getRequest().setAttribute("showLeftControl",
        context.getPreferences().getOrDefault("showLeftControl", "true"));
    context.getRequest().setAttribute("showRightControl",
        context.getPreferences().getOrDefault("showRightControl", "true"));
    context.getRequest().setAttribute("showPagination",
        context.getPreferences().getOrDefault("showPagination", "true"));
    context.getRequest().setAttribute("paginationType",
        "fraction".equalsIgnoreCase(context.getPreference("paginationType")) ? "fraction" : "bullets");
    context.getRequest().setAttribute("centerSlidesHorizontally",
        getBooleanPreference(context, "centerSlidesHorizontally", "false"));
    context.getRequest().setAttribute("centerSlidesVertically",
        getBooleanPreference(context, "centerSlidesVertically", "false"));
    context.getRequest().setAttribute("loop",
        getBooleanPreference(context, "loop", "true"));
    context.getRequest().setAttribute("autoplayDelay",
        getIntegerPreference(context, "autoplayDelay", -1, -1, 86400000));
    context.getRequest().setAttribute("sliderView",
        "modern".equalsIgnoreCase(context.getPreference("view")) ? "modern" : "classic");
    context.getRequest().setAttribute("slidesPerGroup",
        getIntegerPreference(context, "slidesPerGroup", 1, 1, 100));
    context.getRequest().setAttribute("slideRows",
        getIntegerPreference(context, "rows",
            NumberUtils.toInt(context.getPreference("slideRows"), 1), 1, 20));
    context.getRequest().setAttribute("direction",
        "vertical".equalsIgnoreCase(context.getPreference("direction")) ? "vertical" : "horizontal");
    context.getRequest().setAttribute("grabCursor",
        getBooleanPreference(context,
            StringUtils.isNotBlank(context.getPreference("grabCursor")) ? "grabCursor" : "showGrabCursor",
            "false"));
    context.getRequest().setAttribute("spaceBetween",
        getIntegerPreference(context, "spaceBetween", 15, 0, 500));
    context.getRequest().setAttribute("transitionDuration",
        getIntegerPreference(context,
            StringUtils.isNotBlank(context.getPreference("transitionDuration")) ? "transitionDuration" : "speed",
            300, 0, 10000));

    // Split the content into arrays, based mostly on <hr>
    List<String> cardList = ContentHtmlCommand.extractCardsFromHtml(context, html, null);
    context.getRequest().setAttribute("cardList", cardList);

    context.getRequest().setAttribute("cardClass", context.getPreferences().get("cardClass"));
    context.setJsp(JSP);
    context.setTemplate(TEMPLATE);
    return context;
  }

  public WidgetContext action(WidgetContext context) {
    // Publish or Delete content based on the browser action
    return ContentHtmlCommand.performWebAction(context);
  }

  private static String getBooleanPreference(WidgetContext context, String name, String defaultValue) {
    return "false".equalsIgnoreCase(context.getPreferences().getOrDefault(name, defaultValue)) ? "false" : "true";
  }

  private static String getIntegerPreference(WidgetContext context, String name, int defaultValue, int min, int max) {
    int value = NumberUtils.toInt(context.getPreferences().get(name), defaultValue);
    return String.valueOf(Math.max(min, Math.min(max, value)));
  }
}
