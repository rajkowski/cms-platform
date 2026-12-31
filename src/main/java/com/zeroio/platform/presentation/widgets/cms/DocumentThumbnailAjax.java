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

import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.simisinc.platform.application.DataException;
import com.simisinc.platform.application.cms.CheckFolderPermissionCommand;
import com.simisinc.platform.application.items.CheckCollectionPermissionCommand;
import com.simisinc.platform.application.items.LoadItemCommand;
import com.simisinc.platform.application.json.JsonCommand;
import com.simisinc.platform.domain.model.cms.FileItem;
import com.simisinc.platform.domain.model.items.Item;
import com.simisinc.platform.domain.model.items.ItemFileItem;
import com.simisinc.platform.infrastructure.persistence.cms.FileItemRepository;
import com.simisinc.platform.infrastructure.persistence.items.ItemFileItemRepository;
import com.simisinc.platform.presentation.controller.WidgetContext;
import com.simisinc.platform.presentation.widgets.GenericWidget;
import com.zeroio.platform.application.cms.GenerateFileThumbnailCommand;

/**
 * Generates a thumbnail for a file in the visual document editor.
 */
public class DocumentThumbnailAjax extends GenericWidget {

  static final long serialVersionUID = -8484048371911908907L;
  private static Log LOG = LogFactory.getLog(DocumentThumbnailAjax.class);

  @Override
  public WidgetContext post(WidgetContext context) {
    long fileId = context.getParameterAsLong("fileId", -1);
    if (fileId <= 0) {
      return error(context, "File ID required");
    }
    if ("collection".equalsIgnoreCase(context.getParameter("sourceType"))) {
      return generateItemFileThumbnail(context, fileId);
    }
    FileItem fileItem = FileItemRepository.findById(fileId);
    if (fileItem == null) {
      return error(context, "File not found");
    }
    if (!context.hasRole("admin") && !context.hasRole("content-manager")
        && !CheckFolderPermissionCommand.userHasEditPermission(fileItem.getFolderId(), context.getUserId())) {
      return error(context, "Permission denied");
    }
    try {
      FileItem updated = GenerateFileThumbnailCommand.generateThumbnail(fileItem);
      return success(context, "/assets/view/" + updated.getThumbnailUrl(), updated.getProcessedWidth(), updated.getProcessedHeight(),
          updated.getProcessedFileLength());
    } catch (DataException e) {
      LOG.warn("Thumbnail generation failed for file " + fileId + ": " + e.getMessage());
      return error(context, e.getMessage());
    }
  }

  private WidgetContext generateItemFileThumbnail(WidgetContext context, long fileId) {
    ItemFileItem fileItem = ItemFileItemRepository.findById(fileId);
    if (fileItem == null) {
      return error(context, "File not found");
    }
    Item item = LoadItemCommand.loadItemById(fileItem.getItemId());
    if (item == null) {
      return error(context, "Item not found");
    }
    if (!context.hasRole("admin") && !context.hasRole("data-manager")
        && !CheckCollectionPermissionCommand.userHasEditPermission(item.getCollectionId(), context.getUserId())) {
      return error(context, "Permission denied");
    }
    try {
      ItemFileItem updated = GenerateFileThumbnailCommand.generateThumbnail(fileItem);
      String thumbnailUrl = "/show/" + item.getUniqueId() + "/assets/view/" + updated.getThumbnailUrl();
      return success(context, thumbnailUrl, updated.getProcessedWidth(), updated.getProcessedHeight(),
          updated.getProcessedFileLength());
    } catch (DataException e) {
      LOG.warn("Thumbnail generation failed for item file " + fileId + ": " + e.getMessage());
      return error(context, e.getMessage());
    }
  }

  private WidgetContext success(WidgetContext context, String thumbnailUrl, int width, int height, long length) {
    context.setJson("{\"success\":true,\"thumbnail\":{\"url\":\"" +
        JsonCommand.toJson(thumbnailUrl) +
        "\",\"width\":" + width + ",\"height\":" + height + ",\"fileLength\":" + length + "}}");
    return context;
  }

  private WidgetContext error(WidgetContext context, String message) {
    context.setJson("{\"success\":false,\"message\":\"" + JsonCommand.toJson(message) + "\"}");
    context.setSuccess(false);
    return context;
  }
}
