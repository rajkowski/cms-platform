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
import java.util.List;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.simisinc.platform.application.filesystem.FileSystemCommand;

import dev.langchain4j.data.embedding.Embedding;
import dev.langchain4j.data.segment.TextSegment;
import dev.langchain4j.model.embedding.EmbeddingModel;
import dev.langchain4j.model.embedding.onnx.OnnxEmbeddingModel;
import dev.langchain4j.model.embedding.onnx.PoolingMode;

/**
 * Creates embeddings using a local ONNX model
 *
 * @author matt rajkowski
 * @created 11/5/26 3:00 PM
 */
public class EmbeddingCommand {

  private static Log LOG = LogFactory.getLog(EmbeddingCommand.class);

  // Examples:
  //  ibm-granite/granite-embedding-311m-multilingual-r2 (768)
  //  ibm-granite/granite-embedding-english-r2 (768)
  //  ibm-granite/granite-embedding-small-english-r2 (384); 8192 context length
  //  ibm-granite/granite-embedding-30m-sparse (384); 512 context length; useful for exact matching of terms
  //  ibm-granite/granite-embedding-reranker-english-r2

  public static final String MODEL_NAME = "ibm-granite/granite-embedding-small-english-r2";
  public static final int DIMENSIONS = 384;
  public static final int CHARACTER_CHUNK_MAX = 1536;
  static final int TOKENIZER_MAX_LENGTH = 512;

  private static final String MODEL_PATH_ENV = "CMS_EMBEDDING_MODEL";
  private static volatile EmbeddingModel embeddingModel = null;

  /** The model.onnx and tokenizer.json must be in the model folder */
  public static boolean isAvailable() {
    File modelPath = getModelPath();
    if (modelPath == null) {
      return false;
    }
    return new File(modelPath, "model.onnx").isFile() && new File(modelPath, "tokenizer.json").isFile();
  }

  public static List<float[]> embed(List<String> texts) {
    List<TextSegment> segments = new ArrayList<>(texts.size());
    for (String text : texts) {
      segments.add(TextSegment.from(text));
    }
    List<float[]> vectors = new ArrayList<>(texts.size());
    for (Embedding embedding : getModel().embedAll(segments).content()) {
      vectors.add(embedding.vector());
    }
    return vectors;
  }

  private static File getModelPath() {
    // The model path is the FileSystem models directory, plus the environment variable CMS_RERANK_MODEL directory name
    String modelPathEnv = System.getenv(MODEL_PATH_ENV);
    if (StringUtils.isBlank(modelPathEnv)) {
      return null;
    }
    File modelFolder = FileSystemCommand.getFileServerModelsPath(modelPathEnv);
    if (modelFolder != null && modelFolder.isDirectory()) {
      return modelFolder;
    }
    return null;
  }

  private static EmbeddingModel getModel() {
    if (embeddingModel == null) {
      synchronized (EmbeddingCommand.class) {
        if (embeddingModel == null) {
          File modelFolder = getModelPath();
          if (modelFolder == null) {
            throw new IllegalStateException("Embedding model path not found");
          }
          File model = new File(modelFolder, "model.onnx");
          File tokenizer = new File(modelFolder, "tokenizer.json");
          if (!model.isFile() || !tokenizer.isFile()) {
            throw new IllegalStateException("Embedding model files not found in " + modelFolder);
          }
          LOG.info("Loading embedding model from " + modelFolder.getPath());
          try {
            File preparedTokenizer = ModelTokenizerCommand.prepareTokenizer(tokenizer, TOKENIZER_MAX_LENGTH);
            embeddingModel = new OnnxEmbeddingModel(model.getPath(), preparedTokenizer.getPath(), PoolingMode.CLS, Runnable::run);
          } catch (IOException e) {
            throw new IllegalStateException("Unable to prepare embedding tokenizer", e);
          }
        }
      }
    }
    return embeddingModel;
  }
}
