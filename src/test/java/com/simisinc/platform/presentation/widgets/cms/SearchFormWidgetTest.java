/*
 * Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
 * Copyright 2022 SimIS Inc. (https://www.simiscms.com)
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

import static org.mockito.Mockito.mockStatic;

import java.util.List;

import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;

import com.simisinc.platform.WidgetBase;
import com.simisinc.platform.infrastructure.persistence.cms.WebSearchRepository;
import com.zeroio.platform.presentation.widgets.cms.SearchControlWidget;

/**
 * @author matt rajkowski
 * @created 5/7/2022 8:30 AM
 */
class SearchFormWidgetTest extends WidgetBase {

  @Test
  void modernSearchHasASeparateViewAndDefaultTiming() {
    new SearchControlWidget().execute(widgetContext);
    Assertions.assertEquals("/cms/search-control.jsp", widgetContext.getJsp());
    Assertions.assertEquals(3, widgetContext.getRequest().getAttribute("searchMinChars"));
    Assertions.assertEquals(300, widgetContext.getRequest().getAttribute("searchDebounceMs"));
  }

  @Test
  void modernTimingBoundsUseDocumentedDefaults() {
    widgetContext.getPreferences().put("minChars", "0");
    widgetContext.getPreferences().put("debounceMs", "5001");
    new SearchControlWidget().execute(widgetContext);
    Assertions.assertEquals(3, pageRequest.getAttribute("searchMinChars"));
    Assertions.assertEquals(300, pageRequest.getAttribute("searchDebounceMs"));
  }

  @Test
  void execute() {
    SearchFormWidget widget = new SearchFormWidget();
    try (var webSearches = mockStatic(WebSearchRepository.class)) {
      webSearches.when(() -> WebSearchRepository.findRecentQueries(widgetContext.getUserId(),
          widgetContext.getUserSession().getSessionId())).thenReturn(List.of());
      widget.execute(widgetContext);
    }
    Assertions.assertNotNull(pageRequest.getAttribute("placeholder"));
    Assertions.assertNotNull(pageRequest.getAttribute("expand"));
    Assertions.assertEquals(SearchFormWidget.JSP, widgetContext.getJsp());
  }
}