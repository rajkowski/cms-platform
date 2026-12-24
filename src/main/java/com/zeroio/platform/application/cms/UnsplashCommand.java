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

package com.zeroio.platform.application.cms;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.simisinc.platform.application.DataException;
import com.simisinc.platform.application.admin.LoadSitePropertyCommand;
import com.simisinc.platform.application.cms.SaveImageCommand;
import com.simisinc.platform.application.cms.ValidateImageCommand;
import com.simisinc.platform.application.filesystem.FileSystemCommand;
import com.simisinc.platform.domain.model.cms.Image;
import com.zeroio.platform.infrastructure.database.WorkspaceContextManager;
import com.zeroio.platform.presentation.controller.FileModulesConstants;

/**
 * Searches Unsplash and imports selected photos into the image library.
 *
 * @author matt rajkowski
 * @created 12/6/26 8:45 PM
 */
public class UnsplashCommand {

  private static final Log LOG = LogFactory.getLog(UnsplashCommand.class);
  private static final ObjectMapper MAPPER = new ObjectMapper();
  private static final HttpClient CLIENT = HttpClient.newBuilder()
      .connectTimeout(Duration.ofSeconds(10))
      .build();
  private static final String API_BASE_URL = "https://api.unsplash.com";
  private static final long MAX_DOWNLOAD_BYTES = 30L * 1024L * 1024L;
  private static final String DEFAULT_APPLICATION_NAME = "CMS Platform";

  private UnsplashCommand() {
  }

  public static boolean isConfigured() {
    return loadConfiguration().isConfigured();
  }

  public static Map<String, Object> search(String query, int page, int perPage) throws DataException {
    UnsplashConfiguration configuration = getConfiguration();
    if (StringUtils.isBlank(query)) {
      throw new DataException("A search term is required");
    }
    String searchTerm = StringUtils.substring(query.trim(), 0, 200);
    int requestedPage = Math.max(1, page);
    int requestedPerPage = Math.min(30, Math.max(1, perPage));
    String endpoint = API_BASE_URL + "/search/photos?query="
        + URLEncoder.encode(searchTerm, StandardCharsets.UTF_8)
        + "&page=" + requestedPage
        + "&per_page=" + requestedPerPage
        + "&order_by=relevant&content_filter=high";
    JsonNode response = requestJson(endpoint, configuration.accessKey());
    return parseSearchResults(response, requestedPage, requestedPerPage,
        StringUtils.defaultIfBlank(configuration.applicationName(), DEFAULT_APPLICATION_NAME));
  }

  public static Image importPhoto(String photoId, long userId) throws DataException {
    UnsplashConfiguration configuration = getConfiguration();
    if (!isValidPhotoId(photoId) || userId <= -1) {
      throw new DataException("A valid Unsplash photo and user are required");
    }

    JsonNode photo = requestJson(API_BASE_URL + "/photos/" + photoId, configuration.accessKey());
    String rawUrl = photo.path("urls").path("raw").asText();
    String downloadUrl = buildDownloadUrl(rawUrl);

    // Unsplash requires a download event request each time a photo is downloaded.
    requestJson(API_BASE_URL + "/photos/" + photoId + "/download", configuration.accessKey());

    String filename = "unsplash-" + photoId + ".jpg";
    File tempFile = FileSystemCommand.generateTempFile(FileModulesConstants.IMAGES, "unsplash-", userId, "jpg");
    try {
      downloadImage(downloadUrl, tempFile);

      File fileRoot = FileSystemCommand.getFileServerRootPath();
      if (fileRoot == null) {
        throw new DataException("The image file storage location is not configured");
      }
      String relativePath = fileRoot.toPath().toAbsolutePath().normalize()
          .relativize(tempFile.toPath().toAbsolutePath().normalize())
          .toString();

      String description = text(photo, "description");
      String altDescription = text(photo, "alt_description");
      String photographer = text(photo.path("user"), "name");
      String title = StringUtils.defaultIfBlank(description, altDescription);
      String attribution = StringUtils.isNotBlank(photographer)
          ? "Photo by " + photographer + " on Unsplash (" + text(photo.path("links"), "html") + ")"
          : "Photo from Unsplash";

      Image image = new Image();
      image.setFilename(filename);
      image.setFileServerPath(relativePath);
      image.setFileLength(tempFile.length());
      image.setCreatedBy(userId);
      image.setModifiedBy(userId);
      image.setTitle(StringUtils.abbreviate(title, 255));
      image.setAltText(StringUtils.abbreviate(StringUtils.defaultIfBlank(altDescription, title), 255));
      String photoDescription = StringUtils.defaultIfBlank(description, altDescription);
      image.setDescription(StringUtils.abbreviate(
          StringUtils.isNotBlank(photoDescription) ? attribution + " — " + photoDescription : attribution,
          2000));
      ValidateImageCommand.checkFile(image);

      Image savedImage = SaveImageCommand.saveImage(image);
      if (savedImage == null) {
        throw new DataException("The Unsplash photo could not be saved");
      }
      return savedImage;
    } catch (DataException e) {
      deleteFile(tempFile);
      throw e;
    } catch (Exception e) {
      deleteFile(tempFile);
      LOG.error("Could not import Unsplash photo: " + photoId, e);
      throw new DataException("The Unsplash photo could not be imported");
    }
  }

