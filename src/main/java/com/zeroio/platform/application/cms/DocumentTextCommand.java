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

/**
 * Normalizes extracted document text before it is persisted
 *
 * @author matt rajkowski
 * @created 12/31/26 8:20 AM
 */
public class DocumentTextCommand {

  /**
   * Removes NUL characters, which PostgreSQL cannot store in UTF-8 text values
   *
   * @param documentText the extracted document text
   * @return text safe to persist, or null when the input is null
   */
  public static String sanitizeForDatabase(String documentText) {
    if (documentText == null) {
      return null;
    }
    return documentText.replace("\u0000", "");
  }
}
