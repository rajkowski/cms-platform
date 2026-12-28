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
package com.zeroio.platform.presentation.widgets.userprofile;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import com.github.rajkowski.database.DataConstraints;
import com.simisinc.platform.domain.model.User;
import com.simisinc.platform.domain.model.xapi.XapiStatement;
import com.simisinc.platform.infrastructure.persistence.xapi.XapiStatementRepository;
import com.simisinc.platform.infrastructure.persistence.xapi.XapiStatementSpecification;
import com.simisinc.platform.presentation.controller.WidgetContext;
import com.simisinc.platform.presentation.widgets.GenericWidget;

/**
 * Shows activity statistics for the logged-in user.
 *
 * @author matt rajkowski
 * @created 12/28/26 8:00 AM
 */
public class MyActivityDashboardWidget extends GenericWidget {

  static final long serialVersionUID = -8420859528509412792L;

  static String JSP = "/userProfile/my-activity-dashboard.jsp";

  @Override
  public WidgetContext execute(WidgetContext context) {
    if (!context.getUserSession().isLoggedIn()) {
      return null;
    }

    User user = context.getUserSession().getUser();
    DataConstraints constraints = new DataConstraints(1, 50);
    constraints.setColumnToSortBy("occurred_at", "desc");

    XapiStatementSpecification specification = new XapiStatementSpecification();
    specification.setActorId(user.getId());
    List<XapiStatement> statementList = XapiStatementRepository.findAll(specification, constraints);

    int contributionCount = 0;
    int recentContributionCount = 0;
    Set<LocalDate> activeDays = new HashSet<>();
    Instant recentCutoff = Instant.now().minus(30, ChronoUnit.DAYS);
    if (statementList != null) {
      for (XapiStatement statement : statementList) {
        contributionCount++;
        Instant activityInstant = MyActivityWidget.getActivityInstant(statement);
        if (activityInstant == null) {
          continue;
        }
        if (!activityInstant.isBefore(recentCutoff)) {
          recentContributionCount++;
        }
        activeDays.add(activityInstant.atZone(ZoneId.systemDefault()).toLocalDate());
      }
    }

    context.getRequest().setAttribute("contributionCount", contributionCount);
    context.getRequest().setAttribute("recentContributionCount", recentContributionCount);
    context.getRequest().setAttribute("activeDayCount", activeDays.size());
    context.setJsp(JSP);
    return context;
  }
}
