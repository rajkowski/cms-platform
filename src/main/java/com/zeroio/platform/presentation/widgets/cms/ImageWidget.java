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
 * Displays an image selected from the image library
 *
 * @author matt rajkowski
 * @created 12/4/26 9:30 PM
 */
public class ImageWidget extends GenericWidget {

  static final long serialVersionUID = -8484048371911908893L;

  static String JSP = "/cms/image.jsp";
  static String TEMPLATE = "/cms/image.html";

  @Override
  public WidgetContext execute(WidgetContext context) {
    context.getRequest().setAttribute("image", makeContextLink(context, context.getPreferences().get("image")));
    context.getRequest().setAttribute("alt", context.getPreferences().getOrDefault("alt", ""));
    context.getRequest().setAttribute("caption", context.getPreferences().get("caption"));
    context.getRequest().setAttribute("link", makeContextLink(context, context.getPreferences().get("link")));
    context.getRequest().setAttribute("classData", context.getPreferences().get("class"));

    context.setJsp(JSP);
    context.setTemplate(TEMPLATE);
    return context;
  }

  private static String makeContextLink(WidgetContext context, String link) {
    if (StringUtils.isBlank(link)) {
      return link;
    }
    String contextPath = StringUtils.defaultString(context.getContextPath());
    if (link.contains("://") || link.startsWith("//") || link.startsWith("#") || link.startsWith("data:")
        || (!StringUtils.isBlank(contextPath) && link.startsWith(contextPath))) {
      return link;
    }
    return contextPath + (link.startsWith("/") ? link : "/" + link);
  }
}
