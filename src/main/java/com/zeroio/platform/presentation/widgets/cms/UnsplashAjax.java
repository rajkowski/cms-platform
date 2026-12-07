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

package com.zeroio.platform.presentation.widgets.cms;

import java.util.LinkedHashMap;
import java.util.Map;

import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.simisinc.platform.application.DataException;
import com.simisinc.platform.domain.model.cms.Image;
import com.simisinc.platform.presentation.controller.JsonServiceContext;
import com.simisinc.platform.presentation.services.GenericJsonService;
import com.zeroio.platform.application.cms.UnsplashCommand;
import com.zeroio.platform.infrastructure.permission.Permission;

/**
 * Searches Unsplash and imports a selected photo into the image library.
 *
 * @author matt rajkowski
 * @created 12/6/26 9:00 PM
 */
public class UnsplashAjax extends GenericJsonService {

  static final long serialVersionUID = -8484048371911908895L;
  private static final Log LOG = LogFactory.getLog(UnsplashAjax.class);
  private static final ObjectMapper MAPPER = new ObjectMapper();

  @Override
  public JsonServiceContext get(JsonServiceContext context) {
    if (!Permission.check("cms.image.library", context.getUserSession())) {
      LOG.debug("No permission to: " + UnsplashAjax.class.getSimpleName());
      return context.writeError("Permission Denied");
    }
    try {
      Map<String, Object> results = UnsplashCommand.search(
          context.getParameter("query"),
          context.getParameterAsInt("page", 1),
          context.getParameterAsInt("perPage", 20));
      context.setJson(MAPPER.writeValueAsString(results));
      return context;
    } catch (DataException e) {
      return context.writeError(e.getMessage());
    } catch (Exception e) {
      LOG.error("Could not serialize Unsplash search results", e);
      return context.writeError("Unsplash search results could not be loaded");
    }
  }

  @Override
  public JsonServiceContext post(JsonServiceContext context) {
    if (!Permission.check("cms.image.upload", context.getUserSession())) {
      LOG.debug("No permission to: " + UnsplashAjax.class.getSimpleName());
      return context.writeError("Permission Denied");
    }
    try {
      Image image = UnsplashCommand.importPhoto(context.getParameter("photoId"), context.getUserId());
      Map<String, Object> imageData = new LinkedHashMap<>();
      imageData.put("id", image.getId());
      imageData.put("filename", image.getFilename());
      imageData.put("url", "/assets/img/" + image.getUrl());

      Map<String, Object> response = new LinkedHashMap<>();
      response.put("success", true);
      response.put("image", imageData);
      context.setJson(MAPPER.writeValueAsString(response));
      return context;
    } catch (DataException e) {
      return context.writeError(e.getMessage());
    } catch (Exception e) {
      LOG.error("Could not serialize imported Unsplash image", e);
      return context.writeError("The Unsplash photo could not be imported");
    }
  }
}
