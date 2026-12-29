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

package com.zeroio.platform.presentation.widgets.cms;

import java.sql.Date;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.simisinc.platform.application.DataException;
import com.simisinc.platform.presentation.controller.JsonServiceContext;
import com.simisinc.platform.presentation.services.GenericJsonService;
import com.zeroio.platform.application.cms.SaveDocumentationWorkflowCommand;
import com.zeroio.platform.domain.model.cms.DocumentationWorkflow;
import com.zeroio.platform.infrastructure.permission.Permission;
import com.zeroio.platform.infrastructure.persistence.cms.DocumentationWorkflowRepository;

/**
 * Manages documentation workflow records for the visual content editor.
 *
 * @author matt rajkowski
 * @created 12/28/26 3:15 PM
 */
public class DocumentationWorkflowJsonService extends GenericJsonService {

  static final long serialVersionUID = 1L;
  private static final Log LOG = LogFactory.getLog(DocumentationWorkflowJsonService.class);
  private static final ObjectMapper MAPPER = new ObjectMapper();

  @Override
  public JsonServiceContext get(JsonServiceContext context) {
    if (!Permission.check("cms.documentation-workflow.read", context.getUserSession())) {
      return context.writeError("Permission Denied");
    }
    try {
      String elementType = normalizeElementType(context.getParameter("elementType"));
      long elementId = context.getParameterAsLong("elementId", -1);
      if (StringUtils.isNotBlank(elementType) || elementId > -1) {
        if (StringUtils.isBlank(elementType) || elementId < 0) {
          return context.writeError("Element type and id are required");
        }
        DocumentationWorkflow workflow = DocumentationWorkflowRepository.findByElement(elementType, elementId);
        return context.writeOk(MAPPER.writeValueAsString(workflow == null ? Map.of() : toMap(workflow)));
      }
      List<DocumentationWorkflow> workflows = DocumentationWorkflowRepository.findAll();
      return context.writeOk(MAPPER.writeValueAsString(workflows.stream().map(this::toMap).toList()));
    } catch (Exception e) {
      LOG.error("Unable to load documentation workflow", e);
      return context.writeError("The documentation workflow could not be loaded");
    }
  }

  @Override
  public JsonServiceContext post(JsonServiceContext context) {
    if (!Permission.check("cms.documentation-workflow.save", context.getUserSession())) {
      return context.writeError("Permission Denied");
    }
    try {
      String elementType = normalizeElementType(context.getParameter("elementType"));
      long elementId = context.getParameterAsLong("elementId", -1);
      if (StringUtils.isBlank(elementType) || elementId < 0) {
        return context.writeError("Element type and id are required");
      }

      DocumentationWorkflow workflow = DocumentationWorkflowRepository.findByElement(elementType, elementId);
      if (workflow == null) {
        workflow = new DocumentationWorkflow();
        workflow.setElementType(elementType);
        workflow.setElementId(elementId);
        workflow.setCreatedBy(context.getUserId());
      }
      workflow.setTitle(StringUtils.substring(StringUtils.trimToNull(context.getParameter("title")), 0, 500));
      workflow.setStage(StringUtils.defaultIfBlank(context.getParameter("stage"), DocumentationWorkflow.STAGE_DRAFT));
      workflow.setApprovedDate(parseDate("Approved date", context.getParameter("approvedDate")));
      workflow.setEffectiveDate(parseDate("Effective date", context.getParameter("effectiveDate")));
      workflow.setProposedObsolescenceDate(
          parseDate("Proposed obsolescence date", context.getParameter("proposedObsolescenceDate")));
      workflow.setObsoleteDate(parseDate("Obsolete date", context.getParameter("obsoleteDate")));
      workflow.setObsolescenceApproved("true".equalsIgnoreCase(context.getParameter("obsolescenceApproved")));
      workflow.setPeriodicReviewFrequency(context.getParameterAsInt("periodicReviewFrequency", 36));
      workflow.setDaysBeforePeriodicReview(context.getParameterAsInt("daysBeforePeriodicReview", 180));
      workflow.setNotificationsEnabled(!"false".equalsIgnoreCase(
          StringUtils.defaultIfBlank(context.getParameter("notificationsEnabled"), "true")));
      workflow.setModifiedBy(context.getUserId());

      DocumentationWorkflow saved = SaveDocumentationWorkflowCommand.save(workflow);
      return context.writeOk(MAPPER.writeValueAsString(toMap(saved)));
    } catch (DataException e) {
      return context.writeError(e.getMessage());
    } catch (IllegalArgumentException e) {
      return context.writeError(e.getMessage());
    } catch (Exception e) {
      LOG.error("Unable to save documentation workflow", e);
      return context.writeError("The documentation workflow could not be saved");
    }
  }

  @Override
  public JsonServiceContext delete(JsonServiceContext context) {
    if (!Permission.check("cms.documentation-workflow.save", context.getUserSession())) {
      return context.writeError("Permission Denied");
    }
    String elementType = normalizeElementType(context.getParameter("elementType"));
    long elementId = context.getParameterAsLong("elementId", -1);
    if (StringUtils.isBlank(elementType) || elementId < 0) {
      return context.writeError("Element type and id are required");
    }
    if (!DocumentationWorkflowRepository.remove(elementType, elementId)) {
      return context.writeError("The documentation workflow could not be removed");
    }
    return context.writeOk("{\"removed\":true}");
  }

  private Map<String, Object> toMap(DocumentationWorkflow workflow) {
    Map<String, Object> values = new LinkedHashMap<>();
    values.put("id", workflow.getId());
    values.put("elementType", workflow.getElementType());
    values.put("elementId", workflow.getElementId());
    values.put("title", StringUtils.defaultString(workflow.getTitle()));
    values.put("stage", workflow.getStage());
    values.put("approvedDate", dateValue(workflow.getApprovedDate()));
    values.put("effectiveDate", dateValue(workflow.getEffectiveDate()));
    values.put("proposedObsolescenceDate", dateValue(workflow.getProposedObsolescenceDate()));
    values.put("obsolescenceApproved", workflow.getObsolescenceApproved());
    values.put("obsoleteDate", dateValue(workflow.getObsoleteDate()));
    values.put("periodicReviewFrequency", workflow.getPeriodicReviewFrequency());
    values.put("daysBeforePeriodicReview", workflow.getDaysBeforePeriodicReview());
    values.put("periodicReviewStartDate", dateValue(workflow.getPeriodicReviewStartDate()));
    values.put("nextPeriodicReviewDate", dateValue(workflow.getNextPeriodicReviewDate()));
    values.put("notificationsEnabled", workflow.getNotificationsEnabled());
    return values;
  }

  private String dateValue(Date date) {
    return date == null ? null : date.toString();
  }

  private Date parseDate(String label, String value) {
    String normalized = StringUtils.trimToNull(value);
    if (normalized == null) {
      return null;
    }
    try {
      return Date.valueOf(LocalDate.parse(normalized));
    } catch (DateTimeParseException e) {
      throw new IllegalArgumentException(label + " must use YYYY-MM-DD");
    }
  }

  private String normalizeElementType(String elementType) {
    return StringUtils.lowerCase(StringUtils.trimToNull(elementType));
  }
}
