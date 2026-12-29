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

package com.zeroio.platform.infrastructure.persistence.cms;

import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.List;

import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.github.rajkowski.database.DB;
import com.github.rajkowski.database.Insert;
import com.github.rajkowski.database.Update;
import com.zeroio.platform.domain.model.cms.DocumentationWorkflow;

/**
 * Persists central documentation lifecycle metadata.
 *
 * @author matt rajkowski
 * @created 12/28/26 2:35 PM
 */
public class DocumentationWorkflowRepository {

  private static final Log LOG = LogFactory.getLog(DocumentationWorkflowRepository.class);
  private static final String TABLE_NAME = "documentation_workflows";

  public static DocumentationWorkflow findByElement(String elementType, long elementId) {
    if (elementType == null || elementId < 0) {
      return null;
    }
    return DB.SELECT(TABLE_NAME + ".*")
        .FROM(TABLE_NAME)
        .WHERE("element_type = ? AND element_id = ?", elementType, elementId)
        .returnRecord(DocumentationWorkflowRepository::buildRecord);
  }

  public static List<DocumentationWorkflow> findAll() {
    return DB.SELECT(TABLE_NAME + ".*")
        .FROM(TABLE_NAME)
        .ORDER_BY("modified DESC, workflow_id DESC")
        .returnDataResult(DocumentationWorkflowRepository::buildRecord)
        .getRecords();
  }

  public static DocumentationWorkflow save(DocumentationWorkflow record) {
    DocumentationWorkflow existing = record.getId() > -1
        ? record
        : findByElement(record.getElementType(), record.getElementId());
    if (existing == null) {
      return add(record);
    }
    record.setId(existing.getId());
    return update(record);
  }

  private static DocumentationWorkflow add(DocumentationWorkflow record) {
    Insert insert = DB.INSERT().INTO(TABLE_NAME)
        .FIELD("element_type", record.getElementType())
        .FIELD("element_id", record.getElementId())
        .FIELD("title", record.getTitle())
        .FIELD("stage", record.getStage())
        .FIELD("approved_date", asTimestamp(record.getApprovedDate()))
        .FIELD("effective_date", asTimestamp(record.getEffectiveDate()))
        .FIELD("proposed_obsolescence_date", asTimestamp(record.getProposedObsolescenceDate()))
        .FIELD("obsolescence_approved", record.getObsolescenceApproved())
        .FIELD("obsolete_date", asTimestamp(record.getObsoleteDate()))
        .FIELD("periodic_review_frequency", record.getPeriodicReviewFrequency())
        .FIELD("days_before_periodic_review", record.getDaysBeforePeriodicReview())
        .FIELD("periodic_review_start_date", asTimestamp(record.getPeriodicReviewStartDate()))
        .FIELD("next_periodic_review_date", asTimestamp(record.getNextPeriodicReviewDate()))
        .FIELD("notifications_enabled", record.getNotificationsEnabled())
        .FIELD("created_by", record.getCreatedBy())
        .FIELD("modified_by", record.getModifiedBy());
    record.setId(insert.execute());
    if (record.getId() == -1L) {
      LOG.error("A documentation workflow id was not set");
      return null;
    }
    addHistory(record, null, "Documentation workflow created");
    ensurePeriodicReviewNotification(record);
    return record;
  }

  private static DocumentationWorkflow update(DocumentationWorkflow record) {
    DocumentationWorkflow previous = DB.SELECT("stage")
        .FROM(TABLE_NAME)
        .WHERE("workflow_id = ?", record.getId())
        .returnRecord(DocumentationWorkflowRepository::buildStageRecord);
    Update update = DB.UPDATE(TABLE_NAME)
        .SET("title", record.getTitle())
        .SET("stage", record.getStage())
        .SET("approved_date", asTimestamp(record.getApprovedDate()))
        .SET("effective_date", asTimestamp(record.getEffectiveDate()))
        .SET("proposed_obsolescence_date", asTimestamp(record.getProposedObsolescenceDate()))
        .SET("obsolescence_approved", record.getObsolescenceApproved())
        .SET("obsolete_date", asTimestamp(record.getObsoleteDate()))
        .SET("periodic_review_frequency", record.getPeriodicReviewFrequency())
        .SET("days_before_periodic_review", record.getDaysBeforePeriodicReview())
        .SET("periodic_review_start_date", asTimestamp(record.getPeriodicReviewStartDate()))
        .SET("next_periodic_review_date", asTimestamp(record.getNextPeriodicReviewDate()))
        .SET("notifications_enabled", record.getNotificationsEnabled())
        .SET("modified_by", record.getModifiedBy())
        .SET("modified = CURRENT_TIMESTAMP");
    if (!update.WHERE("workflow_id = ?", record.getId()).execute()) {
      LOG.error("The documentation workflow update failed");
      return null;
    }
    String previousStage = previous == null ? null : previous.getStage();
    if (!record.getStage().equals(previousStage)) {
      addHistory(record, previousStage, null);
    }
    ensurePeriodicReviewNotification(record);
    return record;
  }

