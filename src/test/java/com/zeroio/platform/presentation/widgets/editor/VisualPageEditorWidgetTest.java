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

package com.zeroio.platform.presentation.widgets.editor;

import static org.mockito.Mockito.mockStatic;

import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.mockito.MockedStatic;

import com.simisinc.platform.WidgetBase;
import com.simisinc.platform.domain.model.cms.WebPage;
import com.simisinc.platform.infrastructure.persistence.cms.WebPageRepository;
import com.zeroio.platform.infrastructure.permission.Permission;

class VisualPageEditorWidgetTest extends WidgetBase {

  @Test
  void derivesWebPageFromTitle() {
    setRoles(widgetContext, CONTENT_MANAGER);
    addQueryParameter(widgetContext, "title", "Something 6");
    addQueryParameter(widgetContext, "mode", "preview");
    try (MockedStatic<Permission> permissions = mockStatic(Permission.class);
        MockedStatic<WebPageRepository> webPages = mockStatic(WebPageRepository.class)) {
      permissions.when(() -> Permission.check("cms.visual-page-editor.access", widgetContext.getUserSession())).thenReturn(true);
      webPages.when(() -> WebPageRepository.findByLink("/something-6")).thenReturn(null);

      new VisualPageEditorWidget().execute(widgetContext);

      WebPage webPage = (WebPage) widgetContext.getRequest().getAttribute("webPage");
      Assertions.assertEquals("/something-6", webPage.getLink());
      Assertions.assertEquals("Something 6", webPage.getTitle());
      webPages.verify(() -> WebPageRepository.findByLink("/something-6"));
    }
  }
}
