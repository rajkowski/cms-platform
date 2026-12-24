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

import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;

import com.simisinc.platform.WidgetBase;

/**
 * @author matt rajkowski
 * @created 12/4/26 8:40 PM
 */
class HeroWidgetTest extends WidgetBase {

  @Test
  void execute() {
    preferences.put("title", "Welcome");
    preferences.put("subtitle", "Start here");
    preferences.put("image", "/assets/hero.jpg");
    preferences.put("buttonName", "Learn more");
    preferences.put("buttonLink", "/about");
    preferences.put("alignment", "left");
    preferences.put("backgroundColor", "#334155");
    preferences.put("gradientStartColor", "#0f172a");
    preferences.put("gradientEndColor", "rgba(59, 130, 246, 0.8)");
    preferences.put("gradientDirection", "90deg");
    preferences.put("textColor", "#ffffff");
    preferences.put("view", "side-by-side");
    preferences.put("padding", "7.5");
    preferences.put("overlayOpacity", "60");

    HeroWidget widget = new HeroWidget();
    widget.execute(widgetContext);

    Assertions.assertEquals("Welcome", pageRequest.getAttribute("title"));
    Assertions.assertEquals("/assets/hero.jpg", pageRequest.getAttribute("image"));
    Assertions.assertEquals("50% 50%", pageRequest.getAttribute("imageFocalPoint"));
    Assertions.assertEquals("/about", pageRequest.getAttribute("buttonLink"));
    Assertions.assertEquals("text-left", pageRequest.getAttribute("alignment"));
    Assertions.assertEquals("side-by-side", pageRequest.getAttribute("view"));
    Assertions.assertEquals(
        "background:linear-gradient(90deg,#0f172a,rgba(59, 130, 246, 0.8));color:#ffffff;--platform-hero-vertical-padding:7.5rem;--platform-hero-overlay-opacity:0.6",
        pageRequest.getAttribute("heroStyle"));
    Assertions.assertEquals(HeroWidget.JSP, widgetContext.getJsp());
    Assertions.assertEquals(HeroWidget.TEMPLATE, widgetContext.getTemplate());
  }

  @Test
  void defaultsInvalidAlignmentToCenter() {
    preferences.put("alignment", "invalid");

    HeroWidget widget = new HeroWidget();
    widget.execute(widgetContext);

    Assertions.assertEquals("text-center", pageRequest.getAttribute("alignment"));
  }

  @Test
  void usesSolidBackgroundAndClampsOverlayOpacity() {
    preferences.put("backgroundColor", "#123456");
    preferences.put("gradientStartColor", "invalid;color:red");
    preferences.put("gradientEndColor", "#abcdef");
    preferences.put("textColor", "white");
    preferences.put("overlayOpacity", "250");

    HeroWidget widget = new HeroWidget();
    widget.execute(widgetContext);

    Assertions.assertEquals("background:#123456;color:white;--platform-hero-overlay-opacity:1.0",
        pageRequest.getAttribute("heroStyle"));
  }

  @Test
  void ignoresInvalidStyleValues() {
    preferences.put("backgroundColor", "red;position:absolute");
    preferences.put("textColor", "var(--theme-color)");
    preferences.put("overlayOpacity", "unknown");
    preferences.put("padding", "unknown");
    preferences.put("gradientDirection", "invalid");

    HeroWidget widget = new HeroWidget();
    widget.execute(widgetContext);

    Assertions.assertEquals("", pageRequest.getAttribute("heroStyle"));
  }

  @Test
  void ignoresNonFiniteOverlayOpacity() {
    preferences.put("overlayOpacity", "NaN");

    HeroWidget widget = new HeroWidget();
    widget.execute(widgetContext);

    Assertions.assertEquals("", pageRequest.getAttribute("heroStyle"));
  }

  @Test
  void defaultsInvalidViewAndClampsPadding() {
    preferences.put("view", "invalid");
    preferences.put("padding", "50");

    HeroWidget widget = new HeroWidget();
    widget.execute(widgetContext);

    Assertions.assertEquals("", pageRequest.getAttribute("view"));
    Assertions.assertEquals("--platform-hero-vertical-padding:20rem", pageRequest.getAttribute("heroStyle"));
  }
}
