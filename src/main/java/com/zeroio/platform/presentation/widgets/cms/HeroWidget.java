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

package com.zeroio.platform.presentation.widgets.cms;

import org.apache.commons.lang3.StringUtils;

import com.simisinc.platform.presentation.controller.WidgetContext;
import com.simisinc.platform.presentation.widgets.GenericWidget;

/**
 * Displays a prominent page introduction with an optional image and call to action
 *
 * @author matt rajkowski
 * @created 12/4/26 8:40 PM
 */
public class HeroWidget extends GenericWidget {

  static final long serialVersionUID = -8484048371911908893L;

  static String JSP = "/cms/hero.jsp";
  static String TEMPLATE = "/cms/hero.html";

  public WidgetContext execute(WidgetContext context) {
    context.getRequest().setAttribute("title", context.getPreferences().get("title"));
    context.getRequest().setAttribute("subtitle", context.getPreferences().get("subtitle"));
    context.getRequest().setAttribute("image", makeContextLink(context, context.getPreferences().get("image")));
    context.getRequest().setAttribute("buttonName", context.getPreferences().get("buttonName"));
    context.getRequest().setAttribute("buttonLink", makeContextLink(context, context.getPreferences().get("buttonLink")));

    String alignment = context.getPreferences().getOrDefault("alignment", "center");
    if (!"left".equals(alignment) && !"right".equals(alignment)) {
      alignment = "center";
    }
    context.getRequest().setAttribute("alignment", "text-" + alignment);

    context.setJsp(JSP);
    context.setTemplate(TEMPLATE);
    return context;
  }

  private static String makeContextLink(WidgetContext context, String link) {
    if (StringUtils.isBlank(link)) {
      return link;
    }
    String contextPath = StringUtils.defaultString(context.getContextPath());
    if (link.contains("://") || (!StringUtils.isBlank(contextPath) && link.startsWith(contextPath)) || link.startsWith("#")
        || link.startsWith("data:")) {
      return link;
    }
    return contextPath + (link.startsWith("/") ? link : "/" + link);
  }
}
