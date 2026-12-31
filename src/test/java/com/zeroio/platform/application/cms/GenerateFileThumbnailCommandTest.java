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
import org.apache.poi.xwpf.usermodel.XWPFDocument;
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
  void generatesThumbnailForPlainText(@TempDir Path tempDirectory) throws Exception {
    File sourceFile = tempDirectory.resolve("notes.txt").toFile();
    Files.writeString(sourceFile.toPath(), "First paragraph with enough words to wrap onto multiple lines.\n\n"
        + "Second paragraph remains visible as a separate block of document text.");

    assertTextThumbnail(tempDirectory, sourceFile, "uploads/notes.txt", "text", "text/plain", "txt");
  }

  @Test
  void generatesThumbnailForMarkdown(@TempDir Path tempDirectory) throws Exception {
    File sourceFile = tempDirectory.resolve("readme.md").toFile();
    Files.writeString(sourceFile.toPath(), "# Project Overview\n\n"
        + "This **formatted** paragraph is rendered as plain text.\n\n- First item\n- Second item");

    assertTextThumbnail(tempDirectory, sourceFile, "uploads/readme.md", "text", "text/markdown", "md");
  }

  @Test
  void generatesThumbnailForWordDocument(@TempDir Path tempDirectory) throws Exception {
    File sourceFile = tempDirectory.resolve("document.docx").toFile();
    try (XWPFDocument document = new XWPFDocument();
        FileOutputStream output = new FileOutputStream(sourceFile)) {
      document.createParagraph().createRun().setText("The first paragraph in a Word document.");
      document.createParagraph().createRun().setText("A second paragraph provides more preview text.");
      document.write(output);
    }

    assertTextThumbnail(tempDirectory, sourceFile, "uploads/document.docx", "document",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "docx");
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

  private void assertTextThumbnail(Path tempDirectory, File sourceFile, String sourcePath, String fileType,
      String mimeType, String extension) throws Exception {
    File thumbnailFile = tempDirectory.resolve(sourceFile.getName().replaceFirst("\\.[^.]+$", "") + "-thumb.png")
        .toFile();
    FileItem fileItem = fileItem(sourcePath, fileType, mimeType, extension);

    try (MockedStatic<FileSystemCommand> fileSystem = mockStatic(FileSystemCommand.class);
        MockedStatic<FileItemRepository> repository = mockStatic(FileItemRepository.class)) {
      mockPaths(fileSystem, fileItem.getFileServerPath(), sourceFile, thumbnailFile);
      repository.when(() -> FileItemRepository.saveThumbnail(fileItem)).thenReturn(true);

      FileItem result = GenerateFileThumbnailCommand.generateThumbnail(fileItem);
      BufferedImage thumbnail = ImageIO.read(thumbnailFile);

      assertEquals(396, result.getProcessedWidth());
      assertEquals(512, result.getProcessedHeight());
      assertNotNull(thumbnail);
      assertTrue(containsDocumentText(thumbnail));
    }
  }

  private boolean containsDocumentText(BufferedImage image) {
    for (int y = 0; y < image.getHeight(); y++) {
      for (int x = 0; x < image.getWidth(); x++) {
        if ((image.getRGB(x, y) & 0x00ffffff) != 0x00ffffff) {
          return true;
        }
      }
    }
    return false;
  }

  private void mockPaths(MockedStatic<FileSystemCommand> fileSystem, String sourcePath, File sourceFile,
      File thumbnailFile) {
    fileSystem.when(() -> FileSystemCommand.getFileServerRootPath(sourcePath)).thenReturn(sourceFile);
    fileSystem.when(() -> FileSystemCommand.getFileServerRootPath("uploads/"
        + thumbnailFile.getName())).thenReturn(thumbnailFile);
  }
}
