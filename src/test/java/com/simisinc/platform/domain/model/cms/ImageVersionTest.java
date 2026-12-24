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

package com.simisinc.platform.domain.model.cms;

import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;

class ImageVersionTest {

  @Test
  void defaultsToCenteredFocalPoint() {
    ImageVersion version = new ImageVersion();

    Assertions.assertFalse(version.hasFocalPoint());
    Assertions.assertEquals("50% 50%", version.getFocalPointPosition());
  }

  @Test
  void formatsVersionFocalPoint() {
    ImageVersion version = new ImageVersion();
    version.setFocalPointX(12.345);
    version.setFocalPointY(80.0);

    Assertions.assertTrue(version.hasFocalPoint());
    Assertions.assertEquals("12.35% 80.00%", version.getFocalPointPosition());
  }
}
