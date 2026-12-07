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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mockStatic;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.simisinc.platform.application.DataException;
import com.simisinc.platform.application.admin.LoadSitePropertyCommand;

/**
 * Tests Unsplash response validation and shaping.
 *
 * @author matt rajkowski
 * @created 12/6/26 9:05 PM
 */
class UnsplashCommandTest {

  @Test
  void requiresAccessAndSecretKeys() {
    try (var properties = mockStatic(LoadSitePropertyCommand.class)) {
      properties.when(() -> LoadSitePropertyCommand.loadByName("unsplash.accessKey")).thenReturn("access");
      properties.when(() -> LoadSitePropertyCommand.loadByName("unsplash.secretKey")).thenReturn("");
      assertFalse(UnsplashCommand.isConfigured());

      properties.when(() -> LoadSitePropertyCommand.loadByName("unsplash.secretKey")).thenReturn("secret");
      assertTrue(UnsplashCommand.isConfigured());
    }
  }

  @Test
  void parsesSearchResultsAndAddsAttribution() throws Exception {
    String json = """
        {
          "total": 42,
          "total_pages": 3,
          "results": [{
            "id": "abc-123",
            "width": 4000,
            "height": 3000,
            "description": "A desk",
            "alt_description": "desk near a window",
            "urls": {
              "small": "https://images.unsplash.com/photo-1?w=400",
              "regular": "https://images.unsplash.com/photo-1?w=1080"
            },
            "links": {
              "html": "https://unsplash.com/photos/abc-123"
            },
            "user": {
              "name": "Test Photographer",
              "username": "test",
              "links": {
                "html": "https://unsplash.com/@test"
              }
            }
          }]
        }
        """;

    Map<String, Object> result = UnsplashCommand.parseSearchResults(
        new ObjectMapper().readTree(json), 2, 20, "Example CMS");

    assertEquals(42, result.get("total"));
    assertEquals(3, result.get("totalPages"));
    Map<String, Object> photo = (Map<String, Object>) ((List) result.get("photos")).get(0);
    assertEquals("abc-123", photo.get("id"));
    assertTrue(photo.get("photoUrl").toString().contains("utm_source=Example+CMS"));
    assertTrue(photo.get("photographerUrl").toString().contains("utm_medium=referral"));
  }

  @Test
  void rejectsUnsafePhotoIdsAndDownloadHosts() {
    assertTrue(UnsplashCommand.isValidPhotoId("abc-123_X"));
    assertFalse(UnsplashCommand.isValidPhotoId("../photo"));
    assertThrows(DataException.class,
        () -> UnsplashCommand.buildDownloadUrl("https://example.com/photo.jpg"));
    assertThrows(DataException.class,
        () -> UnsplashCommand.buildDownloadUrl("http://images.unsplash.com/photo.jpg"));
  }

  @Test
  void createsBoundedJpegDownloadUrl() throws DataException {
    String url = UnsplashCommand.buildDownloadUrl(
        "https://images.unsplash.com/photo-1?ixid=application-id");

    assertTrue(url.contains("ixid=application-id"));
    assertTrue(url.contains("fm=jpg"));
    assertTrue(url.contains("w=3000"));
  }
}
