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
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import com.google.gson.JsonParser;

class ModelTokenizerCommandTest {

  @TempDir
  File temporaryDirectory;

  @Test
  void preparesTokenizerWithExplicitLimit() throws Exception {
    File tokenizer = new File(temporaryDirectory, "tokenizer.json");
    Files.writeString(tokenizer.toPath(), "{\"version\":\"1.0\",\"truncation\":null}", StandardCharsets.UTF_8);

    File prepared = ModelTokenizerCommand.prepareTokenizer(tokenizer, 512);

    var truncation = JsonParser.parseString(Files.readString(prepared.toPath(), StandardCharsets.UTF_8))
        .getAsJsonObject().getAsJsonObject("truncation");
    Assertions.assertEquals(512, truncation.get("max_length").getAsInt());
    Assertions.assertEquals("LongestFirst", truncation.get("strategy").getAsString());
  }

  @Test
  void readsConfiguredTokenizerLimit() throws Exception {
    File tokenizer = new File(temporaryDirectory, "tokenizer.json");
    Files.writeString(tokenizer.toPath(), "{\"truncation\":{\"max_length\":1124}}", StandardCharsets.UTF_8);

    Assertions.assertEquals(1124, ModelTokenizerCommand.tokenizerMaxLength(tokenizer));
  }
}
