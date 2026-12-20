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
package com.zeroio.platform.domain.model.tenant;

import java.sql.Timestamp;

import com.simisinc.platform.domain.model.Entity;

public class WorkspaceProvisioningRequest extends Entity {

  public static final String STATUS_PENDING = "pending";
  public static final String STATUS_APPROVED = "approved";
  public static final String STATUS_REJECTED = "rejected";

  private long id = -1;
  private String name;
  private String uniqueId;
  private String description;
  private String department;
  private long requestedBy = -1;
  private String requesterName;
  private String requesterEmail;
  private String status = STATUS_PENDING;
  private long workspaceId = -1;
  private long reviewedBy = -1;
  private Timestamp created;
  private Timestamp reviewed;

  public long getId() {
    return id;
  }

  public void setId(long id) {
    this.id = id;
  }

  public String getName() {
    return name;
  }

  public void setName(String name) {
    this.name = name;
  }

  public String getUniqueId() {
    return uniqueId;
  }

  public void setUniqueId(String uniqueId) {
    this.uniqueId = uniqueId;
  }

  public String getDepartment() {
    return department;
  }

  public void setDepartment(String department) {
    this.department = department;
  }

  public String getDescription() {
    return description;
  }

  public void setDescription(String description) {
    this.description = description;
  }

  public long getRequestedBy() {
    return requestedBy;
  }

  public void setRequestedBy(long requestedBy) {
    this.requestedBy = requestedBy;
  }

  public String getRequesterName() {
    return requesterName;
  }

  public void setRequesterName(String requesterName) {
    this.requesterName = requesterName;
  }

  public String getRequesterEmail() {
    return requesterEmail;
  }

  public void setRequesterEmail(String requesterEmail) {
    this.requesterEmail = requesterEmail;
  }

  public String getStatus() {
    return status;
  }

  public void setStatus(String status) {
    this.status = status;
  }

  public long getWorkspaceId() {
    return workspaceId;
  }

  public void setWorkspaceId(long workspaceId) {
    this.workspaceId = workspaceId;
  }

  public long getReviewedBy() {
    return reviewedBy;
  }

  public void setReviewedBy(long reviewedBy) {
    this.reviewedBy = reviewedBy;
  }

  public Timestamp getCreated() {
    return created;
  }

  public void setCreated(Timestamp created) {
    this.created = created;
  }

  public Timestamp getReviewed() {
    return reviewed;
  }

  public void setReviewed(Timestamp reviewed) {
    this.reviewed = reviewed;
  }
}
