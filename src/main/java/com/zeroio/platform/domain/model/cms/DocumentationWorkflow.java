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

package com.zeroio.platform.domain.model.cms;

import java.sql.Date;
import java.sql.Timestamp;

import com.simisinc.platform.domain.model.Entity;

/**
 * Documentation lifecycle metadata attached to any CMS element.
 *
 * @author matt rajkowski
 * @created 12/28/26 2:30 PM
 */
public class DocumentationWorkflow extends Entity {

  public static final String STAGE_DRAFT = "Draft";
  public static final String STAGE_REVIEW = "Review";
  public static final String STAGE_APPROVAL = "Approval";
  public static final String STAGE_ISSUED = "Issued";
  public static final String STAGE_EFFECTIVE = "Effective";
  public static final String STAGE_OBSOLETE = "Obsolete";

  private long id = -1L;
  private String elementType = null;
  private long elementId = -1L;
  private String title = null;
  private String stage = STAGE_DRAFT;
  private Date approvedDate = null;
  private Date effectiveDate = null;
  private Date proposedObsolescenceDate = null;
  private boolean obsolescenceApproved = false;
  private Date obsoleteDate = null;
  private int periodicReviewFrequency = 36;
  private int daysBeforePeriodicReview = 180;
  private Date periodicReviewStartDate = null;
  private Date nextPeriodicReviewDate = null;
  private boolean notificationsEnabled = true;
  private long createdBy = -1L;
  private long modifiedBy = -1L;
  private Timestamp created = null;
  private Timestamp modified = null;

  public long getId() {
    return id;
  }

  public void setId(long id) {
    this.id = id;
  }

  public String getElementType() {
    return elementType;
  }

  public void setElementType(String elementType) {
    this.elementType = elementType;
  }

  public long getElementId() {
    return elementId;
  }

  public void setElementId(long elementId) {
    this.elementId = elementId;
  }

  public String getTitle() {
    return title;
  }

  public void setTitle(String title) {
    this.title = title;
  }

  public String getStage() {
    return stage;
  }

  public void setStage(String stage) {
    this.stage = stage;
  }

  public Date getApprovedDate() {
    return approvedDate;
  }

  public void setApprovedDate(Date approvedDate) {
    this.approvedDate = approvedDate;
  }

  public Date getEffectiveDate() {
    return effectiveDate;
  }

  public void setEffectiveDate(Date effectiveDate) {
    this.effectiveDate = effectiveDate;
  }

  public Date getProposedObsolescenceDate() {
    return proposedObsolescenceDate;
  }

  public void setProposedObsolescenceDate(Date proposedObsolescenceDate) {
    this.proposedObsolescenceDate = proposedObsolescenceDate;
  }

  public boolean getObsolescenceApproved() {
    return obsolescenceApproved;
  }

  public void setObsolescenceApproved(boolean obsolescenceApproved) {
    this.obsolescenceApproved = obsolescenceApproved;
  }

  public Date getObsoleteDate() {
    return obsoleteDate;
  }

  public void setObsoleteDate(Date obsoleteDate) {
    this.obsoleteDate = obsoleteDate;
  }

  public int getPeriodicReviewFrequency() {
    return periodicReviewFrequency;
  }

  public void setPeriodicReviewFrequency(int periodicReviewFrequency) {
    this.periodicReviewFrequency = periodicReviewFrequency;
  }

  public int getDaysBeforePeriodicReview() {
    return daysBeforePeriodicReview;
  }

  public void setDaysBeforePeriodicReview(int daysBeforePeriodicReview) {
    this.daysBeforePeriodicReview = daysBeforePeriodicReview;
  }

  public Date getPeriodicReviewStartDate() {
    return periodicReviewStartDate;
  }

  public void setPeriodicReviewStartDate(Date periodicReviewStartDate) {
    this.periodicReviewStartDate = periodicReviewStartDate;
  }

  public Date getNextPeriodicReviewDate() {
    return nextPeriodicReviewDate;
  }

  public void setNextPeriodicReviewDate(Date nextPeriodicReviewDate) {
    this.nextPeriodicReviewDate = nextPeriodicReviewDate;
  }

  public boolean getNotificationsEnabled() {
    return notificationsEnabled;
  }

  public void setNotificationsEnabled(boolean notificationsEnabled) {
    this.notificationsEnabled = notificationsEnabled;
  }

  public long getCreatedBy() {
    return createdBy;
  }

  public void setCreatedBy(long createdBy) {
    this.createdBy = createdBy;
  }

  public long getModifiedBy() {
    return modifiedBy;
  }

  public void setModifiedBy(long modifiedBy) {
    this.modifiedBy = modifiedBy;
  }

  public Timestamp getCreated() {
    return created;
  }

  public void setCreated(Timestamp created) {
    this.created = created;
  }

  public Timestamp getModified() {
    return modified;
  }

  public void setModified(Timestamp modified) {
    this.modified = modified;
  }
}
