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

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.apache.commons.lang3.StringUtils;

import com.github.rajkowski.database.DataConstraints;
import com.simisinc.platform.application.cms.ContentHtmlCommand;
import com.simisinc.platform.application.cms.GenerateWebPageTextCommand;
import com.simisinc.platform.application.cms.LoadWebPageCommand;
import com.simisinc.platform.application.items.LoadItemCommand;
import com.simisinc.platform.domain.model.cms.SearchResult;
import com.simisinc.platform.domain.model.cms.WebPage;
import com.simisinc.platform.domain.model.items.Item;
import com.simisinc.platform.infrastructure.persistence.cms.UnifiedSearchRepository;
import com.simisinc.platform.infrastructure.persistence.cms.UnifiedSearchSpecification;
import com.simisinc.platform.presentation.controller.UserSession;
import com.simisinc.platform.rest.controller.GenericRestService;
import com.simisinc.platform.rest.controller.ServiceContext;
import com.simisinc.platform.rest.controller.ServiceResponse;
import com.simisinc.platform.rest.controller.ServiceResponseCommand;
import com.zeroio.platform.application.ai.RerankingCommand;
import com.zeroio.platform.application.cms.DiagramHtmlCommand;
import com.zeroio.platform.domain.model.Region;
import com.zeroio.platform.domain.model.cms.SearchCriteria;
import com.zeroio.platform.infrastructure.persistence.RegionRepository;

public class SearchService extends GenericRestService {

  private static final String PARAM_QUERY = "query";
  private static final String PARAM_TAGS = "tags";
  private static final String PARAM_REGION = "region";
  private static final String PARAM_CATEGORY = "category";
  private static final String PARAM_TYPE = "type";

  private static final String PARAM_EXPAND = "expand";
  private static final String EXPAND_DETAILS = "details";
  private static final String EXPAND_HTML = "html";
  private static final String EXPAND_TEXT = "text";

  private static final String PARAM_FILTER = "filter";
  private static final String FILTER_BY_NAME = "name";
  private static final String FILTER_BY_UNIQUE_ID = "uniqueId";
  private static final String FILTER_BY_CUSTOM_FIELD = "custom";
  private static final String FILTER_BY_FILE_TYPES = "fileTypes";

  private static final String PARAM_PAGE = "page";
  private static final String PARAM_SIZE = "size";
  private static final String PARAM_RERANK = "rerank";
  private static final String PARAM_CANDIDATE_LIMIT = "candidateLimit";
  private static final String PARAM_RESULT_LIMIT = "resultLimit";

  private static final int DEFAULT_SEARCH_CANDIDATE_LIMIT = 15;
  private static final int MAX_SEARCH_CANDIDATE_LIMIT = 30;
  private static final int DEFAULT_SEARCH_RESULT_LIMIT = 5;
  private static final int MAX_SEARCH_RESULT_LIMIT = 20;

