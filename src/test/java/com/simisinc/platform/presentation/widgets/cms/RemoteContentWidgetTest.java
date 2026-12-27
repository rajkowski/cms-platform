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

package com.simisinc.platform.presentation.widgets.cms;

import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;

class RemoteContentWidgetTest {

  @Test
  void extractsSelectedContent() {
    String remote = "<html><body><article id=\"main\"><p>One</p></article><article><p>Two</p></article></body></html>";

    String first = RemoteContentWidget.extractSelectedContent(remote, "https://example.com/news", "article", "first", false);
    String all = RemoteContentWidget.extractSelectedContent(remote, "https://example.com/news", "article", "all", true);

    Assertions.assertEquals("<p>One</p>", first);
    Assertions.assertTrue(all.contains("<article id=\"main\">"));
    Assertions.assertTrue(all.contains("<p>Two</p>"));
  }

  @Test
  void extractsLegacyMarkedContent() {
    String remote = "<p>Before</p><!-- start --><p>Selected</p><!-- end --><p>After</p>";

    Assertions.assertEquals("<!-- start --><p>Selected</p><!-- end -->",
        RemoteContentWidget.extractMarkedContent(remote, "<!-- start -->", "<!-- end -->", true));
    Assertions.assertEquals("<p>Selected</p>",
        RemoteContentWidget.extractMarkedContent(remote, "<!-- start -->", "<!-- end -->", false));
    Assertions.assertNull(RemoteContentWidget.extractMarkedContent(remote, "<!-- missing -->", "<!-- end -->", true));
  }

  @Test
  void sanitizesRemoteMarkupAndResolvesUrls() {
    String remote = "<div><span style=\"color:red\" onclick=\"alert(1)\">Hello</span>"
        + "<script>alert(1)</script><a href=\"/story\">Story</a>"
        + "<img src=\"/image.jpg\" onerror=\"alert(1)\" /><iframe src=\"https://evil.example\"></iframe></div>";

    String content = RemoteContentWidget.sanitizeRemoteContent(remote, "https://example.com/news");

    Assertions.assertTrue(content.contains("<span>Hello</span>"));
    Assertions.assertTrue(content.contains("href=\"https://example.com/story\""));
    Assertions.assertTrue(content.contains("src=\"https://example.com/image.jpg\""));
    Assertions.assertTrue(content.contains("rel=\"noopener noreferrer nofollow\""));
    Assertions.assertFalse(content.contains("<script"));
    Assertions.assertFalse(content.contains("<iframe"));
    Assertions.assertFalse(content.contains("onclick"));
    Assertions.assertFalse(content.contains("onerror"));
    Assertions.assertFalse(content.contains("style="));
  }
}
