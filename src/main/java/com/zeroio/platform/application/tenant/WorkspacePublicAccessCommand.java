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
package com.zeroio.platform.application.tenant;

import java.util.concurrent.atomic.AtomicBoolean;

import com.simisinc.platform.domain.model.SiteProperty;
import com.simisinc.platform.infrastructure.cache.CacheManager;
import com.simisinc.platform.infrastructure.persistence.SitePropertyRepository;
import com.zeroio.platform.domain.model.tenant.Workspace;
import com.zeroio.platform.infrastructure.database.WorkspaceContextManager;

/**
 * Handles checking and setting the public access status of a workspace.
 *
 * WorkspacePublicAccessCommand
 */
public class WorkspacePublicAccessCommand {

  private WorkspacePublicAccessCommand() {
  }

  public static boolean isPublic(Workspace workspace) {
    AtomicBoolean isPublic = new AtomicBoolean(true);
    WorkspaceContextManager.withWorkspace(workspace.getId(), workspace.getCanonicalDomain(), workspace.getFileRoot(), () -> {
      SiteProperty property = SitePropertyRepository.findByName("site.public");
      isPublic.set(property == null || !"false".equalsIgnoreCase(property.getValue()));
    });
    return isPublic.get();
  }

  public static boolean setPublic(Workspace workspace, boolean publicWorkspace) {
    AtomicBoolean saved = new AtomicBoolean(false);
    WorkspaceContextManager.withWorkspace(workspace.getId(), workspace.getCanonicalDomain(), workspace.getFileRoot(), () -> {
      SiteProperty property = SitePropertyRepository.findByName("site.public");
      if (property == null) {
        property = new SiteProperty();
        property.setLabel("Is public?");
        property.setName("site.public");
        property.setType("boolean");
        property.setValue(Boolean.toString(publicWorkspace));
        saved.set(SitePropertyRepository.save(property) != null);
      } else {
        property.setValue(Boolean.toString(publicWorkspace));
        saved.set(SitePropertyRepository.save(property) != null);
      }
      CacheManager.invalidateCurrentWorkspaceKey(CacheManager.SYSTEM_PROPERTY_PREFIX_CACHE, "site", true);
    });
    return saved.get();
  }
}
