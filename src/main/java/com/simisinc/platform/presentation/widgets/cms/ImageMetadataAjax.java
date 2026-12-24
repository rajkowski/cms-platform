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

package com.simisinc.platform.presentation.widgets.cms;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.simisinc.platform.application.json.JsonCommand;
import com.simisinc.platform.domain.model.cms.Image;
import com.simisinc.platform.infrastructure.persistence.cms.ImageRepository;
import com.simisinc.platform.infrastructure.persistence.cms.ImageVersionRepository;
import com.simisinc.platform.presentation.controller.JsonServiceContext;
import com.simisinc.platform.presentation.services.GenericJsonService;
import com.zeroio.platform.infrastructure.permission.Permission;

/**
 * Saves image metadata (title, alt text, description) in the visual image editor
 *
 * @author matt rajkowski
 * @created 1/31/26 9:30 AM
 */
public class ImageMetadataAjax extends GenericJsonService {

  static final long serialVersionUID = -8484048371911908894L;
  private static Log LOG = LogFactory.getLog(ImageMetadataAjax.class);

  @Override
  public JsonServiceContext post(JsonServiceContext context) {

    LOG.debug("ImageMetadataAjax...");

    // Restrict access to editors
    // Check permissions
    if (!Permission.check("cms.image.metadata", context.getUserSession())) {
      LOG.debug("No permission to: " + ImageMetadataAjax.class.getSimpleName());
      return context.writeError("Permission Denied");
    }

    long imageId = context.getParameterAsLong("id", -1);
    if (imageId == -1) {
      return context.writeError("Image ID required");
    }

    Image image = ImageRepository.findById(imageId);
    if (image == null) {
      return context.writeError("Image not found");
    }

    image.setTitle(StringUtils.trimToNull(context.getParameter("title")));
    image.setFilename(StringUtils.trimToNull(context.getParameter("filename")));
    image.setAltText(StringUtils.trimToNull(context.getParameter("altText")));
    image.setDescription(StringUtils.trimToNull(context.getParameter("description")));
    String focalPointXValue = StringUtils.trimToNull(context.getParameter("focalPointX"));
    String focalPointYValue = StringUtils.trimToNull(context.getParameter("focalPointY"));
    if ((focalPointXValue == null) != (focalPointYValue == null)) {
      return context.writeError("Both focal point coordinates are required");
    }
    if (focalPointXValue == null) {
      image.setFocalPointX(null);
      image.setFocalPointY(null);
    } else {
      try {
        double focalPointX = Double.parseDouble(focalPointXValue);
        double focalPointY = Double.parseDouble(focalPointYValue);
        if (!Double.isFinite(focalPointX) || !Double.isFinite(focalPointY) ||
            focalPointX < 0 || focalPointX > 100 || focalPointY < 0 || focalPointY > 100) {
          return context.writeError("Focal point coordinates must be between 0 and 100");
        }
        image.setFocalPointX(focalPointX);
        image.setFocalPointY(focalPointY);
      } catch (NumberFormatException e) {
        return context.writeError("Focal point coordinates are invalid");
      }
    }
    image.setModifiedBy(context.getUserId());

    Image saved = ImageRepository.save(image);
    if (saved != null) {
      ImageVersionRepository.updateCurrentFocalPoint(saved.getId(), saved.getFocalPointX(), saved.getFocalPointY());
      context.setJson("{\"success\":true,\"message\":\"Image metadata saved successfully\",\"focalPoint\":"
          + (saved.hasFocalPoint() ? "{\"x\":" + saved.getFocalPointX() + ",\"y\":" + saved.getFocalPointY() + "}" : "null")
          + ",\"focalPointPosition\":\"" + JsonCommand.toJson(saved.getFocalPointPosition()) + "\"}");
    } else {
      return context.writeError("Failed to save image metadata");
    }

    return context;
  }
}