  @Override
  public ServiceResponse get(ServiceContext context) {
    int page = context.getParameterAsInt(PARAM_PAGE, 1);
    int size = context.getParameterAsInt(PARAM_SIZE, 20);
    if (page < 1 || size < 1) {
      return badRequest("Required query params: page (>=1) and size (>=1)");
    }

    UnifiedSearchSpecification specification = new UnifiedSearchSpecification();
    specification.setForUserId(context.getUserId() == -1 ? UserSession.GUEST_ID : context.getUserId());
    specification.setContentManager(context.hasRole("admin") || context.hasRole("content-manager"));
    specification.setDataManager(context.hasRole("admin") || context.hasRole("data-manager"));
    specification.setSearchTerm(StringUtils.trimToNull(context.getParameter(PARAM_QUERY)));
    specification.setCategoryUniqueId(StringUtils.trimToNull(context.getParameter(PARAM_CATEGORY)));
    String fileTypes = context.getParameter(FILTER_BY_FILE_TYPES);
    if (StringUtils.isNotBlank(fileTypes)) {
      specification.setFileTypes(splitValues(fileTypes).toArray(new String[0]));
    }

    // Regions
    String regionCode = context.getParameter(PARAM_REGION);
    if (StringUtils.isNotBlank(regionCode)) {
      Region region = RegionRepository.findByCode(regionCode);
      if (region != null) {
        specification.setRegionTags(region.getValues());
      }
    }

    // Tags
    String tags = context.getParameter(PARAM_TAGS);
    if (StringUtils.isNotBlank(tags)) {
      specification.setFilterTags(splitValues(tags).toArray(new String[0]));
    }

    // Filters
    String[] filters = context.getParameterAsArray(PARAM_FILTER);
    if (filters != null) {
      for (String rawFilter : filters) {
        if (StringUtils.isBlank(rawFilter)) {
          continue;
        }
        for (String filter : rawFilter.split("\\|")) {
          if (StringUtils.isNotBlank(filter) && !applyFilter(specification, filter.trim())) {
            return badRequest("Invalid filter query param");
          }
        }
      }
    }

    // Types
    String[] types = context.getParameterAsArray(PARAM_TYPE);
    String[] selectedTypes = types == null ? new String[0]
        : Arrays.stream(types).filter(StringUtils::isNotBlank).flatMap(value -> splitValues(value).stream())
            .toArray(String[]::new);
    if (selectedTypes.length == 0) {
      specification.setTypes(new String[] {
          SearchCriteria.PAGES, SearchCriteria.POSTS, SearchCriteria.RESOURCES
      });
    } else {
      specification.setTypes(selectedTypes);
    }

    // Expansions
    List<String> expansions = new ArrayList<>();
    String[] expand = context.getParameterAsArray(PARAM_EXPAND);
    if (expand != null) {
      for (String value : expand) {
        if (StringUtils.isNotBlank(value)) {
          expansions.addAll(splitValues(value));
        }
      }
    }
    boolean expandDetails = expansions.contains(EXPAND_DETAILS);
    boolean expandHtml = expansions.contains(EXPAND_HTML);
    boolean expandText = expansions.contains(EXPAND_TEXT);
    String searchTerm = specification.getSearchTerm();
    boolean rerankingEnabled = !"false".equalsIgnoreCase(StringUtils.trimToEmpty(context.getParameter(PARAM_RERANK)));
    boolean rerankingApplied = rerankingEnabled && StringUtils.isNotBlank(searchTerm) && RerankingCommand.isAvailable();
    if (expandText || rerankingApplied) {
      specification.setIncludeSourceText(true);
    }

    int resultLimit = DEFAULT_SEARCH_RESULT_LIMIT;
    DataConstraints constraints;
    if (rerankingApplied) {
      int candidateLimit = context.getParameterAsInt(PARAM_CANDIDATE_LIMIT, DEFAULT_SEARCH_CANDIDATE_LIMIT);
      resultLimit = context.getParameterAsInt(PARAM_RESULT_LIMIT, DEFAULT_SEARCH_RESULT_LIMIT);
      if (candidateLimit < 1 || resultLimit < 1) {
        return badRequest("Required query params: candidateLimit (>=1) and resultLimit (>=1)");
      }
      candidateLimit = Math.min(candidateLimit, MAX_SEARCH_CANDIDATE_LIMIT);
      resultLimit = Math.min(Math.min(resultLimit, MAX_SEARCH_RESULT_LIMIT), candidateLimit);
      constraints = new DataConstraints(1, candidateLimit);
    } else {
      constraints = new DataConstraints(page, size);
    }
    List<SearchResult> results = UnifiedSearchRepository.findAll(specification, constraints);
    if (rerankingApplied) {
      results = RerankingCommand.rerankResults(searchTerm, results, resultLimit, results);
      constraints.setPageNumber(1);
      constraints.setTotalRecordCount(results.size());
    }
    List<Map<String, Object>> records = new ArrayList<>();
    for (SearchResult result : results) {

      Map<String, Object> record = new LinkedHashMap<>();
      record.put("type", result.getType());
      if (!StringUtils.isBlank(result.getCategory())) {
        record.put("category", result.getCategory());
      }
      if (!StringUtils.isBlank(result.getPageTitle())) {
        record.put("title", result.getPageTitle());
      }
      if (!StringUtils.isBlank(result.getPageDescription())) {
        record.put("description", result.getPageDescription());
      }
      if (!StringUtils.isBlank(result.getLink())) {
        record.put("link", result.getLink());
      }
      if (StringUtils.isNotBlank(result.getHighlight())) {
        record.put("excerpt", result.getHighlight().replace("${b}", "<strong>").replace("${/b}", "</strong>"));
      }

      if (expandDetails) {
        // "properties": { name: value, ... }
        if (result.getCustomFields() != null && !result.getCustomFields().isEmpty()) {
          Map<String, String> properties = new LinkedHashMap<>();
          properties.putAll(result.getCustomFields());
          record.put("properties", properties);
        }
        if (result.getTags() != null && result.getTags().length > 0) {
          record.put("tags", result.getTags());
        }

        if (SearchCriteria.ATTACHMENTS.equals(result.getType())
            || SearchCriteria.RESOURCE_FILES.equals(result.getType())) {
          if (StringUtils.isNotBlank(result.getFilename())) {
            record.put("filename", result.getFilename());
          }
          if (StringUtils.isNotBlank(result.getFileType())) {
            record.put("fileType", result.getFileType());
          }
          if (StringUtils.isNotBlank(result.getMimeType())) {
            record.put("mimeType", result.getMimeType());
          }
          if (result.getFileLength() != null) {
            record.put("fileLength", result.getFileLength());
          }
          if (StringUtils.isNotBlank(result.getFileHash())) {
            record.put("fileHash", result.getFileHash());
          }
        }

        if (result.getCreated() != null) {
          record.put("created", result.getCreated().toInstant().toString());
        }
        if (result.getModified() != null) {
          record.put("modified", result.getModified().toInstant().toString());
        }
      }

      if (expandHtml) {
        if (SearchCriteria.PAGES.equals(result.getType())) {
          WebPage webPage = LoadWebPageCommand.loadByLink(result.getLink());
          StringBuilder html = new StringBuilder();
          GenerateWebPageTextCommand.generatePageContent(webPage, html, null);
          record.put("html", html.toString());
        } else if (SearchCriteria.RESOURCES.equals(result.getType())) {
          Item item = LoadItemCommand.loadItemById(result.getRecordId());
          if (item != null) {
            // Check the HTML for content unique id values and replace with the actual
            String value = ContentHtmlCommand.replaceContentUniqueIds(item.getDescription());
            // Replace diagram tokens (e.g. ${diagram:integration-123;label})
            value = DiagramHtmlCommand.replaceDiagramTokens(value);
            if (StringUtils.isNotBlank(value)) {
              record.put("html", value);
            }
          }
        }
      }

      if (expandText) {
        record.put("text", result.getSourceText());
      }

      records.add(record);
    }

    ServiceResponse response = new ServiceResponse(
        200);
    ServiceResponseCommand.addMeta(response, "searchResult", records, constraints);
    response.setData(records);
    return response;
  }

