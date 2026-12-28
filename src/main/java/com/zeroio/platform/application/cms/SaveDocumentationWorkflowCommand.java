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
import java.time.LocalDate;
import java.util.Set;

import org.apache.commons.lang3.StringUtils;

import com.simisinc.platform.application.DataException;
import com.zeroio.platform.domain.model.cms.DocumentationWorkflow;
import com.zeroio.platform.infrastructure.persistence.cms.DocumentationWorkflowRepository;

/**
 * Validates and saves central documentation workflow state.
 *
 * @author matt rajkowski
 * @created 12/28/26 2:40 PM
 */
public class SaveDocumentationWorkflowCommand {

  private static final Set<String> STAGES = Set.of(
      DocumentationWorkflow.STAGE_DRAFT,
      DocumentationWorkflow.STAGE_REVIEW,
      DocumentationWorkflow.STAGE_APPROVAL,
      DocumentationWorkflow.STAGE_ISSUED,
      DocumentationWorkflow.STAGE_EFFECTIVE,
      DocumentationWorkflow.STAGE_OBSOLETE);

  public static DocumentationWorkflow save(DocumentationWorkflow workflow) throws DataException {
    if (workflow == null) {
      throw new DataException("The documentation workflow is required");
    }
    workflow.setElementType(StringUtils.lowerCase(StringUtils.trimToNull(workflow.getElementType())));
    if (StringUtils.isBlank(workflow.getElementType()) || workflow.getElementType().length() > 100) {
      throw new DataException("A valid element type is required");
    }
    if (workflow.getElementId() < 0) {
      throw new DataException("A valid element id is required");
    }
    if (!STAGES.contains(workflow.getStage())) {
      throw new DataException("The documentation stage is invalid");
    }
    if (workflow.getPeriodicReviewFrequency() <= 0) {
      throw new DataException("The review frequency must be greater than zero");
    }
    if (workflow.getDaysBeforePeriodicReview() < 0) {
      throw new DataException("The review lead time cannot be negative");
    }
    if (workflow.getPeriodicReviewFrequency() > 1200) {
      throw new DataException("The review frequency is too large");
    }
    if (workflow.getObsolescenceApproved() && workflow.getProposedObsolescenceDate() == null
        && workflow.getObsoleteDate() == null) {
      throw new DataException("An obsolescence date is required when obsolescence is approved");
    }
    if (workflow.getObsoleteDate() != null) {
      workflow.setStage(DocumentationWorkflow.STAGE_OBSOLETE);
    }

    calculateReviewDates(workflow);
    DocumentationWorkflow saved = DocumentationWorkflowRepository.save(workflow);
    if (saved == null) {
      throw new DataException("The documentation workflow could not be saved");
    }
    return saved;
  }

  public static void calculateReviewDates(DocumentationWorkflow workflow) {
    LocalDate baseline = workflow.getEffectiveDate() != null
        ? workflow.getEffectiveDate().toLocalDate()
        : workflow.getApprovedDate() != null ? workflow.getApprovedDate().toLocalDate() : LocalDate.now();
    LocalDate nextReview = baseline.plusMonths(workflow.getPeriodicReviewFrequency());
    workflow.setNextPeriodicReviewDate(Date.valueOf(nextReview));
    workflow.setPeriodicReviewStartDate(
        Date.valueOf(nextReview.minusDays(workflow.getDaysBeforePeriodicReview())));
  }
}
