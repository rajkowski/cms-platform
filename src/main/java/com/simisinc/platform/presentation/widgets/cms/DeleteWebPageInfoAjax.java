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

import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.simisinc.platform.domain.model.cms.WebPage;
import com.simisinc.platform.infrastructure.persistence.cms.WebPageRepository;
import com.simisinc.platform.presentation.controller.JsonServiceContext;
import com.simisinc.platform.presentation.services.GenericJsonService;
import com.zeroio.platform.infrastructure.permission.Permission;

/**
 * Deletes a web page from the visual hierarchy editor.
 */
public class DeleteWebPageInfoAjax extends GenericJsonService {

  static final long serialVersionUID = -8484048371911908896L;
  private static Log LOG = LogFactory.getLog(DeleteWebPageInfoAjax.class);

  public JsonServiceContext post(JsonServiceContext context) {
    if (!context.hasRole("admin")
        || !Permission.check("cms.web-page.delete", context.getUserSession())) {
      LOG.debug("No permission to: " + DeleteWebPageInfoAjax.class.getSimpleName());
      return context.writeError("Permission Denied");
    }

    long pageId = context.getParameterAsLong("id", -1);
    if (pageId <= 0) {
      return context.writeError("Page ID is required");
    }

    WebPage page = WebPageRepository.findById(pageId);
    if (page == null) {
      return context.writeError("Page not found");
    }

    try {
      if (!WebPageRepository.remove(page)) {
        return context.writeError("Failed to delete page");
      }
      return context.writeOk("{\"message\":\"Page deleted\"}", null);
    } catch (Exception e) {
      LOG.error("Error deleting web page " + pageId + ": " + e.getMessage(), e);
      return context.writeError("Unable to delete page");
    }
  }
}
