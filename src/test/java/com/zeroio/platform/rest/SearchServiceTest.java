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
package com.zeroio.platform.rest;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.when;

import java.lang.reflect.Method;
import java.sql.ResultSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Answers;
import org.mockito.MockedStatic;
import org.mockito.Mockito;

import com.github.rajkowski.database.DB;
import com.github.rajkowski.database.DataConstraints;
import com.github.rajkowski.database.Select;
import com.simisinc.platform.application.admin.LoadSitePropertyCommand;
import com.simisinc.platform.domain.model.cms.SearchResult;
import com.simisinc.platform.infrastructure.persistence.cms.UnifiedSearchRepository;
import com.simisinc.platform.infrastructure.persistence.cms.UnifiedSearchSpecification;
import com.simisinc.platform.presentation.controller.UserSession;
import com.simisinc.platform.rest.controller.ServiceContext;
import com.simisinc.platform.rest.controller.ServiceResponse;
import com.simisinc.platform.rest.controller.ServiceResponseCommand;
import com.zeroio.platform.domain.model.Region;
import com.zeroio.platform.application.ai.RerankingCommand;
import com.zeroio.platform.domain.model.cms.SearchCriteria;
import com.zeroio.platform.infrastructure.persistence.RegionRepository;

class SearchServiceTest {

  private ServiceContext context;
  private SearchService service;
  private MockedStatic<LoadSitePropertyCommand> properties;

  @BeforeEach
  void setUp() {
    properties = mockStatic(LoadSitePropertyCommand.class);
    context = mock(ServiceContext.class);
    when(context.getParameterAsInt("page", 1)).thenReturn(1);
    when(context.getParameterAsInt("size", 20)).thenReturn(20);
    when(context.getParameterAsInt("candidateLimit", 15)).thenReturn(15);
    when(context.getParameterAsInt("resultLimit", 5)).thenReturn(5);
    when(context.getUserId()).thenReturn(42L);
    service = new SearchService();
  }

  @AfterEach
  void tearDown() {
    properties.close();
  }

  @Test
  void parsesFiltersAndPreservesCallerVisibility() {
    when(context.getParameter("query")).thenReturn(" safety ");
    when(context.getParameter("fileTypes")).thenReturn("PDF, Image, pdf");
    when(context.getParameter("tags")).thenReturn("global, training, ,");
    when(context.getParameter("category")).thenReturn("work-instructions");
    when(context.getParameter("region")).thenReturn("US");
    when(context.getParameterAsArray("filter")).thenReturn(new String[] {
        "custom.Timing=Week 1|custom.Stage~ Draft , Published |name~Guide", "uniqueId=guide-1"
    });
    when(context.hasRole("content-manager")).thenReturn(true);
    Region region = new Region();
    region.setValues(new String[] { "us", "global" });
    AtomicReference<UnifiedSearchSpecification> captured = new AtomicReference<>();
    try (MockedStatic<UnifiedSearchRepository> repository = mockStatic(UnifiedSearchRepository.class);
        MockedStatic<RegionRepository> regions = mockStatic(RegionRepository.class)) {
      regions.when(() -> RegionRepository.findByCode("US")).thenReturn(region);
      repository.when(() -> UnifiedSearchRepository.findAll(any(), any())).thenAnswer(invocation -> {
        captured.set(invocation.getArgument(0));
        return List.of();
      });
      ServiceResponse response = service.get(context);
      assertEquals(200, response.getStatus());
      assertEquals(1, response.getMeta().get("pageIndex"));
      assertEquals("searchResult", response.getMeta().get("type"));
      UnifiedSearchSpecification specification = captured.get();
      assertEquals("safety", specification.getSearchTerm());
      assertArrayEquals(new String[] { "PDF", "Image", "pdf" }, specification.getFileTypes());
      assertEquals(42L, specification.getForUserId());
      assertTrue(specification.isContentManager());
      assertFalse(specification.isDataManager());
      assertArrayEquals(new String[] { "global", "training" }, specification.getFilterTags());
      assertArrayEquals(new String[] {
          SearchCriteria.PAGES, SearchCriteria.POSTS, SearchCriteria.RESOURCES
      }, specification.getTypes());
      assertArrayEquals(region.getValues(), specification.getRegionTags());
      assertArrayEquals(new String[] { "Timing", "Week 1" }, specification.getCustomFieldFilters().get(0));
      assertEquals(List.of("Draft", "Published"), specification.getFieldInFilters().get("custom.Stage"));
      assertEquals("Guide", specification.getSearchName());
      assertEquals("guide-1", specification.getUniqueId());
      assertEquals("work-instructions", specification.getCategoryUniqueId());
    }
  }

