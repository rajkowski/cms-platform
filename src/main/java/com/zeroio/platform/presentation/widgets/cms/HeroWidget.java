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

import java.util.regex.Pattern;

import org.apache.commons.lang3.StringUtils;

import com.simisinc.platform.application.cms.ImageUrlCommand;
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

  private static final Pattern CSS_COLOR_PATTERN = Pattern.compile(
      "^(?:#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|[a-zA-Z]+|rgba?\\([0-9.,% /]+\\)|hsla?\\([0-9.,% /+-]+\\))$");

  public WidgetContext execute(WidgetContext context) {
    context.getRequest().setAttribute("title", context.getPreferences().get("title"));
    context.getRequest().setAttribute("subtitle", context.getPreferences().get("subtitle"));
    String imageUrl = context.getPreferences().get("image");
    context.getRequest().setAttribute("image", makeContextLink(context, imageUrl));
    context.getRequest().setAttribute("imageFocalPoint", ImageUrlCommand.getFocalPointPosition(imageUrl));
    context.getRequest().setAttribute("buttonName", context.getPreferences().get("buttonName"));
    context.getRequest().setAttribute("buttonLink", makeContextLink(context, context.getPreferences().get("buttonLink")));
    context.getRequest().setAttribute("heroStyle", makeHeroStyle(context));

    String alignment = context.getPreferences().getOrDefault("alignment", "center");
    if (!"left".equals(alignment) && !"right".equals(alignment)) {
      alignment = "center";
    }
    context.getRequest().setAttribute("alignment", "text-" + alignment);

    String view = context.getPreferences().getOrDefault("view", "default");
    if ("side-by-side".equals(view) || "sideBySide".equals(view)) {
      view = "side-by-side";
    } else {
      view = "";
    }
    context.getRequest().setAttribute("view", view);

    context.setJsp(JSP);
    context.setTemplate(TEMPLATE);
    return context;
  }

  private static String makeHeroStyle(WidgetContext context) {
    StringBuilder style = new StringBuilder();
    String backgroundColor = validColor(context.getPreferences().get("backgroundColor"));
    String gradientStartColor = validColor(context.getPreferences().get("gradientStartColor"));
    String gradientEndColor = validColor(context.getPreferences().get("gradientEndColor"));
    String textColor = validColor(context.getPreferences().get("textColor"));

    if (StringUtils.isNotBlank(gradientStartColor) && StringUtils.isNotBlank(gradientEndColor)) {
      appendStyle(style, "background:linear-gradient(" + validGradientDirection(context.getPreferences().get("gradientDirection"))
          + "," + gradientStartColor + "," + gradientEndColor + ")");
    } else if (StringUtils.isNotBlank(backgroundColor)) {
      appendStyle(style, "background:" + backgroundColor);
    }
    if (StringUtils.isNotBlank(textColor)) {
      appendStyle(style, "color:" + textColor);
    }

    String padding = context.getPreferences().get("padding");
    if (StringUtils.isNotBlank(padding)) {
      try {
        double parsedPadding = Double.parseDouble(padding.trim());
        if (Double.isFinite(parsedPadding)) {
          double verticalPadding = Math.max(0, Math.min(20, parsedPadding));
          appendStyle(style, "--platform-hero-vertical-padding:" + formatCssNumber(verticalPadding) + "rem");
        }
      } catch (NumberFormatException e) {
        // Keep the theme's default padding for invalid user-entered values.
      }
    }

    String overlayOpacity = context.getPreferences().get("overlayOpacity");
    if (StringUtils.isNotBlank(overlayOpacity)) {
      try {
        double parsedOpacity = Double.parseDouble(overlayOpacity.trim());
        if (Double.isFinite(parsedOpacity)) {
          double opacity = Math.max(0, Math.min(100, parsedOpacity)) / 100;
          appendStyle(style, "--platform-hero-overlay-opacity:" + opacity);
        }
      } catch (NumberFormatException e) {
        // Keep the theme's default opacity for invalid user-entered values.
      }
    }
    return style.toString();
  }

  private static String formatCssNumber(double value) {
    if (value == Math.rint(value)) {
      return String.valueOf((long) value);
    }
    return String.valueOf(value);
  }

  private static String validColor(String value) {
    String color = StringUtils.trimToEmpty(value);
    return CSS_COLOR_PATTERN.matcher(color).matches() ? color : "";
  }

  private static String validGradientDirection(String value) {
    String direction = StringUtils.defaultIfBlank(value, "135deg");
    switch (direction) {
      case "90deg":
      case "135deg":
      case "180deg":
      case "225deg":
        return direction;
      default:
        return "135deg";
    }
  }

  private static void appendStyle(StringBuilder style, String declaration) {
    if (style.length() > 0) {
      style.append(';');
    }
    style.append(declaration);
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
