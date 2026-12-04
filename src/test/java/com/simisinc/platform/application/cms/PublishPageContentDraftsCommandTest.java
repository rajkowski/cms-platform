/*
 * Copyright 2026 Matt Rajkowski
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

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.Set;

import org.junit.jupiter.api.Test;

class PublishPageContentDraftsCommandTest {

  @Test
  void extractsUniqueContentWidgetIdsWithoutDuplicates() throws Exception {
    String designerJson = """
        {
          "rows": [{
            "columns": [{
              "widgets": [
                {"type":"content","properties":{"uniqueId":"welcome"}},
                {"type":"contentAccordion","properties":{"uniqueId":"faq"}},
                {"type":"contentTabs","properties":{"tabs":[{"contentUniqueId":"tab-intro"}]}},
                {"type":"content","properties":{"uniqueId":"welcome"}},
                {"type":"collection","properties":{"uniqueId":"products"}}
              ]
            }]
          }]
        }
        """;

    Set<String> uniqueIds = PublishPageContentDraftsCommand.extractContentUniqueIds(designerJson);

    assertEquals(Set.of("welcome", "faq", "tab-intro"), uniqueIds);
  }
}