  public static boolean remove(String elementType, long elementId) {
    return DB.DELETE()
        .FROM(TABLE_NAME)
        .WHERE("element_type = ? AND element_id = ?", elementType, elementId)
        .execute();
  }

  private static void addHistory(DocumentationWorkflow record, String previousStage, String notes) {
    Insert insert = DB.INSERT().INTO("documentation_workflow_history")
        .FIELD("workflow_id", record.getId())
        .FIELD("previous_stage", previousStage)
        .FIELD("stage", record.getStage())
        .FIELD("notes", notes)
        .FIELD("created_by", record.getModifiedBy());
    insert.execute();
  }

  private static void ensurePeriodicReviewNotification(DocumentationWorkflow record) {
    if (!record.getNotificationsEnabled() || record.getPeriodicReviewStartDate() == null) {
      return;
    }
    Long count = DB.SELECT("COUNT(*)")
        .FROM("documentation_workflow_notifications")
        .WHERE("workflow_id = ? AND notification_type = ? AND due_date = ?",
            record.getId(), "periodic-review", asTimestamp(record.getPeriodicReviewStartDate()))
        .returnValue(Long.class);
    if (count != null && count > 0) {
      return;
    }
    DB.INSERT().INTO("documentation_workflow_notifications")
        .FIELD("workflow_id", record.getId())
        .FIELD("notification_type", "periodic-review")
        .FIELD("due_date", asTimestamp(record.getPeriodicReviewStartDate()))
        .execute();
  }

  private static Timestamp asTimestamp(Date date) {
    return date == null ? null : Timestamp.valueOf(date.toLocalDate().atStartOfDay());
  }

  private static DocumentationWorkflow buildRecord(ResultSet rs) {
    try {
      DocumentationWorkflow record = new DocumentationWorkflow();
      record.setId(rs.getLong("workflow_id"));
      record.setElementType(rs.getString("element_type"));
      record.setElementId(rs.getLong("element_id"));
      record.setTitle(rs.getString("title"));
      record.setStage(rs.getString("stage"));
      record.setApprovedDate(rs.getDate("approved_date"));
      record.setEffectiveDate(rs.getDate("effective_date"));
      record.setProposedObsolescenceDate(rs.getDate("proposed_obsolescence_date"));
      record.setObsolescenceApproved(rs.getBoolean("obsolescence_approved"));
      record.setObsoleteDate(rs.getDate("obsolete_date"));
      record.setPeriodicReviewFrequency(rs.getInt("periodic_review_frequency"));
      record.setDaysBeforePeriodicReview(rs.getInt("days_before_periodic_review"));
      record.setPeriodicReviewStartDate(rs.getDate("periodic_review_start_date"));
      record.setNextPeriodicReviewDate(rs.getDate("next_periodic_review_date"));
      record.setNotificationsEnabled(rs.getBoolean("notifications_enabled"));
      record.setCreatedBy(rs.getLong("created_by"));
      record.setModifiedBy(rs.getLong("modified_by"));
      record.setCreated(rs.getTimestamp("created"));
      record.setModified(rs.getTimestamp("modified"));
      return record;
    } catch (SQLException e) {
      LOG.error("buildRecord", e);
      return null;
    }
  }

  private static DocumentationWorkflow buildStageRecord(ResultSet rs) {
    try {
      DocumentationWorkflow record = new DocumentationWorkflow();
      record.setStage(rs.getString("stage"));
      return record;
    } catch (SQLException e) {
      LOG.error("buildStageRecord", e);
      return null;
    }
  }
}
