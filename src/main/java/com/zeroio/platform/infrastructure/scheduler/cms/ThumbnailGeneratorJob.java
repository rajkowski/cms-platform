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

package com.zeroio.platform.infrastructure.scheduler.cms;

import java.time.Duration;
import java.util.List;

import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;
import org.jobrunr.jobs.annotations.Job;

import com.github.rajkowski.database.DataConstraints;
import com.simisinc.platform.application.DataException;
import com.simisinc.platform.application.cms.GenerateThumbnailCommand;
import com.simisinc.platform.application.filesystem.FileSystemCommand;
import com.simisinc.platform.domain.model.cms.FileItem;
import com.simisinc.platform.domain.model.cms.Image;
import com.simisinc.platform.domain.model.items.ItemFileItem;
import com.simisinc.platform.infrastructure.distributedlock.LockManager;
import com.simisinc.platform.infrastructure.persistence.cms.FileItemRepository;
import com.simisinc.platform.infrastructure.persistence.cms.FileSpecification;
import com.simisinc.platform.infrastructure.persistence.cms.ImageRepository;
import com.simisinc.platform.infrastructure.persistence.cms.ImageSpecification;
import com.simisinc.platform.infrastructure.persistence.items.ItemFileItemRepository;
import com.simisinc.platform.infrastructure.persistence.items.ItemFileSpecification;
import com.simisinc.platform.infrastructure.scheduler.SchedulerManager;
import com.zeroio.platform.application.cms.GenerateFileThumbnailCommand;
import com.zeroio.platform.infrastructure.scheduler.TenantAwareJobRunner;

/**
 * Generates thumbnails for newly added images and files.
 */
public class ThumbnailGeneratorJob {

  private static Log LOG = LogFactory.getLog(ThumbnailGeneratorJob.class);

  private static final int BATCH_SIZE = 100;

  @Job(name = "Generate thumbnails")
  public static void execute() {
    TenantAwareJobRunner.runDefaultAndAllActive(ThumbnailGeneratorJob::executeForTenant);
  }

  private static void executeForTenant() {
    String lock = LockManager.lock(SchedulerManager.THUMBNAIL_GENERATOR_JOB, Duration.ofMinutes(5));
    if (lock == null) {
      return;
    }
    if (FileSystemCommand.getFileServerRootPath() == null) {
      LOG.error("Skipping thumbnail generation because the file storage location is not configured or available");
      return;
    }

    int generatedCount = 0;
    int failedCount = 0;

    ImageSpecification imageSpecification = new ImageSpecification();
    imageSpecification.setThumbnailNeeded(true);
    List<Image> images = ImageRepository.findAll(imageSpecification, batchConstraints());
    for (Image image : images) {
      try {
        GenerateThumbnailCommand.generateThumbnail(image);
        ++generatedCount;
      } catch (DataException e) {
        ++failedCount;
        LOG.error("Thumbnail generation failed for image " + image.getId() + ": " + e.getMessage());
      }
    }

    FileSpecification fileSpecification = new FileSpecification();
    fileSpecification.setIsThumbnailProcessed(false);
    List<FileItem> files = FileItemRepository.findAll(fileSpecification, batchConstraints());
    for (FileItem file : files) {
      try {
        GenerateFileThumbnailCommand.generateThumbnail(file);
        ++generatedCount;
      } catch (DataException e) {
        ++failedCount;
        LOG.error("Thumbnail generation failed for file " + file.getId() + ": " + e.getMessage());
      }
    }

    ItemFileSpecification itemFileSpecification = new ItemFileSpecification();
    itemFileSpecification.setIsThumbnailProcessed(false);
    List<ItemFileItem> itemFiles = ItemFileItemRepository.findAll(itemFileSpecification, batchConstraints());
    for (ItemFileItem itemFile : itemFiles) {
      try {
        GenerateFileThumbnailCommand.generateThumbnail(itemFile);
        ++generatedCount;
      } catch (DataException e) {
        ++failedCount;
        LOG.error("Thumbnail generation failed for item file " + itemFile.getId() + ": " + e.getMessage());
      }
    }

    if (generatedCount > 0 || failedCount > 0) {
      LOG.info("Thumbnail generation complete: " + generatedCount + " processed; " + failedCount + " failed");
    }
  }

  private static DataConstraints batchConstraints() {
    return new DataConstraints(1, BATCH_SIZE, "created", "ASC");
  }
}
