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

    HeroWidget widget = new HeroWidget();
    widget.execute(widgetContext);

    Assertions.assertEquals("Welcome", pageRequest.getAttribute("title"));
    Assertions.assertEquals("/assets/hero.jpg", pageRequest.getAttribute("image"));
    Assertions.assertEquals("/about", pageRequest.getAttribute("buttonLink"));
    Assertions.assertEquals("text-left", pageRequest.getAttribute("alignment"));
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
}
