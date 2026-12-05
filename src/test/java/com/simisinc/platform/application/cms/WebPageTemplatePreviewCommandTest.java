/*
 * Copyright 2026 SimIS Inc. (https://www.simiscms.com)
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

package com.simisinc.platform.application.cms;

import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;

/**
 * Tests the template wireframe preview
 *
 * @author matt rajkowski
 * @created 12/5/26 4:30 PM
 */
class WebPageTemplatePreviewCommandTest {

  @Test
  void testSectionsColumnsAndWidgets() {
    String xml = "<page><section><column class=\"small-12 callout\"><widget name=\"content\"/></column></section>"
        + "<section><column class=\"medium-6 cell\"><widget name=\"form\"/><widget name=\"content\"/></column>"
        + "<column class=\"medium-6 cell\"/></section></page>";
    Assertions.assertEquals(
        "[[{\"span\":12,\"widgets\":[\"content\"]}],[{\"span\":6,\"widgets\":[\"form\",\"content\"]},{\"span\":6,\"widgets\":[]}]]",
        WebPageTemplatePreviewCommand.toJson(xml));
  }

  @Test
  void testInvalidOrUnsafeXmlReturnsEmpty() {
    Assertions.assertEquals("[]", WebPageTemplatePreviewCommand.toJson(null));
    Assertions.assertEquals("[]", WebPageTemplatePreviewCommand.toJson("<page><section>"));
    Assertions.assertEquals("[]", WebPageTemplatePreviewCommand.toJson("<!DOCTYPE a [<!ENTITY x SYSTEM \"file:///etc/passwd\">]><page><section><column/></section></page>"));
  }
}
