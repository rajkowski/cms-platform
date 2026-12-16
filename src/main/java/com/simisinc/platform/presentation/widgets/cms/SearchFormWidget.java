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

import java.util.List;

import com.simisinc.platform.infrastructure.persistence.cms.WebSearchRepository;
import com.simisinc.platform.presentation.controller.WidgetContext;
import com.simisinc.platform.presentation.widgets.GenericWidget;

/**
 * Displays a button, optionally with text and input form, to search the site
 *
 * @author matt rajkowski
 * @created 1/19/21 10:11 PM
 */
public class SearchFormWidget extends GenericWidget {

  static final long serialVersionUID = -8484048371911908893L;

  static String JSP = "/cms/search-form.jsp";

  public WidgetContext execute(WidgetContext context) {
    // Common attributes
    context.getRequest().setAttribute("icon", context.getPreferences().get("icon"));
    context.getRequest().setAttribute("title", context.getPreferences().get("title"));

    // Preferences
    context.getRequest().setAttribute("placeholder", context.getPreferences().getOrDefault("placeholder", "Search"));
    context.getRequest().setAttribute("linkText", context.getPreferences().get("linkText"));
    context.getRequest().setAttribute("expand", context.getPreferences().getOrDefault("expand", "false"));
    context.getRequest().setAttribute("advancedSearch", context.getPreferences().get("advancedSearch"));

    List<String> searchHistoryList = WebSearchRepository.findRecentQueries(
        context.getUserId(), context.getUserSession().getSessionId());
    context.getRequest().setAttribute("searchHistoryList", searchHistoryList);

    // Show the JSP
    context.setJsp(JSP);
    return context;
  }
}
