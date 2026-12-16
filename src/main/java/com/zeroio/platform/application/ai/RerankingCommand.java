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
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.concurrent.atomic.AtomicBoolean;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.simisinc.platform.application.admin.LoadSitePropertyCommand;
import com.simisinc.platform.application.filesystem.FileSystemCommand;
import com.simisinc.platform.domain.model.cms.SearchResult;

import ai.onnxruntime.OrtException;
import ai.onnxruntime.OrtSession;
import dev.langchain4j.data.segment.TextSegment;
import dev.langchain4j.model.scoring.ScoringModel;
import dev.langchain4j.model.scoring.onnx.OnnxScoringModel;

public class RerankingCommand {

  private static final Log LOG = LogFactory.getLog(RerankingCommand.class);

  private static final int RERANK_PASSAGE_LENGTH = 1200;
  private static final int RERANK_PASSAGE_STEP = 1000;
  private static final int RERANK_TEXT_LIMIT = 8000;
  private static final int RERANK_BATCH_SIZE = 8;
  private static final long MODEL_LOAD_TIMEOUT_MILLIS = TimeUnit.SECONDS.toMillis(30);
  private static final long RERANK_TIMEOUT_MILLIS = TimeUnit.SECONDS.toMillis(30);
  private static final String MODEL_PATH_ENV = "CMS_RERANK_MODEL";
  private static final double SIMPLE_VECTOR_WEIGHT = 0.8;
  private static final double SIMPLE_POSITION_WEIGHT = 0.2;

  private static final ExecutorService RERANK_EXECUTOR = Executors.newSingleThreadExecutor(runnable -> {
    Thread thread = new Thread(runnable, "reranking-model");
    thread.setDaemon(true);
    return thread;
  });
  private static final AtomicBoolean SCORING = new AtomicBoolean();

  private static volatile CompletableFuture<ScoringModel> scoringModel;
  private static volatile long modelLoadStartedAt;

  public static boolean isAvailable() {
    if (!LoadSitePropertyCommand.loadByNameAsBoolean("ai.reranking.enabled")) {
      return false;
    }
    File modelFolder = getModelPath();
    return modelFolder != null
        && new File(modelFolder, "model.onnx").isFile()
        && new File(modelFolder, "tokenizer.json").isFile();
  }

  public static List<SearchResult> rerankResults(String question, List<SearchResult> results, int limit,
      List<SearchResult> fallbackResults) {
    if (!isAvailable()) {
      LOG.debug("Reranking model not available; using simple reranking");
      return simpleRerank(fallbackResults, limit);
    }
    LOG.debug("Reranking results...");
    try {
      ScoringModel model = getModel();
      if (!SCORING.compareAndSet(false, true)) {
        LOG.warn("Reranking model is busy; using simple reranking");
        return simpleRerank(fallbackResults, limit);
      }
      Future<List<SearchResult>> reranking = RERANK_EXECUTOR.submit(() -> {
        try {
          return rerankResults(question, results, model, limit);
        } finally {
          SCORING.set(false);
        }
      });
      try {
        return reranking.get(RERANK_TIMEOUT_MILLIS, TimeUnit.MILLISECONDS);
      } catch (TimeoutException exception) {
        LOG.warn("Reranking timed out after " + RERANK_TIMEOUT_MILLIS + "ms; using simple reranking");
        return simpleRerank(fallbackResults, limit);
      } catch (InterruptedException exception) {
        Thread.currentThread().interrupt();
        throw new IllegalStateException("Interrupted while waiting for reranking", exception);
      } catch (ExecutionException exception) {
        Throwable cause = exception.getCause();
        if (cause instanceof RuntimeException runtimeException) {
          throw runtimeException;
        }
        if (cause instanceof Error error) {
          throw error;
        }
        throw new IllegalStateException("Unable to rerank search results", cause);
      }
    } catch (RuntimeException | LinkageError exception) {
      LOG.warn("Unable to rerank search results; using simple reranking", exception);
      return simpleRerank(fallbackResults, limit);
    }
  }

