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
package com.zeroio.platform.presentation.services;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class AIPageJsonServiceTest {

  @Test
  void parsesFencedProviderResponse() throws Exception {
    String xml = "<page editor=\"visual-page-editor\"><section><column class=\"small-12\"><widget name=\"content\" id=\"intro\">"
        + "<html>&lt;h1&gt;Welcome&lt;/h1&gt;</html></widget></column></section></page>";
    AIPageJsonService.GeneratedPage page = AIPageJsonService.parseGeneratedPage(
        "```json\n{\"xml\":\"" + xml.replace("\"", "\\\"") + "\",\"css\":\".ai-hero { padding: 2rem; }\"}\n```");

    assertEquals(xml, page.xml());
    assertEquals(".ai-hero { padding: 2rem; }", page.css());
  }

  @Test
  void extractsJsonFromProviderExplanation() throws Exception {
    String answer = "Here is the page layout you requested:\n"
        + "{\"xml\":\"<page><section><column class=\\\"small-12\\\"><widget name=\\\"content\\\" id=\\\"intro\\\">"
        + "<html>Welcome</html></widget></column></section></page>\","
        + "\"css\":\".intro { color: navy; }\"}\nLet me know if you want changes.";

    AIPageJsonService.GeneratedPage page = AIPageJsonService.parseGeneratedPage(answer);

    assertEquals(".intro { color: navy; }", page.css());
  }

  @Test
  void convertsNestedDesignerJsonToPageXml() throws Exception {
    String answer = "Here is the design:\n{\"designRequest\":{"
        + "\"xml\":\"{\\\"page\\\":{\\\"sections\\\":[{\\\"class\\\":\\\"small-12\\\","
        + "\\\"widgets\\\":[{\\\"type\\\":\\\"hero\\\",\\\"id\\\":\\\"hero1\\\","
        + "\\\"properties\\\":{\\\"title\\\":\\\"Welcome\\\"}}]}]}}\","
        + "\"css\":\".hero { padding: 2rem; }\"}}";

    AIPageJsonService.GeneratedPage page = AIPageJsonService.parseGeneratedPage(answer);

    assertTrue(page.xml().startsWith("<page"));
    assertTrue(page.xml().contains("<widget name=\"hero\" id=\"hero1\">"));
    assertEquals(".hero { padding: 2rem; }", page.css());
  }

  @Test
  void normalizesHtmlLikeWidgetMarkupToEditorXml() throws Exception {
    String answer = "{\"xml\":\"<page><sections><section class=\\\"grid-container\\\">"
        + "<div class=\\\"grid-x\\\"><div class=\\\"medium-6 cell\\\"><widget id=\\\"hero\\\" data-alignment=\\\"center\\\">"
        + "<title>Welcome</title></widget></div><div class=\\\"medium-6 cell\\\">"
        + "<widget id=\\\"contentSlider\\\" data-view=\\\"modern\\\"><title>Subjects</title>"
        + "<html><h3>Subject 1</h3><p>Grade A</p></html><html><h3>Subject 2</h3><p>Grade B</p></html>"
        + "</widget></div></div></section></sections></page>\",\"css\":\".hero { padding: 2rem; }\"}";

    AIPageJsonService.GeneratedPage page = AIPageJsonService.parseGeneratedPage(answer);

    assertTrue(page.xml().contains("<section>"));
    assertTrue(page.xml().contains("<column class=\"small-12 medium-6\">"));
    assertTrue(page.xml().contains("<widget name=\"hero\" id=\"hero\">"));
    assertTrue(page.xml().contains("<widget name=\"contentSlider\" id=\"contentSlider\">"));
    assertTrue(page.xml().contains("<alignment>center</alignment>"));
  }

  @Test
  void repairsBareAmpersandsInGeneratedXmlText() throws Exception {
    String answer = "{\"xml\":\"<page><section><column class=\\\"small-12\\\">"
        + "<widget name=\\\"hero\\\" id=\\\"hero-1\\\"><title>Courses & Grades</title></widget>"
        + "</column></section></page>\",\"css\":\"\"}";

    AIPageJsonService.GeneratedPage page = AIPageJsonService.parseGeneratedPage(answer);

    assertTrue(page.xml().contains("<title>Courses &amp; Grades</title>"));
  }

  @Test
  void rejectsAnythingOtherThanPageXml() throws Exception {
    assertThrows(IllegalArgumentException.class,
        () -> AIPageJsonService.parseGeneratedPage("{\"xml\":\"<section />\",\"css\":\"\"}"));
  }

  @Test
  void rejectsXmlWithExternalDocumentType() {
    String answer = "{\"xml\":\"<!DOCTYPE page [<!ENTITY xxe SYSTEM 'file:///etc/passwd'>]><page>&xxe;</page>\","
        + "\"css\":\"\"}";
    assertThrows(Exception.class, () -> AIPageJsonService.parseGeneratedPage(answer));
  }

  @Test
  void rejectsCssThatLoadsExternalResources() {
    String answer = "{\"xml\":\"<page />\",\"css\":\".hero { background: url(https://example.com/image.jpg); }\"}";
    assertThrows(IllegalArgumentException.class, () -> AIPageJsonService.parseGeneratedPage(answer));
  }
}