  @Test
  void preservesExplicitAttachmentTypes() {
    when(context.getParameterAsArray("type"))
        .thenReturn(new String[] { SearchCriteria.ATTACHMENTS, SearchCriteria.RESOURCE_FILES });
    AtomicReference<UnifiedSearchSpecification> captured = new AtomicReference<>();
    try (MockedStatic<UnifiedSearchRepository> repository = mockStatic(UnifiedSearchRepository.class)) {
      repository.when(() -> UnifiedSearchRepository.findAll(any(), any())).thenAnswer(invocation -> {
        captured.set(invocation.getArgument(0));
        return List.of();
      });

      assertEquals(200, service.get(context).getStatus());
      assertArrayEquals(new String[] { SearchCriteria.ATTACHMENTS, SearchCriteria.RESOURCE_FILES },
          captured.get().getTypes());
    }
  }

  @Test
  void usesGuestVisibilityAndDefaultPaging() {
    when(context.getUserId()).thenReturn(-1L);
    try (MockedStatic<UnifiedSearchRepository> repository = mockStatic(UnifiedSearchRepository.class)) {
      repository.when(() -> UnifiedSearchRepository.findAll(any(), any())).thenAnswer(invocation -> {
        UnifiedSearchSpecification specification = invocation.getArgument(0);
        DataConstraints constraints = invocation.getArgument(1);
        assertEquals(UserSession.GUEST_ID, specification.getForUserId());
        assertEquals(1, constraints.getPageNumber());
        assertFalse(specification.isContentManager());
        assertFalse(specification.isDataManager());
        assertFalse(specification.isIncludeSourceText());
        return List.of();
      });
      assertEquals(200, service.get(context).getStatus());
    }
  }

  @Test
  void requestsSourceTextAndReranksQueryResults() {
    when(context.getParameter("query")).thenReturn("safety");
    when(context.getParameter("rerank")).thenReturn("true");
    when(context.getParameterAsInt("page", 1)).thenReturn(3);
    SearchResult first = new SearchResult();
    first.setPageTitle("First");
    SearchResult second = new SearchResult();
    second.setPageTitle("Second");
    AtomicReference<UnifiedSearchSpecification> captured = new AtomicReference<>();
    try (MockedStatic<UnifiedSearchRepository> repository = mockStatic(UnifiedSearchRepository.class);
        MockedStatic<RerankingCommand> reranking = mockStatic(RerankingCommand.class)) {
      repository.when(() -> UnifiedSearchRepository.findAll(any(), any())).thenAnswer(invocation -> {
        captured.set(invocation.getArgument(0));
        DataConstraints constraints = invocation.getArgument(1);
        assertEquals(1, constraints.getPageNumber());
        assertEquals(15, constraints.getPageSize());
        constraints.setTotalRecordCount(42);
        return List.of(first, second);
      });
      reranking.when(RerankingCommand::isAvailable).thenReturn(true);
      reranking.when(() -> RerankingCommand.rerankResults(any(), any(), anyInt(), any()))
          .thenReturn(List.of(second, first));

      ServiceResponse response = service.get(context);

      assertTrue(captured.get().isIncludeSourceText());
      List<?> records = (List<?>) response.getData();
      assertEquals("Second", ((Map<?, ?>) records.get(0)).get("title"));
      assertEquals("First", ((Map<?, ?>) records.get(1)).get("title"));
      assertEquals(1, response.getMeta().get("pageIndex"));
      assertEquals(1, response.getMeta().get("totalPages"));
      assertEquals(2L, response.getMeta().get("totalItems"));
      reranking.verify(() -> RerankingCommand.rerankResults("safety", List.of(first, second), 5,
          List.of(first, second)));
    }
  }

  @Test
  void limitsUserConfiguredRerankingValues() {
    when(context.getParameter("query")).thenReturn("safety");
    when(context.getParameter("rerank")).thenReturn("true");
    when(context.getParameterAsInt("candidateLimit", 15)).thenReturn(500);
    when(context.getParameterAsInt("resultLimit", 5)).thenReturn(50);
    try (MockedStatic<UnifiedSearchRepository> repository = mockStatic(UnifiedSearchRepository.class);
        MockedStatic<RerankingCommand> reranking = mockStatic(RerankingCommand.class)) {
      repository.when(() -> UnifiedSearchRepository.findAll(any(), any())).thenAnswer(invocation -> {
        DataConstraints constraints = invocation.getArgument(1);
        assertEquals(30, constraints.getPageSize());
        return List.of();
      });
      reranking.when(RerankingCommand::isAvailable).thenReturn(true);
      reranking.when(() -> RerankingCommand.rerankResults(any(), any(), anyInt(), any())).thenReturn(List.of());

      assertEquals(200, service.get(context).getStatus());
      reranking.verify(() -> RerankingCommand.rerankResults("safety", List.of(), 20, List.of()));
    }
  }

