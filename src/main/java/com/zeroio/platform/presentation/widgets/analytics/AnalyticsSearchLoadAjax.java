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

package com.zeroio.platform.presentation.widgets.analytics;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;

import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.fasterxml.jackson.databind.node.ObjectNode;
import com.simisinc.platform.presentation.controller.WidgetContext;
import com.simisinc.platform.presentation.widgets.GenericWidget;
import com.zeroio.platform.application.analytics.AnalyticsDataService;

/**
 * Returns privacy-safe search volume and recent search-term analytics.
 *
 * @author matt rajkowski
 * @created 12/16/26 2:50 PM
 */
public class AnalyticsSearchLoadAjax extends GenericWidget {

  static final long serialVersionUID = -8428048371911908896L;
  private static Log LOG = LogFactory.getLog(AnalyticsSearchLoadAjax.class);

  @Override
  public WidgetContext execute(WidgetContext context) {
    if (!context.hasRole("admin") && !context.hasRole("content-manager") && !context.hasRole("community-manager")) {
      context.setJson("{\"success\":false,\"message\":\"Permission denied\"}");
      context.setSuccess(false);
      return context;
    }

    try {
      LocalDate endDate = LocalDate.now();
      LocalDate startDate = endDate.minusDays(6);
      String range = context.getParameter("range");

      if (range != null && range.contains(",")) {
        String[] parts = range.split(",");
        if (parts.length != 2) {
          throw new DateTimeParseException("Invalid custom date range", range, 0);
        }
        startDate = LocalDate.parse(parts[0].trim());
        endDate = LocalDate.parse(parts[1].trim());
      } else if ("1d".equals(range)) {
        startDate = endDate;
      } else if ("30d".equals(range)) {
        startDate = endDate.minusDays(29);
      } else if ("12m".equals(range)) {
        startDate = endDate.minusMonths(12);
      }

      if (startDate.isAfter(endDate)) {
        throw new DateTimeParseException("Start date must not be after end date", range, 0);
      }

      ObjectNode response = AnalyticsDataService.loadSearchAnalytics(startDate, endDate);
      context.setJson(response.toString());
    } catch (DateTimeParseException e) {
      LOG.warn("Invalid date range for search analytics: " + context.getParameter("range"));
      context.setJson("{\"success\":false,\"message\":\"Invalid date range\"}");
      context.setSuccess(false);
    } catch (Exception e) {
      LOG.error("Error loading search analytics", e);
      context.setJson("{\"success\":false,\"message\":\"Failed to load search analytics\"}");
      context.setSuccess(false);
    }
    return context;
  }
}
