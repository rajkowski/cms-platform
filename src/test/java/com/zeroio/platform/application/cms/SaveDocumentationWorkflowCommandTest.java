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

package com.zeroio.platform.application.cms;

import java.sql.Date;

import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;

import com.zeroio.platform.domain.model.cms.DocumentationWorkflow;

class SaveDocumentationWorkflowCommandTest {

  @Test
  void calculatesReviewDatesFromEffectiveDate() {
    DocumentationWorkflow workflow = new DocumentationWorkflow();
    workflow.setEffectiveDate(Date.valueOf("2026-01-15"));
    workflow.setPeriodicReviewFrequency(36);
    workflow.setDaysBeforePeriodicReview(180);

    SaveDocumentationWorkflowCommand.calculateReviewDates(workflow);

    Assertions.assertEquals(Date.valueOf("2029-01-15"), workflow.getNextPeriodicReviewDate());
    Assertions.assertEquals(Date.valueOf("2028-07-19"), workflow.getPeriodicReviewStartDate());
  }

  @Test
  void fallsBackToApprovedDateWithoutEffectiveDate() {
    DocumentationWorkflow workflow = new DocumentationWorkflow();
    workflow.setApprovedDate(Date.valueOf("2024-06-01"));
    workflow.setPeriodicReviewFrequency(12);
    workflow.setDaysBeforePeriodicReview(30);

    SaveDocumentationWorkflowCommand.calculateReviewDates(workflow);

    Assertions.assertEquals(Date.valueOf("2025-06-01"), workflow.getNextPeriodicReviewDate());
    Assertions.assertEquals(Date.valueOf("2025-05-02"), workflow.getPeriodicReviewStartDate());
  }
}
