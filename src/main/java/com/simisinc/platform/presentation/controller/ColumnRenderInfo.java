/*
 * Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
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
import java.util.ArrayList;
import java.util.List;

/**
 * Contains rendering information for a column, including its widgets and layout properties.
 *
 * @author matt rajkowski
 * @created 4/8/18 2:15 PM
 */
public class ColumnRenderInfo implements Serializable {

  static final long serialVersionUID = -8484048371911908893L;

  private List<WidgetRenderInfo> widgets = new ArrayList<WidgetRenderInfo>();
  private boolean hasWidgets = false;
  private int pageColumnCount = -1;
  private String visibility = "all";
  private String wrapper = "default";

  // Output properties
  private String htmlId = null;
  private String cssClass = null;
  private String cssStyle = null;
  private boolean collapsible = false;
  private boolean sticky = false;
  private boolean hr = false;

  public ColumnRenderInfo() {
  }

  public ColumnRenderInfo(Column column) {
    this.visibility = column.getVisibility();
    this.wrapper = column.getWrapper();
    this.pageColumnCount = column.getPageColumnCount();
    this.htmlId = column.getHtmlId();
    this.cssClass = column.getCssClass();
    this.cssStyle = column.getCssStyle();
    this.collapsible = column.isCollapsible();
    this.sticky = column.isSticky();
    this.hr = column.hasHr();
  }

  public String getVisibility() {
    return visibility;
  }

  public void setVisibility(String visibility) {
    this.visibility = visibility;
  }

  public String getWrapper() {
    return wrapper;
  }

  public void setWrapper(String wrapper) {
    this.wrapper = wrapper;
  }

  public List<WidgetRenderInfo> getWidgetRenderInfoList() {
    return widgets;
  }

  public boolean hasWidgets() {
    return hasWidgets;
  }

  public int getPageColumnCount() {
    return pageColumnCount;
  }

  public void setHasWidgets(boolean hasWidgets) {
    this.hasWidgets = hasWidgets;
  }

  public void addWidget(WidgetRenderInfo widgetRenderInfo) {
    hasWidgets = true;
    widgets.add(widgetRenderInfo);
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

  public boolean isCollapsible() {
    return collapsible;
  }

  public boolean isSticky() {
    return sticky;
  }

  public boolean getHr() {
    return hr;
  }
}
