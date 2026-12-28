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

/**
 * A normalized CMS element used by the visual content quality hub.
 *
 * @author matt rajkowski
 * @created 12/28/26 3:00 PM
 */
public class ContentQualityItem {

  private String elementType = null;
  private long elementId = -1L;
  private String title = null;
  private String path = null;
  private Timestamp modified = null;
  private boolean draft = false;
  private Long workflowId = null;
  private String workflowStage = null;
  private Date periodicReviewStartDate = null;
  private Date nextPeriodicReviewDate = null;
  private boolean notificationsEnabled = false;
  private Long hierarchyParentId = null;
  private Integer hierarchyDepth = null;
  private Integer hierarchySortOrder = null;
  private String navigationGroup = null;
  private String navigationTitle = null;
  private String navigationLink = null;
  private Integer navigationOrder = null;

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

  public String getPath() {
    return path;
  }

  public void setPath(String path) {
    this.path = path;
  }

  public Timestamp getModified() {
    return modified;
  }

  public void setModified(Timestamp modified) {
    this.modified = modified;
  }

  public boolean getDraft() {
    return draft;
  }

  public void setDraft(boolean draft) {
    this.draft = draft;
  }

  public Long getWorkflowId() {
    return workflowId;
  }

  public void setWorkflowId(Long workflowId) {
    this.workflowId = workflowId;
  }

  public String getWorkflowStage() {
    return workflowStage;
  }

  public void setWorkflowStage(String workflowStage) {
    this.workflowStage = workflowStage;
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

  public Long getHierarchyParentId() {
    return hierarchyParentId;
  }

  public void setHierarchyParentId(Long hierarchyParentId) {
    this.hierarchyParentId = hierarchyParentId;
  }

  public Integer getHierarchyDepth() {
    return hierarchyDepth;
  }

  public void setHierarchyDepth(Integer hierarchyDepth) {
    this.hierarchyDepth = hierarchyDepth;
  }

  public Integer getHierarchySortOrder() {
    return hierarchySortOrder;
  }

  public void setHierarchySortOrder(Integer hierarchySortOrder) {
    this.hierarchySortOrder = hierarchySortOrder;
  }

  public String getNavigationGroup() {
    return navigationGroup;
  }

  public void setNavigationGroup(String navigationGroup) {
    this.navigationGroup = navigationGroup;
  }

  public String getNavigationTitle() {
    return navigationTitle;
  }

  public void setNavigationTitle(String navigationTitle) {
    this.navigationTitle = navigationTitle;
  }

  public String getNavigationLink() {
    return navigationLink;
  }

  public void setNavigationLink(String navigationLink) {
    this.navigationLink = navigationLink;
  }

  public Integer getNavigationOrder() {
    return navigationOrder;
  }

  public void setNavigationOrder(Integer navigationOrder) {
    this.navigationOrder = navigationOrder;
  }
}
