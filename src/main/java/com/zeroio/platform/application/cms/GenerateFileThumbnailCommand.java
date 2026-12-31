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

package com.zeroio.platform.application.cms;

import java.awt.Dimension;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.FileInputStream;
import java.sql.Timestamp;

import javax.imageio.ImageIO;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.apache.poi.xslf.usermodel.XMLSlideShow;
import org.apache.poi.xslf.usermodel.XSLFSlide;

import com.simisinc.platform.application.DataException;
import com.simisinc.platform.application.filesystem.FileSystemCommand;
import com.simisinc.platform.domain.model.cms.FileItem;
import com.simisinc.platform.domain.model.items.ItemFileItem;
import com.simisinc.platform.infrastructure.persistence.cms.FileItemRepository;
import com.simisinc.platform.infrastructure.persistence.items.ItemFileItemRepository;

/**
 * Generates preview thumbnails for files and item files.
 */
public class GenerateFileThumbnailCommand {

  private static Log LOG = LogFactory.getLog(GenerateFileThumbnailCommand.class);

  private static final int MAX_THUMBNAIL_SIZE = 512;
  private static final float THUMBNAIL_QUALITY = 0.85f;

  public static FileItem generateThumbnail(FileItem fileItem) throws DataException {
    if (fileItem == null || fileItem.getId() <= 0) {
      throw new DataException("Invalid file");
    }
    ThumbnailResult result = null;
    try {
      result = createThumbnail(fileItem.getFileServerPath(), fileItem.getFileType(), fileItem.getMimeType(),
          fileItem.getExtension());
      applyResult(fileItem, result);
      if (!FileItemRepository.saveThumbnail(fileItem)) {
        deleteFile(result.getPath());
        throw new DataException("Failed to save thumbnail information to the database");
      }
      return fileItem;
    } catch (DataException | RuntimeException e) {
      if (result != null) {
        deleteFile(result.getPath());
      }
      markFailed(fileItem);
      throw new DataException(e.getMessage());
    }
  }

  public static ItemFileItem generateThumbnail(ItemFileItem fileItem) throws DataException {
    if (fileItem == null || fileItem.getId() <= 0) {
      throw new DataException("Invalid item file");
    }
    ThumbnailResult result = null;
    try {
      result = createThumbnail(fileItem.getFileServerPath(), fileItem.getFileType(), fileItem.getMimeType(),
          fileItem.getExtension());
      applyResult(fileItem, result);
      if (!ItemFileItemRepository.saveThumbnail(fileItem)) {
        deleteFile(result.getPath());
        throw new DataException("Failed to save thumbnail information to the database");
      }
      return fileItem;
    } catch (DataException | RuntimeException e) {
      if (result != null) {
        deleteFile(result.getPath());
      }
      markFailed(fileItem);
      throw new DataException(e.getMessage());
    }
  }

  public static void deleteThumbnail(FileItem fileItem) {
    if (fileItem != null) {
      deleteThumbnail(fileItem.getProcessedPath());
    }
  }

  public static void deleteThumbnail(ItemFileItem fileItem) {
    if (fileItem != null) {
      deleteThumbnail(fileItem.getProcessedPath());
    }
  }

  public static void deleteThumbnail(String path) {
    deleteFile(path);
  }

