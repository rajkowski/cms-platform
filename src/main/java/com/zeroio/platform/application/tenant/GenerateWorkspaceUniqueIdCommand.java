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
package com.zeroio.platform.application.tenant;

import java.util.regex.Pattern;

import org.apache.commons.lang3.StringUtils;

import com.simisinc.platform.application.cms.MakeContentUniqueIdCommand;
import com.zeroio.platform.infrastructure.persistence.tenant.WorkspaceProvisioningRequestRepository;
import com.zeroio.platform.infrastructure.persistence.tenant.WorkspaceRepository;

public class GenerateWorkspaceUniqueIdCommand {

  private static final int MAX_LENGTH = 63;
  private static final Pattern UNIQUE_ID_PATTERN = Pattern.compile("^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$");

  private GenerateWorkspaceUniqueIdCommand() {
  }

  public static String generateUniqueId(String name) {
    String value = StringUtils.strip(MakeContentUniqueIdCommand.parseToValidValue(StringUtils.trimToEmpty(name)), "-");
    if (value.length() < 3) {
      value = StringUtils.isBlank(value) ? "workspace" : "workspace-" + value;
    }

    int count = 1;
    String uniqueId = truncate(value, MAX_LENGTH);
    while (!isAvailable(uniqueId)) {
      String suffix = "-" + ++count;
      uniqueId = truncate(value, MAX_LENGTH - suffix.length()) + suffix;
    }
    return uniqueId;
  }

  public static boolean isValid(String uniqueId) {
    return StringUtils.isNotBlank(uniqueId) && UNIQUE_ID_PATTERN.matcher(uniqueId).matches();
  }

  private static boolean isAvailable(String uniqueId) {
    return WorkspaceRepository.findByUniqueId(uniqueId) == null
        && WorkspaceProvisioningRequestRepository.findPendingByUniqueId(uniqueId) == null;
  }

  private static String truncate(String value, int length) {
    String truncated = value.substring(0, Math.min(value.length(), length));
    return StringUtils.stripEnd(truncated, "-");
  }
}
