/*
 * Copyright 2026 Matt Rajkowski (https://www.github.com/rajkowski)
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

package com.simisinc.platform.application.cms;

import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.File;
import java.sql.Timestamp;

import javax.imageio.ImageIO;

import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.simisinc.platform.application.DataException;
import com.simisinc.platform.application.filesystem.FileSystemCommand;
import com.simisinc.platform.domain.model.cms.Image;
import com.simisinc.platform.infrastructure.persistence.cms.ImageRepository;
import com.zeroio.platform.application.cms.ImageScalingUtility;

/**
 * Generates thumbnails for images with optimal quality compression
 * Thumbnails are maximum 512x512 pixels while maintaining aspect ratio
 *
 * @author matt rajkowski
 * @created 1/31/26 4:30 PM
 */
public class GenerateThumbnailCommand {

  private static Log LOG = LogFactory.getLog(GenerateThumbnailCommand.class);

  private static final int MAX_THUMBNAIL_SIZE = 512;
  private static final float THUMBNAIL_QUALITY = 0.85f; // 85% quality for good compression

  /**
   * Generate a thumbnail for the given image
   *
   * @param image The image to generate a thumbnail for
   * @return The updated image with thumbnail information
   * @throws DataException if thumbnail generation fails
   */
  public static Image generateThumbnail(Image image) throws DataException {
    if (image == null || image.getId() <= 0) {
      throw new DataException("Invalid image");
    }

    String thumbnailPathToFile = null;
    try {
      String pathToFile = image.getFileServerPath();
      File originalFile = FileSystemCommand.getFileServerRootPath(pathToFile);
      if (originalFile == null || !originalFile.isFile()) {
        throw new DataException("Original image file not found for id: " + image.getId());
      }

      BufferedImage originalImage = ImageIO.read(originalFile);
      if (originalImage == null) {
        throw new DataException("Could not read image file");
      }

      if (originalImage.getWidth() <= MAX_THUMBNAIL_SIZE && originalImage.getHeight() <= MAX_THUMBNAIL_SIZE) {
        LOG.debug("Image is already smaller than thumbnail size, no need to create thumbnail");
        image.setProcessedPath(pathToFile);
        image.setProcessedFileLength(originalFile.length());
        image.setProcessedFileType(image.getFileType());
        image.setProcessedWidth(originalImage.getWidth());
        image.setProcessedHeight(originalImage.getHeight());
        return saveThumbnail(image);
      }

      int extensionIndex = pathToFile.lastIndexOf('.');
      String basePath = extensionIndex > pathToFile.lastIndexOf('/') ? pathToFile.substring(0, extensionIndex) : pathToFile;
      thumbnailPathToFile = basePath + "-thumb" + (extensionIndex > pathToFile.lastIndexOf('/') ? pathToFile.substring(extensionIndex) : "");
      File thumbnailFile = FileSystemCommand.getFileServerRootPath(thumbnailPathToFile);
      if (thumbnailFile == null) {
        throw new DataException("Thumbnail file path could not be resolved for id: " + image.getId());
      }

      int originalWidth = originalImage.getWidth();
      int originalHeight = originalImage.getHeight();
      int thumbnailWidth;
      int thumbnailHeight;

      if (originalWidth > originalHeight) {
        thumbnailWidth = MAX_THUMBNAIL_SIZE;
        thumbnailHeight = (int) Math.round((double) originalHeight * MAX_THUMBNAIL_SIZE / originalWidth);
      } else {
        thumbnailHeight = MAX_THUMBNAIL_SIZE;
        thumbnailWidth = (int) Math.round((double) originalWidth * MAX_THUMBNAIL_SIZE / originalHeight);
      }

      LOG.debug("Creating thumbnail: " + thumbnailWidth + "x" + thumbnailHeight + " from " + originalWidth + "x" + originalHeight);

      ImageScalingUtility.scaleAndWriteImage(
          originalImage,
          thumbnailWidth,
          thumbnailHeight,
          ImageScalingUtility.extractFileType(image.getFileType()),
          THUMBNAIL_QUALITY,
          thumbnailFile,
          RenderingHints.VALUE_INTERPOLATION_BILINEAR);

      image.setProcessedPath(thumbnailPathToFile);
      image.setProcessedFileLength(thumbnailFile.length());
      image.setProcessedFileType(image.getFileType());
      image.setProcessedWidth(thumbnailWidth);
      image.setProcessedHeight(thumbnailHeight);
      Image savedImage = saveThumbnail(image);

      LOG.info("Thumbnail generated successfully: " + thumbnailFile.getAbsolutePath() + " (" + thumbnailFile.length() + " bytes)");
      return savedImage;
    } catch (Exception e) {
      if (thumbnailPathToFile != null) {
        deleteThumbnailFile(thumbnailPathToFile);
      }
      markFailed(image);
      LOG.error("Error generating thumbnail for image " + image.getId(), e);
      throw new DataException("Failed to generate thumbnail: " + e.getMessage());
    }
  }

  private static Image saveThumbnail(Image image) throws DataException {
    image.setProcessed(new Timestamp(System.currentTimeMillis()));
    Image savedImage = ImageRepository.save(image);
    if (savedImage == null) {
      throw new DataException("Failed to save thumbnail processing status to database");
    }
    return savedImage;
  }

  private static void markFailed(Image image) {
    image.setProcessed(new Timestamp(System.currentTimeMillis()));
    image.setProcessedPath(null);
    image.setProcessedFileLength(0);
    image.setProcessedFileType(null);
    image.setProcessedWidth(0);
    image.setProcessedHeight(0);
    if (ImageRepository.save(image) == null) {
      LOG.error("Failed to record thumbnail processing failure for image " + image.getId());
    }
  }

  /**
   * Delete the thumbnail file for the given image
   *
   * @param image The image whose thumbnail should be deleted
   */
  public static void deleteThumbnail(Image image) {
    if (image == null || image.getProcessedPath() == null) {
      return;
    }
    deleteThumbnailFile(image.getProcessedPath());
  }

  private static void deleteThumbnailFile(String path) {
    try {
      File thumbnailFile = FileSystemCommand.getFileServerRootPath(path);
      if (thumbnailFile != null && thumbnailFile.exists()) {
        if (thumbnailFile.delete()) {
          LOG.debug("Deleted thumbnail file: " + path);
        } else {
          LOG.warn("Failed to delete thumbnail file: " + path);
        }
      }
    } catch (Exception e) {
      LOG.error("Error deleting thumbnail file " + path, e);
    }
  }
}