  static Map<String, Object> parseSearchResults(JsonNode response, int page, int perPage, String applicationName) {
    List<Map<String, Object>> photos = new ArrayList<>();
    JsonNode results = response.path("results");
    if (results.isArray()) {
      for (JsonNode item : results) {
        String photoId = text(item, "id");
        if (!isValidPhotoId(photoId)) {
          continue;
        }
        JsonNode urls = item.path("urls");
        JsonNode links = item.path("links");
        JsonNode user = item.path("user");

        Map<String, Object> photo = new LinkedHashMap<>();
        photo.put("id", photoId);
        photo.put("width", item.path("width").asInt(0));
        photo.put("height", item.path("height").asInt(0));
        photo.put("color", text(item, "color"));
        photo.put("description", text(item, "description"));
        photo.put("altDescription", text(item, "alt_description"));
        photo.put("previewUrl", safeImageUrl(text(urls, "regular")));
        photo.put("thumbnailUrl", safeImageUrl(text(urls, "small")));
        photo.put("photographer", text(user, "name"));
        photo.put("photographerUsername", text(user, "username"));
        photo.put("photographerUrl", attributionUrl(text(user.path("links"), "html"), applicationName));
        photo.put("photoUrl", attributionUrl(text(links, "html"), applicationName));
        photos.add(photo);
      }
    }

    int total = response.path("total").asInt(photos.size());
    int totalPages = response.path("total_pages").asInt(total > 0 ? (total + perPage - 1) / perPage : 0);
    Map<String, Object> result = new LinkedHashMap<>();
    result.put("photos", photos);
    result.put("page", page);
    result.put("perPage", perPage);
    result.put("total", total);
    result.put("totalPages", totalPages);
    return result;
  }

  static boolean isValidPhotoId(String photoId) {
    return StringUtils.isNotBlank(photoId) && photoId.matches("[A-Za-z0-9_-]{1,80}");
  }

  static String buildDownloadUrl(String rawUrl) throws DataException {
    String imageUrl = safeImageUrl(rawUrl);
    if (StringUtils.isBlank(imageUrl)) {
      throw new DataException("Unsplash returned an invalid image URL");
    }
    return imageUrl + (imageUrl.contains("?") ? "&" : "?") + "fm=jpg&fit=max&w=3000&q=85";
  }

  private static UnsplashConfiguration getConfiguration() throws DataException {
    UnsplashConfiguration configuration = loadConfiguration();
    if (!configuration.isConfigured()) {
      throw new DataException("Unsplash is not configured. Add an access key and secret key in Admin > Unsplash Settings.");
    }
    return configuration;
  }

  private static UnsplashConfiguration loadConfiguration() {
    UnsplashConfiguration configuration = loadCurrentConfiguration();
    if (configuration.isConfigured() || WorkspaceContextManager.isDefaultTenant()) {
      return configuration;
    }
    return WorkspaceContextManager.withoutWorkspace(UnsplashCommand::loadCurrentConfiguration);
  }

  private static UnsplashConfiguration loadCurrentConfiguration() {
    return new UnsplashConfiguration(
        StringUtils.trimToNull(LoadSitePropertyCommand.loadByName("unsplash.accessKey")),
        StringUtils.trimToNull(LoadSitePropertyCommand.loadByName("unsplash.secretKey")),
        StringUtils.trimToNull(LoadSitePropertyCommand.loadByName("unsplash.applicationName")));
  }

