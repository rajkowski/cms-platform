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

import java.io.File;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.simisinc.platform.application.filesystem.FileSystemCommand;
import com.simisinc.platform.domain.model.cms.SearchResult;

import dev.langchain4j.model.scoring.ScoringModel;
import dev.langchain4j.model.scoring.onnx.OnnxScoringModel;

public class RerankingCommand {

  private static final Log LOG = LogFactory.getLog(RerankingCommand.class);

  private static final int RERANK_PASSAGE_LENGTH = 1200;
  private static final int RERANK_PASSAGE_STEP = 1000;
  private static final int RERANK_TEXT_LIMIT = 8000;
  private static final String MODEL_PATH_ENV = "CMS_RERANK_MODEL";

  private static volatile ScoringModel scoringModel;

  public static boolean isAvailable() {
    File modelFolder = getModelPath();
    return modelFolder != null
        && new File(modelFolder, "model.onnx").isFile()
        && new File(modelFolder, "tokenizer.json").isFile();
  }

  public static List<SearchResult> rerankResults(String question, List<SearchResult> results, int limit,
      List<SearchResult> fallbackResults) {
    if (!isAvailable()) {
      LOG.debug("Reranking model not available; using fallback results");
      return limitResults(fallbackResults, limit);
    }
    LOG.debug("Reranking results...");
    try {
      return rerankResults(question, results, getModel(), limit);
    } catch (RuntimeException | LinkageError exception) {
      LOG.warn("Unable to rerank search results; using search ordering", exception);
      return limitResults(fallbackResults, limit);
    }
  }

  public static List<SearchResult> rerankResults(String question, List<SearchResult> results, ScoringModel model, int limit) {
    LOG.debug("Scoring results...");
    List<ScoredResult> scored = new ArrayList<>(results.size());
    for (SearchResult result : results) {
      String text = StringUtils.substring(StringUtils.defaultString(result.getSourceText()), 0, RERANK_TEXT_LIMIT);
      double bestScore = Double.NEGATIVE_INFINITY;
      for (int offset = 0; offset < text.length(); offset += RERANK_PASSAGE_STEP) {
        String passage = StringUtils.substring(text, offset, offset + RERANK_PASSAGE_LENGTH);
        if (StringUtils.isNotBlank(passage)) {
          Double score = model.score(passage, question).content();
          if (score == null || !Double.isFinite(score)) {
            throw new IllegalStateException("Invalid reranking score");
          }
          bestScore = Math.max(bestScore, score);
        }
        if (offset + RERANK_PASSAGE_LENGTH >= text.length()) {
          break;
        }
      }
      scored.add(new ScoredResult(result, bestScore));
    }
    return scored.stream()
        .sorted(Comparator.comparingDouble((ScoredResult result) -> result.score()).reversed())
        .limit(limit)
        .map(ScoredResult::result)
        .toList();
  }

  private static List<SearchResult> limitResults(List<SearchResult> results, int limit) {
    return results.stream().limit(limit).toList();
  }

  private static File getModelPath() {
    String modelPathEnv = System.getenv(MODEL_PATH_ENV);
    if (StringUtils.isBlank(modelPathEnv)) {
      return null;
    }
    File modelFolder = FileSystemCommand.getFileServerModelsPath(modelPathEnv);
    return modelFolder != null && modelFolder.isDirectory() ? modelFolder : null;
  }

  private static ScoringModel getModel() {
    if (scoringModel == null) {
      synchronized (RerankingCommand.class) {
        if (scoringModel == null) {
          File modelFolder = getModelPath();
          if (modelFolder == null) {
            throw new IllegalStateException("Reranking model path not found");
          }
          File model = new File(modelFolder, "model.onnx");
          File tokenizer = new File(modelFolder, "tokenizer.json");
          if (!model.isFile() || !tokenizer.isFile()) {
            throw new IllegalStateException("Reranking model files not found in " + modelFolder);
          }
          LOG.info("Loading reranking model from " + modelFolder.getPath());
          try {
            int modelMaxLength = ModelTokenizerCommand.tokenizerMaxLength(tokenizer);
            scoringModel = new OnnxScoringModel(model.getPath(), tokenizer.getPath(), modelMaxLength + 2);
          } catch (IOException e) {
            throw new IllegalStateException("Unable to read reranking tokenizer", e);
          }
        }
      }
    }
    return scoringModel;
  }

  private record ScoredResult(SearchResult result, double score) {
  }
}
