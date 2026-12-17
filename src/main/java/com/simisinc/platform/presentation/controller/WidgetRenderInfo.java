/*
 * Copyright 2026 Matt Rajkowski (https://www.github.com/rajkowski)
 * Copyright 2022 SimIS Inc. (https://www.simiscms.com)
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

package com.simisinc.platform.presentation.controller;

import java.io.Serializable;

import org.apache.commons.lang3.StringUtils;

/**
 * Contains rendering information for a widget, including its layout properties, visibility, and content.
 *
 * @author matt rajkowski
 * @created 4/8/18 2:15 PM
 */
public class WidgetRenderInfo implements Serializable {

  static final long serialVersionUID = -8484048371911908893L;

  private int pageWidgetCount = -1;

  // Output properties
  private String htmlId = null;
  private String cssClass = null;
  private String cssStyle = null;
  private boolean sticky = false;
  private boolean hr = false;
  private String content = null;
  private String visibility = "all";
  private String wrapper = "auto";
  private String widgetName = null;
  private boolean draft = false;
  private boolean incomplete = false;

  public WidgetRenderInfo() {
  }

  public WidgetRenderInfo(Widget widget, String content) {
    this.visibility = widget.getVisibility();
    this.wrapper = widget.getWrapper();
    this.pageWidgetCount = widget.getPageWidgetCount();
    this.htmlId = widget.getHtmlId();
    this.cssClass = widget.getCssClass();
    this.cssStyle = widget.getCssStyle();
    this.sticky = widget.isSticky();
    this.hr = widget.hasHr();
    this.content = content;
    this.widgetName = widget.getWidgetName();
    this.incomplete = StringUtils.isBlank(content);
  }

  public int getPageWidgetCount() {
    return pageWidgetCount;
  }

  public String getHtmlId() {
    return htmlId;
  }

  public String getCssClass() {
    return cssClass;
  }

  public String getCssStyle() {
    return cssStyle;
  }

  public boolean isSticky() {
    return sticky;
  }

  public boolean getHr() {
    return hr;
  }

  public String getContent() {
    return content;
  }

  public String getVisibility() {
    return visibility;
  }

  public String getWrapper() {
    return wrapper;
  }

  public String getWidgetName() {
    return widgetName;
  }

  public boolean isDraft() {
    return draft;
  }

  public void setDraft(boolean draft) {
    this.draft = draft;
  }

  public boolean isIncomplete() {
    return incomplete;
  }
}
