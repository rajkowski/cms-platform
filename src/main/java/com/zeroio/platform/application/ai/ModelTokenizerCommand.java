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
import java.io.FileReader;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

public class ModelTokenizerCommand {

  static File prepareTokenizer(File tokenizer, int maxLength) throws IOException {
    JsonObject json;
    try (FileReader reader = new FileReader(tokenizer, StandardCharsets.UTF_8)) {
      json = JsonParser.parseReader(reader).getAsJsonObject();
    }

    JsonElement configuredTruncation = json.get("truncation");
    JsonObject truncation = configuredTruncation != null && configuredTruncation.isJsonObject()
        ? configuredTruncation.getAsJsonObject()
        : new JsonObject();
    truncation.addProperty("direction", "Right");
    truncation.addProperty("max_length", maxLength);
    truncation.addProperty("strategy", "LongestFirst");
    truncation.addProperty("stride", 0);
    json.add("truncation", truncation);

    File preparedTokenizer = Files.createTempFile("cms-tokenizer-", ".json").toFile();
    preparedTokenizer.deleteOnExit();
    Files.writeString(preparedTokenizer.toPath(), json.toString(), StandardCharsets.UTF_8);
    return preparedTokenizer;
  }

  static int tokenizerMaxLength(File tokenizer) throws IOException {
    try (FileReader reader = new FileReader(tokenizer, StandardCharsets.UTF_8)) {
      JsonObject json = JsonParser.parseReader(reader).getAsJsonObject();
      JsonElement configuredTruncation = json.get("truncation");
      if (configuredTruncation == null || !configuredTruncation.isJsonObject()) {
        throw new IOException("Tokenizer does not define a truncation maximum in " + tokenizer);
      }
      return configuredTruncation.getAsJsonObject().get("max_length").getAsInt();
    }
  }

  private ModelTokenizerCommand() {
  }
}