  @Test
  void letsClientDisableReranking() {
    when(context.getParameter("query")).thenReturn("safety");
    when(context.getParameter("rerank")).thenReturn("false");
    when(context.getParameterAsInt("page", 1)).thenReturn(3);
    try (MockedStatic<UnifiedSearchRepository> repository = mockStatic(UnifiedSearchRepository.class);
        MockedStatic<RerankingCommand> reranking = mockStatic(RerankingCommand.class)) {
      repository.when(() -> UnifiedSearchRepository.findAll(any(), any())).thenAnswer(invocation -> {
        UnifiedSearchSpecification specification = invocation.getArgument(0);
        DataConstraints constraints = invocation.getArgument(1);
        assertFalse(specification.isIncludeSourceText());
        assertEquals(3, constraints.getPageNumber());
        assertEquals(20, constraints.getPageSize());
        return List.of();
      });
      reranking.when(RerankingCommand::isAvailable).thenReturn(true);

      assertEquals(200, service.get(context).getStatus());
      reranking.verify(RerankingCommand::isAvailable, org.mockito.Mockito.never());
      reranking.verify(() -> RerankingCommand.rerankResults(any(), any(), anyInt(), any()),
          org.mockito.Mockito.never());
    }
  }

  @Test
  void rejectsNonPositiveRerankingLimits() {
    when(context.getParameter("query")).thenReturn("safety");
    when(context.getParameter("rerank")).thenReturn("true");
    when(context.getParameterAsInt("candidateLimit", 15)).thenReturn(0);
    try (MockedStatic<UnifiedSearchRepository> repository = mockStatic(UnifiedSearchRepository.class);
        MockedStatic<RerankingCommand> reranking = mockStatic(RerankingCommand.class)) {
      reranking.when(RerankingCommand::isAvailable).thenReturn(true);

      assertEquals(400, service.get(context).getStatus());
      repository.verifyNoInteractions();
    }
  }

  @Test
  void rejectsMalformedFiltersBeforeQuerying() {
    for (String filter : List.of("unknown=value", "custom.=value", "custom.Stage~ , ", "name=", "broken",
        "uniqueId~guide")) {
      when(context.getParameterAsArray("filter")).thenReturn(new String[] { filter });
      try (MockedStatic<UnifiedSearchRepository> repository = mockStatic(UnifiedSearchRepository.class)) {
        assertEquals(400, service.get(context).getStatus(), filter);
        repository.verifyNoInteractions();
      }
    }
  }

  @Test
  void rejectsInvalidPagingBeforeQuerying() {
    when(context.getParameterAsInt("page", 1)).thenReturn(0);
    try (MockedStatic<UnifiedSearchRepository> repository = mockStatic(UnifiedSearchRepository.class)) {
      assertEquals(400, service.get(context).getStatus());
      repository.verifyNoInteractions();
    }
  }

  @Test
  void expandsExcerptsTextAndDetails() {
    when(context.getParameterAsArray("expand")).thenReturn(new String[] { "text,details" });
    SearchResult result = new SearchResult();
    result.setType("calendar");
    result.setPageTitle("Safety");
    result.setLink("/safety");
    result.setHighlight("Safety ${b}Guide${/b}");
    result.setTags(new String[] { "training" });
    result.setSourceText("Complete safety document beyond the excerpt.");
    try (MockedStatic<UnifiedSearchRepository> repository = mockStatic(UnifiedSearchRepository.class)) {
      repository.when(() -> UnifiedSearchRepository.findAll(any(), any())).thenAnswer(invocation -> {
        UnifiedSearchSpecification specification = invocation.getArgument(0);
        assertTrue(specification.isIncludeSourceText());
        return List.of(result);
      });
      ServiceResponse response = service.get(context);
      List<?> records = (List<?>) response.getData();
      Map<?, ?> record = Objects.requireNonNull((Map<?, ?>) records.get(0));
      assertEquals("Safety <strong>Guide</strong>", record.get("excerpt"));
      assertEquals(result.getSourceText(), record.get("text"));
      assertTrue(record.containsKey("tags"));
      String json = ServiceResponseCommand.toJson(response);
      assertTrue(json.contains("\"data\""));
      assertFalse(json.contains("Serialization error"));
    }
  }