  public static List<SearchResult> rerankResults(String question, List<SearchResult> results, ScoringModel model, int limit) {
    LOG.debug("Scoring results...");
    List<ScoredResult> scored = new ArrayList<>(results.size());
    List<Passage> passages = new ArrayList<>();
    for (int resultIndex = 0; resultIndex < results.size(); resultIndex++) {
      SearchResult result = results.get(resultIndex);
      String text = StringUtils.substring(StringUtils.defaultString(result.getSourceText()), 0, RERANK_TEXT_LIMIT);
      for (int offset = 0; offset < text.length(); offset += RERANK_PASSAGE_STEP) {
        String passage = StringUtils.substring(text, offset, offset + RERANK_PASSAGE_LENGTH);
        if (StringUtils.isNotBlank(passage)) {
          passages.add(new Passage(resultIndex, TextSegment.from(passage)));
        }
        if (offset + RERANK_PASSAGE_LENGTH >= text.length()) {
          break;
        }
      }
      scored.add(new ScoredResult(result, Double.NEGATIVE_INFINITY));
    }
    for (int offset = 0; offset < passages.size(); offset += RERANK_BATCH_SIZE) {
      List<Passage> batch = passages.subList(offset, Math.min(offset + RERANK_BATCH_SIZE, passages.size()));
      List<Double> scores = model.scoreAll(batch.stream().map(Passage::text).toList(), question).content();
      if (scores == null || scores.size() != batch.size()) {
        throw new IllegalStateException("Reranking model returned an invalid score count");
      }
      for (int index = 0; index < batch.size(); index++) {
        Double score = scores.get(index);
        if (score == null || !Double.isFinite(score)) {
          throw new IllegalStateException("Invalid reranking score");
        }
        Passage passage = batch.get(index);
        ScoredResult previous = scored.get(passage.resultIndex());
        if (score > previous.score()) {
          scored.set(passage.resultIndex(), new ScoredResult(previous.result(), score));
        }
      }
    }
    return scored.stream()
        .sorted(Comparator.comparingDouble((ScoredResult result) -> result.score()).reversed())
        .limit(limit)
        .map(ScoredResult::result)
        .toList();
  }

  public static List<SearchResult> simpleRerank(List<SearchResult> results, int limit) {
    double totalWeight = SIMPLE_VECTOR_WEIGHT + SIMPLE_POSITION_WEIGHT;
    double normalizedVectorWeight = SIMPLE_VECTOR_WEIGHT / totalWeight;
    double normalizedPositionWeight = SIMPLE_POSITION_WEIGHT / totalWeight;
    int resultCount = results.size();
    List<ScoredResult> scored = new ArrayList<>(resultCount);
    for (int index = 0; index < resultCount; index++) {
      SearchResult result = results.get(index);
      double vectorScore = result.getSearchScore();
      if (!Double.isFinite(vectorScore)) {
        vectorScore = 0.0;
      }
      double positionScore = 1.0 - (double) index / resultCount;
      double combinedScore = normalizedVectorWeight * vectorScore + normalizedPositionWeight * positionScore;
      scored.add(new ScoredResult(result, combinedScore));
    }
    return scored.stream()
        .sorted(Comparator.comparingDouble((ScoredResult result) -> result.score()).reversed())
        .limit(limit)
        .map(ScoredResult::result)
        .toList();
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
          modelLoadStartedAt = System.currentTimeMillis();
          scoringModel = CompletableFuture.supplyAsync(RerankingCommand::loadModel, RERANK_EXECUTOR);
        }
      }
    }
    long remaining = MODEL_LOAD_TIMEOUT_MILLIS - (System.currentTimeMillis() - modelLoadStartedAt);
    if (remaining <= 0 && !scoringModel.isDone()) {
      throw new IllegalStateException("Reranking model is still loading");
    }
    try {
      return scoringModel.get(Math.max(1, remaining), TimeUnit.MILLISECONDS);
    } catch (TimeoutException exception) {
      throw new IllegalStateException("Timed out loading reranking model", exception);
    } catch (InterruptedException exception) {
      Thread.currentThread().interrupt();
      throw new IllegalStateException("Interrupted while loading reranking model", exception);
    } catch (ExecutionException exception) {
      throw new IllegalStateException("Unable to load reranking model", exception.getCause());
    }
  }

  private static ScoringModel loadModel() {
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
    long startedAt = System.currentTimeMillis();
    try {
      OrtSession.SessionOptions options = new OrtSession.SessionOptions();
      int processors = Math.max(1, Math.min(2, Runtime.getRuntime().availableProcessors()));
      options.setExecutionMode(OrtSession.SessionOptions.ExecutionMode.SEQUENTIAL);
      options.setIntraOpNumThreads(processors);
      options.setInterOpNumThreads(1);
      options.setOptimizationLevel(OrtSession.SessionOptions.OptLevel.BASIC_OPT);
      options.setMemoryPatternOptimization(false);
      int modelMaxLength = ModelTokenizerCommand.tokenizerMaxLength(tokenizer);
      ScoringModel modelInstance = new OnnxScoringModel(model.getPath(), options, tokenizer.getPath(), modelMaxLength + 2, false);
      LOG.info("Loaded reranking model in " + (System.currentTimeMillis() - startedAt) + "ms");
      return modelInstance;
    } catch (IOException | OrtException exception) {
      throw new IllegalStateException("Unable to load reranking model", exception);
    }
  }

  private record ScoredResult(SearchResult result, double score) {
  }

  private record Passage(int resultIndex, TextSegment text) {
  }
}
