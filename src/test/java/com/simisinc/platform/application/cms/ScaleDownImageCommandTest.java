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

package com.simisinc.platform.application.cms;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mockStatic;

import java.awt.image.BufferedImage;
import java.io.File;
import java.nio.file.Path;

import javax.imageio.ImageIO;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.ArgumentCaptor;
import org.mockito.MockedStatic;

import com.simisinc.platform.application.filesystem.FileSystemCommand;
import com.simisinc.platform.domain.model.cms.Image;
import com.simisinc.platform.domain.model.cms.ImageVersion;
import com.simisinc.platform.infrastructure.persistence.cms.ImageRepository;
import com.zeroio.platform.presentation.controller.FileModulesConstants;

/**
 * @author matt rajkowski
 * @created 12/23/26 5:15 PM
 */
class ScaleDownImageCommandTest {

  @Test
  void preservesGeneratedDatePath(@TempDir Path tempDirectory) throws Exception {
    File originalFile = tempDirectory.resolve("original.jpg").toFile();
    ImageIO.write(new BufferedImage(100, 50, BufferedImage.TYPE_INT_RGB), "jpg", originalFile);

    File scaledFile = tempDirectory.resolve("images/2026/12/23/scaled.jpg").toFile();
    assertTrue(scaledFile.getParentFile().mkdirs());

    Image image = new Image();
    image.setId(7L);
    image.setFilename("original.jpg");
    image.setFileServerPath("images/2025/01/02/original.jpg");
    image.setFileType("image/jpeg");
    image.setModifiedBy(3L);

    Image savedImage = new Image();
    savedImage.setId(image.getId());

    ImageVersion savedVersion = new ImageVersion();
    savedVersion.setId(11L);

    try (MockedStatic<FileSystemCommand> fileSystem = mockStatic(FileSystemCommand.class);
        MockedStatic<SaveImageVersionCommand> saveVersion = mockStatic(SaveImageVersionCommand.class);
        MockedStatic<ImageRepository> imageRepository = mockStatic(ImageRepository.class)) {
      fileSystem.when(() -> FileSystemCommand.getFileServerRootPath(image.getFileServerPath()))
          .thenReturn(originalFile);
      fileSystem.when(() -> FileSystemCommand.generateTempFile(FileModulesConstants.IMAGES, 3L, "jpg"))
          .thenReturn(scaledFile);
      fileSystem.when(() -> FileSystemCommand.getFileServerRelativePath(scaledFile))
          .thenReturn(Path.of("images", "2026", "12", "23", "scaled.jpg").toString());

      ArgumentCaptor<ImageVersion> versionCaptor = ArgumentCaptor.forClass(ImageVersion.class);
      saveVersion.when(() -> SaveImageVersionCommand.addNewVersion(
          org.mockito.ArgumentMatchers.eq(7L), versionCaptor.capture())).thenReturn(savedVersion);
      imageRepository.when(() -> ImageRepository.findById(7L)).thenReturn(savedImage);

      assertEquals(savedImage, ScaleDownImageCommand.scaleDownImage(image, 50));
      assertEquals(Path.of("images", "2026", "12", "23", "scaled.jpg").toString(),
          versionCaptor.getValue().getFileServerPath());
    }
  }
}