  private static boolean applyFilter(UnifiedSearchSpecification specification, String filter) {
    int equalsIndex = filter.indexOf('=');
    int containsIndex = filter.indexOf('~');
    boolean exact = equalsIndex >= 0 && (containsIndex < 0 || equalsIndex < containsIndex);
    int separator = exact ? equalsIndex : containsIndex;
    if (separator < 1) {
      return false;
    }
    String name = filter.substring(0, separator).trim();
    String value = filter.substring(separator + 1).trim();
    if (StringUtils.isBlank(value)) {
      return false;
    }
    if (FILTER_BY_NAME.equals(name)) {
      if (exact) {
        // Name filter
        // Ex. name=My Item
        specification.setName(value);
      } else {
        specification.setSearchName(value);
      }
    } else if (FILTER_BY_UNIQUE_ID.equals(name) && exact) {
      // Unique ID filter
      // Ex. uniqueId=abc123
      specification.setUniqueId(value);
    } else if (name.startsWith(FILTER_BY_CUSTOM_FIELD + ".")) {
      // Custom field filter (exact or contains match)
      // Ex. custom.Timing=Week 1
      // Ex. custom.Timing~Week 1,Week 2
      String customName = name.substring(FILTER_BY_CUSTOM_FIELD.length() + 1).trim();
      if (!customName.matches("[A-Za-z0-9 _-]+")) {
        return false;
      }
      if (exact) {
        // Exact match
        // Ex. custom.Timing=Week 1
        specification.addCustomFieldFilter(customName, value);
      } else {
        // Contains match
        // Ex. custom.Timing~Week 1,Week 2
        List<String> values = splitValues(value);
        if (values.isEmpty()) {
          return false;
        }
        specification.addFieldInFilter("custom." + customName, values);
      }
    } else {
      return false;
    }
    return true;
  }

  private static List<String> splitValues(String value) {
    List<String> values = new ArrayList<>();
    for (String part : value.split(",")) {
      if (StringUtils.isNotBlank(part)) {
        values.add(part.trim());
      }
    }
    return values;
  }

  private static ServiceResponse badRequest(String message) {
    ServiceResponse response = new ServiceResponse(400);
    response.getError().put("title", message);
    return response;
  }
}
