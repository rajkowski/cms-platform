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
 * @created 12/4/26 9:30 PM
 */
class ImageWidgetTest extends WidgetBase {

  @Test
  void execute() {
    preferences.put("image", "/assets/img/example.jpg");
    preferences.put("alt", "Example");
    preferences.put("caption", "An example image");
    preferences.put("link", "/example");
    preferences.put("class", "thumbnail");
    preferences.put("display", "cover");
    preferences.put("aspectRatio", "16 / 9");

    ImageWidget widget = new ImageWidget();
    widget.execute(widgetContext);

    Assertions.assertEquals("/assets/img/example.jpg", pageRequest.getAttribute("image"));
    Assertions.assertEquals("Example", pageRequest.getAttribute("alt"));
    Assertions.assertEquals("An example image", pageRequest.getAttribute("caption"));
    Assertions.assertEquals("/example", pageRequest.getAttribute("link"));
    Assertions.assertEquals("thumbnail", pageRequest.getAttribute("classData"));
    Assertions.assertEquals("cover", pageRequest.getAttribute("display"));
    Assertions.assertEquals("16 / 9", pageRequest.getAttribute("aspectRatio"));
    Assertions.assertEquals("50% 50%", pageRequest.getAttribute("imageFocalPoint"));
    Assertions.assertEquals(ImageWidget.JSP, widgetContext.getJsp());
    Assertions.assertEquals(ImageWidget.TEMPLATE, widgetContext.getTemplate());
  }

  @Test
  void preservesExternalUrls() {
    preferences.put("image", "https://example.com/image.jpg");
    preferences.put("link", "//example.com");

    ImageWidget widget = new ImageWidget();
    widget.execute(widgetContext);

    Assertions.assertEquals("https://example.com/image.jpg", pageRequest.getAttribute("image"));
    Assertions.assertEquals("//example.com", pageRequest.getAttribute("link"));
  }
}