  private static JsonNode requestJson(String url, String accessKey) throws DataException {
    HttpRequest request = HttpRequest.newBuilder(URI.create(url))
        .header("Authorization", "Client-ID " + accessKey)
        .header("Accept-Version", "v1")
        .timeout(Duration.ofSeconds(20))
        .GET()
        .build();
    try {
      HttpResponse<String> response = CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
      if (response.statusCode() == 401 || response.statusCode() == 403) {
        throw new DataException("Unsplash rejected the configured access key");
      }
      if (response.statusCode() == 429) {
        throw new DataException("The Unsplash request limit has been reached");
      }
      if (response.statusCode() < 200 || response.statusCode() >= 300 || StringUtils.isBlank(response.body())) {
        LOG.warn("Unsplash returned HTTP " + response.statusCode());
        throw new DataException("Unsplash could not complete the request");
      }
      return MAPPER.readTree(response.body());
    } catch (DataException e) {
      throw e;
    } catch (IOException | InterruptedException e) {
      if (e instanceof InterruptedException) {
        Thread.currentThread().interrupt();
      }
      LOG.error("Unsplash request failed", e);
      throw new DataException("Unsplash could not be contacted");
    }
  }

  private static void downloadImage(String url, File destination) throws DataException {
    HttpRequest request = HttpRequest.newBuilder(URI.create(url))
        .timeout(Duration.ofSeconds(60))
        .GET()
        .build();
    try {
      HttpResponse<InputStream> response = CLIENT.send(request, HttpResponse.BodyHandlers.ofInputStream());
      try (InputStream input = response.body()) {
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
          throw new DataException("Unsplash could not provide the selected photo");
        }
        String contentType = response.headers().firstValue("Content-Type").orElse("");
        long contentLength = response.headers().firstValueAsLong("Content-Length").orElse(-1);
        if (!contentType.startsWith("image/") || contentLength > MAX_DOWNLOAD_BYTES) {
          throw new DataException("Unsplash returned an unsupported image");
        }
        OutputStream output = Files.newOutputStream(destination.toPath());
        byte[] buffer = new byte[8192];
        try (output) {
          long total = 0;
          int count;
          while ((count = input.read(buffer)) != -1) {
            total += count;
            if (total > MAX_DOWNLOAD_BYTES) {
              throw new DataException("The selected photo is too large to import");
            }
            output.write(buffer, 0, count);
          }
        }
      }
      if (destination.length() <= 0) {
        throw new DataException("Unsplash returned an empty photo");
      }
    } catch (DataException e) {
      throw e;
    } catch (IOException | InterruptedException e) {
      if (e instanceof InterruptedException) {
        Thread.currentThread().interrupt();
      }
      throw new DataException("The Unsplash photo could not be downloaded");
    }
  }

  private static String safeImageUrl(String value) {
    if (StringUtils.isBlank(value)) {
      return "";
    }
    try {
      URI uri = URI.create(value);
      if (!"https".equalsIgnoreCase(uri.getScheme())
          || !"images.unsplash.com".equalsIgnoreCase(uri.getHost())
          || uri.getUserInfo() != null
          || (uri.getPort() != -1 && uri.getPort() != 443)) {
        return "";
      }
      return uri.toASCIIString();
    } catch (IllegalArgumentException e) {
      return "";
    }
  }

  private static String attributionUrl(String value, String applicationName) {
    if (StringUtils.isBlank(value)) {
      return "";
    }
    try {
      URI uri = URI.create(value);
      if (!"https".equalsIgnoreCase(uri.getScheme())
          || !"unsplash.com".equalsIgnoreCase(uri.getHost())
          || uri.getUserInfo() != null) {
        return "";
      }
      String source = URLEncoder.encode(StringUtils.defaultIfBlank(applicationName, DEFAULT_APPLICATION_NAME),
          StandardCharsets.UTF_8);
      return uri.toASCIIString() + (StringUtils.isBlank(uri.getQuery()) ? "?" : "&")
          + "utm_source=" + source + "&utm_medium=referral";
    } catch (IllegalArgumentException e) {
      return "";
    }
  }

  private static String text(JsonNode node, String field) {
    return node.path(field).isMissingNode() || node.path(field).isNull() ? "" : node.path(field).asText("");
  }

  private static void deleteFile(File file) {
    if (file != null && file.exists()) {
      try {
        Files.delete(file.toPath());
      } catch (IOException e) {
        LOG.warn("Could not delete failed Unsplash download: " + file.getAbsolutePath(), e);
      }
    }
  }

  private record UnsplashConfiguration(String accessKey, String secretKey, String applicationName) {

    private boolean isConfigured() {
      return accessKey != null && secretKey != null;
    }
  }
}