  @Test
  void includesFileMetadataForAttachmentsAndResourceFilesWhenDetailsAreExpanded() {
    when(context.getParameterAsArray("expand")).thenReturn(new String[] { "details" });
    SearchResult attachment = fileResult(SearchCriteria.ATTACHMENTS);
    SearchResult resourceFile = fileResult(SearchCriteria.RESOURCE_FILES);
    SearchResult resource = fileResult(SearchCriteria.RESOURCES);
    try (MockedStatic<UnifiedSearchRepository> repository = mockStatic(UnifiedSearchRepository.class)) {
      repository.when(() -> UnifiedSearchRepository.findAll(any(), any()))
          .thenReturn(List.of(attachment, resourceFile, resource));

      ServiceResponse response = service.get(context);
      List<?> records = (List<?>) response.getData();
      for (int index = 0; index < 2; index++) {
        Map<?, ?> record = Objects.requireNonNull((Map<?, ?>) records.get(index));
        assertEquals("guide.pdf", record.get("filename"));
        assertEquals("pdf", record.get("fileType"));
        assertEquals("application/pdf", record.get("mimeType"));
        assertEquals(1234L, record.get("fileLength"));
        assertEquals("hash123", record.get("fileHash"));
      }
      Map<?, ?> resourceRecord = Objects.requireNonNull((Map<?, ?>) records.get(2));
      assertFalse(resourceRecord.containsKey("filename"));
    }
  }

  private static SearchResult fileResult(String type) {
    SearchResult result = new SearchResult();
    result.setType(type);
    result.setFilename("guide.pdf");
    result.setFileType("pdf");
    result.setMimeType("application/pdf");
    result.setFileLength(1234L);
    result.setFileHash("hash123");
    return result;
  }

  @Test
  void selectsSourceTextOnlyWhenRequested() {
    for (boolean includeSourceText : new boolean[] { false, true }) {
      UnifiedSearchSpecification specification = new UnifiedSearchSpecification();
      specification.setIncludeSourceText(includeSourceText);
      Select select = mock(Select.class, Answers.RETURNS_SELF);
      IllegalStateException stopAfterSelection = new IllegalStateException("Selection verified");
      when(select.FROM("unified_search")).thenThrow(stopAfterSelection);
      try (MockedStatic<DB> database = mockStatic(DB.class)) {
        database
            .when(() -> DB.SELECT("result_type", "result_id", "title", "description", "link", "related_category_id",
                "category", "tags", "created", "modified",
                "modified_by", "file_name", "file_type", "mime_type", "extension", "custom_field_values"))
            .thenReturn(select);
        assertEquals(stopAfterSelection,
            assertThrows(IllegalStateException.class, () -> UnifiedSearchRepository.findAll(specification, null)));
        Mockito.verify(select, Mockito.times(includeSourceText ? 1 : 0)).SELECT("text_content AS source_text");
        Mockito.verify(select, Mockito.times(includeSourceText ? 0 : 1)).SELECT("CAST(NULL AS TEXT) AS source_text");
      }
    }
  }

  @Test
  void mapsSourceTextFromSelectedColumn() throws Exception {
    Method buildRecord = UnifiedSearchRepository.class.getDeclaredMethod("buildRecord", ResultSet.class);
    buildRecord.setAccessible(true);
    ResultSet rows = mock(ResultSet.class);
    when(rows.getString("result_type")).thenReturn("pages");
    when(rows.getString("source_text")).thenReturn("  Complete document text.  ");
    SearchResult result = (SearchResult) buildRecord.invoke(null, rows);
    assertEquals("Complete document text.", result.getSourceText());
    Mockito.verify(rows).getString("source_text");
  }

  @Test
  void generatesParameterizedCustomPredicates() throws Exception {
    UnifiedSearchSpecification specification = new UnifiedSearchSpecification();
    specification.addCustomFieldFilter("Timing", "Week 1");
    specification.addFieldInFilter("custom.Stage", List.of("Draft", "Published"));
    Select select = mock(Select.class, Answers.RETURNS_SELF);
    Method addFilters = UnifiedSearchRepository.class.getDeclaredMethod("addCommonFilters", Select.class,
        UnifiedSearchSpecification.class);
    addFilters.setAccessible(true);
    addFilters.invoke(null, select, specification);
    Mockito.verify(select).AND(
        "EXISTS (SELECT 1 FROM jsonb_array_elements(custom_field_values) AS elem WHERE LOWER(elem->>'name') = LOWER(?) AND LOWER(elem->>'value') = LOWER(?))",
        "Timing", "Week 1");
    Mockito.verify(select).AND(
        "EXISTS (SELECT 1 FROM jsonb_array_elements(custom_field_values) AS elem WHERE LOWER(elem->>'name') = LOWER(?)"
            + " AND regexp_split_to_array(lower(trim(elem->>'value')), '\\s*,\\s*') && ARRAY[LOWER(?), LOWER(?)]::text[])",
        new Object[] { "Stage", "Draft", "Published" });
  }
}