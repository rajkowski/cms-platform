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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mockStatic;

import java.awt.Dimension;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;

import javax.imageio.ImageIO;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.poi.xslf.usermodel.XMLSlideShow;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.MockedStatic;

import com.simisinc.platform.application.DataException;
import com.simisinc.platform.application.filesystem.FileSystemCommand;
import com.simisinc.platform.domain.model.cms.FileItem;
import com.simisinc.platform.domain.model.items.ItemFileItem;
import com.simisinc.platform.infrastructure.persistence.cms.FileItemRepository;
import com.simisinc.platform.infrastructure.persistence.items.ItemFileItemRepository;

class GenerateFileThumbnailCommandTest {

  @Test
  void generatesThumbnailForImage(@TempDir Path tempDirectory) throws Exception {
    File sourceFile = tempDirectory.resolve("source.png").toFile();
    File thumbnailFile = tempDirectory.resolve("source-thumb.png").toFile();
    ImageIO.write(new BufferedImage(1024, 256, BufferedImage.TYPE_INT_RGB), "png", sourceFile);

    FileItem fileItem = fileItem("uploads/source.png", "image", "image/png", "png");

    try (MockedStatic<FileSystemCommand> fileSystem = mockStatic(FileSystemCommand.class);
        MockedStatic<FileItemRepository> repository = mockStatic(FileItemRepository.class)) {
      mockPaths(fileSystem, fileItem.getFileServerPath(), sourceFile, thumbnailFile);
      repository.when(() -> FileItemRepository.saveThumbnail(fileItem)).thenReturn(true);

      FileItem result = GenerateFileThumbnailCommand.generateThumbnail(fileItem);

      assertEquals("uploads/source-thumb.png", result.getProcessedPath());
      assertEquals("image/png", result.getProcessedFileType());
      assertEquals(512, result.getProcessedWidth());
      assertEquals(128, result.getProcessedHeight());
      assertNotNull(result.getThumbnailProcessed());
      assertTrue(thumbnailFile.isFile());
    }
  }

  @Test
  void generatesThumbnailForFirstPdfPage(@TempDir Path tempDirectory) throws Exception {
    File sourceFile = tempDirectory.resolve("document.pdf").toFile();
    File thumbnailFile = tempDirectory.resolve("document-thumb.png").toFile();
    try (PDDocument document = new PDDocument()) {
      document.addPage(new PDPage());
      document.save(sourceFile);
    }

    FileItem fileItem = fileItem("uploads/document.pdf", "pdf", "application/pdf", "pdf");

    try (MockedStatic<FileSystemCommand> fileSystem = mockStatic(FileSystemCommand.class);
        MockedStatic<FileItemRepository> repository = mockStatic(FileItemRepository.class)) {
      mockPaths(fileSystem, fileItem.getFileServerPath(), sourceFile, thumbnailFile);
      repository.when(() -> FileItemRepository.saveThumbnail(fileItem)).thenReturn(true);

      FileItem result = GenerateFileThumbnailCommand.generateThumbnail(fileItem);

      assertEquals(396, result.getProcessedWidth());
      assertEquals(512, result.getProcessedHeight());
      assertTrue(thumbnailFile.isFile());
    }
  }

  @Test
  void generatesThumbnailForFirstPowerPointSlide(@TempDir Path tempDirectory) throws Exception {
    File sourceFile = tempDirectory.resolve("presentation.pptx").toFile();
    File thumbnailFile = tempDirectory.resolve("presentation-thumb.png").toFile();
    try (XMLSlideShow slideShow = new XMLSlideShow();
        FileOutputStream output = new FileOutputStream(sourceFile)) {
      slideShow.setPageSize(new Dimension(1280, 720));
      slideShow.createSlide();
      slideShow.write(output);
    }

    FileItem fileItem = fileItem("uploads/presentation.pptx", "presentation",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation", "pptx");

    try (MockedStatic<FileSystemCommand> fileSystem = mockStatic(FileSystemCommand.class);
        MockedStatic<FileItemRepository> repository = mockStatic(FileItemRepository.class)) {
      mockPaths(fileSystem, fileItem.getFileServerPath(), sourceFile, thumbnailFile);
      repository.when(() -> FileItemRepository.saveThumbnail(fileItem)).thenReturn(true);

      FileItem result = GenerateFileThumbnailCommand.generateThumbnail(fileItem);

      assertEquals(512, result.getProcessedWidth());
      assertEquals(288, result.getProcessedHeight());
      assertTrue(thumbnailFile.isFile());
    }
  }

  @Test
  void marksFileProcessedWhenOriginalIsMissing() {
    FileItem fileItem = fileItem("uploads/missing.pdf", "pdf", "application/pdf", "pdf");

    try (MockedStatic<FileSystemCommand> fileSystem = mockStatic(FileSystemCommand.class);
        MockedStatic<FileItemRepository> repository = mockStatic(FileItemRepository.class)) {
      fileSystem.when(() -> FileSystemCommand.getFileServerRootPath(fileItem.getFileServerPath()))
          .thenReturn(null);
      repository.when(() -> FileItemRepository.saveThumbnail(fileItem)).thenReturn(true);

      assertThrows(DataException.class, () -> GenerateFileThumbnailCommand.generateThumbnail(fileItem));

      assertNotNull(fileItem.getThumbnailProcessed());
      assertNull(fileItem.getProcessedPath());
    }
  }

  @Test
  void marksItemFileProcessedWhenImageCannotBeDecoded(@TempDir Path tempDirectory) throws Exception {
    File sourceFile = tempDirectory.resolve("corrupt.png").toFile();
    Files.writeString(sourceFile.toPath(), "not an image");
    ItemFileItem fileItem = new ItemFileItem();
    fileItem.setId(2L);
    fileItem.setFileServerPath("uploads/corrupt.png");
    fileItem.setFileType("image");
    fileItem.setMimeType("image/png");
    fileItem.setExtension("png");

    try (MockedStatic<FileSystemCommand> fileSystem = mockStatic(FileSystemCommand.class);
        MockedStatic<ItemFileItemRepository> repository = mockStatic(ItemFileItemRepository.class)) {
      fileSystem.when(() -> FileSystemCommand.getFileServerRootPath(fileItem.getFileServerPath()))
          .thenReturn(sourceFile);
      repository.when(() -> ItemFileItemRepository.saveThumbnail(fileItem)).thenReturn(true);

      assertThrows(DataException.class, () -> GenerateFileThumbnailCommand.generateThumbnail(fileItem));

      assertNotNull(fileItem.getThumbnailProcessed());
      assertNull(fileItem.getProcessedPath());
    }
  }

  private FileItem fileItem(String path, String fileType, String mimeType, String extension) {
    FileItem fileItem = new FileItem();
    fileItem.setId(1L);
    fileItem.setFileServerPath(path);
    fileItem.setFileType(fileType);
    fileItem.setMimeType(mimeType);
    fileItem.setExtension(extension);
    return fileItem;
  }

  private void mockPaths(MockedStatic<FileSystemCommand> fileSystem, String sourcePath, File sourceFile,
      File thumbnailFile) {
    fileSystem.when(() -> FileSystemCommand.getFileServerRootPath(sourcePath)).thenReturn(sourceFile);
    fileSystem.when(() -> FileSystemCommand.getFileServerRootPath("uploads/"
        + thumbnailFile.getName())).thenReturn(thumbnailFile);
  }
}
