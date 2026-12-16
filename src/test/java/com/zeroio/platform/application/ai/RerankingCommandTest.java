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
package com.zeroio.platform.application.ai;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mockStatic;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.simisinc.platform.application.admin.LoadSitePropertyCommand;
import com.simisinc.platform.domain.model.cms.SearchResult;

class RerankingCommandTest {

  @Test
  void isUnavailableUnlessWebsiteEnablesReranking() {
    try (var properties = mockStatic(LoadSitePropertyCommand.class)) {
      assertFalse(RerankingCommand.isAvailable());
      properties.verify(() -> LoadSitePropertyCommand.loadByNameAsBoolean("ai.reranking.enabled"));
    }
  }

  @Test
  void simpleRerankingCombinesRetrievalAndPositionScores() {
    SearchResult first = new SearchResult();
    first.setSearchScore(0.5);
    SearchResult second = new SearchResult();
    second.setSearchScore(0.8);
    SearchResult third = new SearchResult();
    third.setSearchScore(0.4);

    assertEquals(List.of(second, first, third),
        RerankingCommand.simpleRerank(List.of(first, second, third), 3));
  }

  @Test
  void simpleRerankingTreatsInvalidScoresAsZeroAndAppliesLimit() {
    SearchResult first = new SearchResult();
    first.setSearchScore(Double.NaN);
    SearchResult second = new SearchResult();
    second.setSearchScore(Double.POSITIVE_INFINITY);

    assertEquals(List.of(first), RerankingCommand.simpleRerank(List.of(first, second), 1));
  }

  @Test
  void unavailableModelUsesSimpleReranking() {
    SearchResult first = new SearchResult();
    first.setSearchScore(0.4);
    SearchResult second = new SearchResult();
    second.setSearchScore(0.9);
    try (var properties = mockStatic(LoadSitePropertyCommand.class)) {
      assertEquals(List.of(second, first),
          RerankingCommand.rerankResults("question", List.of(first, second), 2, List.of(first, second)));
    }
  }
}
