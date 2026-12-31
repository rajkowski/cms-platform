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

package com.simisinc.platform.application.cms;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mockStatic;

import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.MockedStatic;

import com.simisinc.platform.application.DataException;
import com.simisinc.platform.application.filesystem.FileSystemCommand;
import com.simisinc.platform.domain.model.cms.Image;
import com.simisinc.platform.infrastructure.persistence.cms.ImageRepository;

class GenerateThumbnailCommandTest {

  @Test
  void marksImageProcessedWhenOriginalIsMissing() {
    Image image = image("images/missing.png");

    try (MockedStatic<FileSystemCommand> fileSystem = mockStatic(FileSystemCommand.class);
        MockedStatic<ImageRepository> repository = mockStatic(ImageRepository.class)) {
      fileSystem.when(() -> FileSystemCommand.getFileServerRootPath(image.getFileServerPath()))
          .thenReturn(null);
      repository.when(() -> ImageRepository.save(image)).thenReturn(image);

      assertThrows(DataException.class, () -> GenerateThumbnailCommand.generateThumbnail(image));

      assertNotNull(image.getProcessed());
      assertNull(image.getProcessedPath());
    }
  }

  @Test
  void marksImageProcessedWhenImageCannotBeDecoded(@TempDir Path tempDirectory) throws Exception {
    File sourceFile = tempDirectory.resolve("corrupt.png").toFile();
    Files.writeString(sourceFile.toPath(), "not an image");
    Image image = image("images/corrupt.png");

    try (MockedStatic<FileSystemCommand> fileSystem = mockStatic(FileSystemCommand.class);
        MockedStatic<ImageRepository> repository = mockStatic(ImageRepository.class)) {
      fileSystem.when(() -> FileSystemCommand.getFileServerRootPath(image.getFileServerPath()))
          .thenReturn(sourceFile);
      repository.when(() -> ImageRepository.save(image)).thenReturn(image);

      assertThrows(DataException.class, () -> GenerateThumbnailCommand.generateThumbnail(image));

      assertNotNull(image.getProcessed());
      assertNull(image.getProcessedPath());
    }
  }

  private Image image(String path) {
    Image image = new Image();
    image.setId(1L);
    image.setFileServerPath(path);
    image.setFileType("image/png");
    return image;
  }
}