  private static ThumbnailResult createThumbnail(String sourcePath, String fileType, String mimeType, String extension)
      throws DataException {
    if (StringUtils.isBlank(sourcePath)) {
      throw new DataException("The original file is not available");
    }
    File sourceFile = FileSystemCommand.getFileServerRootPath(sourcePath);
    if (sourceFile == null || !sourceFile.isFile()) {
      throw new DataException("The original file was not found on the server");
    }

    String normalizedExtension = StringUtils.defaultString(extension).toLowerCase();
    String normalizedMimeType = StringUtils.defaultString(mimeType).toLowerCase();
    String normalizedFileType = StringUtils.defaultString(fileType).toLowerCase();
    BufferedImage sourceImage;
    if (normalizedMimeType.startsWith("image/") || "image".equals(normalizedFileType)) {
      sourceImage = readImage(sourceFile);
    } else if ("pdf".equals(normalizedExtension) || "application/pdf".equals(normalizedMimeType)
        || "pdf".equals(normalizedFileType)) {
      sourceImage = renderPdf(sourceFile);
    } else if ("pptx".equals(normalizedExtension) || normalizedMimeType.contains("presentation")) {
      sourceImage = renderPowerPoint(sourceFile);
    } else if (GenerateTextDocumentThumbnailCommand.supports(normalizedExtension, normalizedMimeType)) {
      sourceImage = GenerateTextDocumentThumbnailCommand.generate(sourceFile, normalizedExtension, normalizedMimeType);
    } else {
      throw new DataException("Thumbnail generation is not supported for this file type");
    }

    if (sourceImage == null) {
      throw new DataException("The file could not be rendered as an image");
    }

    String thumbnailPath = thumbnailPath(sourcePath);
    File thumbnailFile = FileSystemCommand.getFileServerRootPath(thumbnailPath);
    if (thumbnailFile == null) {
      throw new DataException("The thumbnail file path could not be resolved");
    }
    int[] dimensions = thumbnailDimensions(sourceImage.getWidth(), sourceImage.getHeight());
    ImageScalingUtility.scaleAndWriteImage(sourceImage, dimensions[0], dimensions[1], "png", THUMBNAIL_QUALITY,
        thumbnailFile, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
    return new ThumbnailResult(thumbnailPath, thumbnailFile.length(), "image/png", dimensions[0], dimensions[1]);
  }

  private static BufferedImage readImage(File file) throws DataException {
    try {
      BufferedImage image = ImageIO.read(file);
      if (image == null) {
        throw new DataException("The image could not be decoded");
      }
      return image;
    } catch (DataException e) {
      throw e;
    } catch (Exception e) {
      throw new DataException("The image could not be decoded: " + e.getMessage());
    }
  }

  private static BufferedImage renderPdf(File file) throws DataException {
    try (PDDocument document = Loader.loadPDF(file)) {
      if (document.getNumberOfPages() == 0) {
        throw new DataException("The PDF has no pages");
      }
      return new PDFRenderer(document).renderImageWithDPI(0, 144);
    } catch (DataException e) {
      throw e;
    } catch (Exception e) {
      throw new DataException("The PDF could not be rendered: " + e.getMessage());
    }
  }

  private static BufferedImage renderPowerPoint(File file) throws DataException {
    try (FileInputStream input = new FileInputStream(file);
        XMLSlideShow slideShow = new XMLSlideShow(input)) {
      if (slideShow.getSlides().isEmpty()) {
        throw new DataException("The presentation has no slides");
      }
      Dimension pageSize = slideShow.getPageSize();
      int width = Math.max(pageSize.width, 1);
      int height = Math.max(pageSize.height, 1);
      BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
      Graphics2D graphics = image.createGraphics();
      graphics.setColor(java.awt.Color.WHITE);
      graphics.fillRect(0, 0, width, height);
      graphics.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
      graphics.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
      XSLFSlide slide = slideShow.getSlides().get(0);
      slide.draw(graphics);
      graphics.dispose();
      return image;
    } catch (DataException e) {
      throw e;
    } catch (Exception e) {
      throw new DataException("The presentation could not be rendered: " + e.getMessage());
    }
  }

  private static int[] thumbnailDimensions(int width, int height) throws DataException {
    if (width <= 0 || height <= 0) {
      throw new DataException("The source image has invalid dimensions");
    }
    if (width <= MAX_THUMBNAIL_SIZE && height <= MAX_THUMBNAIL_SIZE) {
      return new int[] { width, height };
    }
    if (width >= height) {
      return new int[] { MAX_THUMBNAIL_SIZE,
          Math.max(1, (int) Math.round((double) height * MAX_THUMBNAIL_SIZE / width)) };
    }
    return new int[] { Math.max(1, (int) Math.round((double) width * MAX_THUMBNAIL_SIZE / height)),
        MAX_THUMBNAIL_SIZE };
  }

  private static String thumbnailPath(String sourcePath) {
    int extensionIndex = sourcePath.lastIndexOf('.');
    String basePath = extensionIndex > sourcePath.lastIndexOf('/') ? sourcePath.substring(0, extensionIndex) : sourcePath;
    return basePath + "-thumb.png";
  }

  private static void applyResult(FileItem fileItem, ThumbnailResult result) {
    fileItem.setThumbnailProcessed(new Timestamp(System.currentTimeMillis()));
    fileItem.setProcessedPath(result.getPath());
    fileItem.setProcessedFileLength(result.getLength());
    fileItem.setProcessedFileType(result.getType());
    fileItem.setProcessedWidth(result.getWidth());
    fileItem.setProcessedHeight(result.getHeight());
  }

  private static void applyResult(ItemFileItem fileItem, ThumbnailResult result) {
    fileItem.setThumbnailProcessed(new Timestamp(System.currentTimeMillis()));
    fileItem.setProcessedPath(result.getPath());
    fileItem.setProcessedFileLength(result.getLength());
    fileItem.setProcessedFileType(result.getType());
    fileItem.setProcessedWidth(result.getWidth());
    fileItem.setProcessedHeight(result.getHeight());
  }

  private static void markFailed(FileItem fileItem) {
    deleteThumbnail(fileItem);
    fileItem.setThumbnailProcessed(new Timestamp(System.currentTimeMillis()));
    clearThumbnail(fileItem);
    if (!FileItemRepository.saveThumbnail(fileItem)) {
      LOG.error("Failed to record thumbnail processing failure for file " + fileItem.getId());
    }
  }

  private static void markFailed(ItemFileItem fileItem) {
    deleteThumbnail(fileItem);
    fileItem.setThumbnailProcessed(new Timestamp(System.currentTimeMillis()));
    clearThumbnail(fileItem);
    if (!ItemFileItemRepository.saveThumbnail(fileItem)) {
      LOG.error("Failed to record thumbnail processing failure for item file " + fileItem.getId());
    }
  }

  private static void clearThumbnail(FileItem fileItem) {
    fileItem.setProcessedPath(null);
    fileItem.setProcessedFileLength(0);
    fileItem.setProcessedFileType(null);
    fileItem.setProcessedWidth(0);
    fileItem.setProcessedHeight(0);
  }

  private static void clearThumbnail(ItemFileItem fileItem) {
    fileItem.setProcessedPath(null);
    fileItem.setProcessedFileLength(0);
    fileItem.setProcessedFileType(null);
    fileItem.setProcessedWidth(0);
    fileItem.setProcessedHeight(0);
  }

  private static void deleteFile(String path) {
    if (StringUtils.isBlank(path)) {
      return;
    }
    File file = FileSystemCommand.getFileServerRootPath(path);
    if (file != null && file.isFile() && !file.delete()) {
      LOG.warn("Failed to delete thumbnail file: " + path);
    }
  }

  private static class ThumbnailResult {
    private final String path;
    private final long length;
    private final String type;
    private final int width;
    private final int height;

    ThumbnailResult(String path, long length, String type, int width, int height) {
      this.path = path;
      this.length = length;
      this.type = type;
      this.width = width;
      this.height = height;
    }

    public String getPath() {
      return path;
    }

    public long getLength() {
      return length;
    }

    public String getType() {
      return type;
    }

    public int getWidth() {
      return width;
    }

    public int getHeight() {
      return height;
    }
  }
}
