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

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;

import com.simisinc.platform.domain.model.cms.WebPage;
import com.simisinc.platform.infrastructure.persistence.cms.WebPageRepository;
import com.simisinc.platform.presentation.controller.JsonServiceContext;
import com.zeroio.platform.infrastructure.permission.Permission;

class DeleteWebPageInfoAjaxTest {

  @Test
  void deletesPageForAuthorizedAdmin() {
    JsonServiceContext context = mock(JsonServiceContext.class);
    WebPage page = new WebPage();
    page.setId(7);
    when(context.hasRole("admin")).thenReturn(true);
    when(context.getParameterAsLong("id", -1)).thenReturn(7L);

    try (var permissions = mockStatic(Permission.class);
        var pages = mockStatic(WebPageRepository.class)) {
      permissions.when(() -> Permission.check("cms.web-page.delete", null)).thenReturn(true);
      pages.when(() -> WebPageRepository.findById(7)).thenReturn(page);
      pages.when(() -> WebPageRepository.remove(page)).thenReturn(true);

      new DeleteWebPageInfoAjax().post(context);

      pages.verify(() -> WebPageRepository.remove(page));
      verify(context).writeOk(org.mockito.ArgumentMatchers.contains("Page deleted"), org.mockito.ArgumentMatchers.isNull());
    }
  }

  @Test
  void rejectsNonAdminBeforeLoadingPage() {
    JsonServiceContext context = mock(JsonServiceContext.class);
    try (var pages = mockStatic(WebPageRepository.class)) {
      new DeleteWebPageInfoAjax().post(context);

      pages.verify(() -> WebPageRepository.findById(org.mockito.ArgumentMatchers.anyLong()), never());
      verify(context).writeError("Permission Denied");
    }
  }
}
