/*
 * Copyright 2026 SimIS Inc. (https://www.simiscms.com)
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

package com.simisinc.platform.application.cms;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilder;
import javax.xml.parsers.DocumentBuilderFactory;

import org.apache.commons.io.IOUtils;
import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.Node;
import org.w3c.dom.NodeList;

import com.simisinc.platform.application.json.JsonCommand;

/**
 * Builds a lightweight wireframe description of a page template's XML so it can be previewed before use
 *
 * @author matt rajkowski
 * @created 12/5/26 4:00 PM
 */
public class WebPageTemplatePreviewCommand {

  private static Log LOG = LogFactory.getLog(WebPageTemplatePreviewCommand.class);

  private static final Pattern GRID_SPAN = Pattern.compile("(?:^|\\s)(?:small|medium|large)-(\\d{1,2})(?:\\s|$)");

  /**
   * Returns a JSON array of sections, each with columns {span, widgets[]}; an empty array when the XML cannot be read
   */
  public static String toJson(String pageXml) {
    List<List<Column>> sections = parse(pageXml);
    StringBuilder sb = new StringBuilder("[");
    boolean firstSection = true;
    for (List<Column> section : sections) {
      if (!firstSection) {
        sb.append(",");
      }
      firstSection = false;
      sb.append("[");
      boolean firstColumn = true;
      for (Column column : section) {
        if (!firstColumn) {
          sb.append(",");
        }
        firstColumn = false;
        sb.append("{\"span\":").append(column.span).append(",\"widgets\":[");
        for (int i = 0; i < column.widgets.size(); i++) {
          if (i > 0) {
            sb.append(",");
          }
          sb.append("\"").append(JsonCommand.toJson(column.widgets.get(i))).append("\"");
        }
        sb.append("]}");
      }
      sb.append("]");
    }
    sb.append("]");
    return sb.toString();
  }

  static List<List<Column>> parse(String pageXml) {
    List<List<Column>> sections = new ArrayList<>();
    if (StringUtils.isBlank(pageXml)) {
      return sections;
    }
    try {
      DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
      factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
      factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
      factory.setXIncludeAware(false);
      factory.setExpandEntityReferences(false);
      DocumentBuilder builder = factory.newDocumentBuilder();
      Document document;
      try (InputStream is = IOUtils.toInputStream(pageXml, "UTF-8")) {
        document = builder.parse(is);
      }
      NodeList sectionNodes = document.getElementsByTagName("section");
      for (int s = 0; s < sectionNodes.getLength(); s++) {
        Element sectionEl = (Element) sectionNodes.item(s);
        List<Column> columns = new ArrayList<>();
        for (Node child = sectionEl.getFirstChild(); child != null; child = child.getNextSibling()) {
          if (child instanceof Element && "column".equals(child.getNodeName())) {
            columns.add(toColumn((Element) child));
          }
        }
        if (!columns.isEmpty()) {
          sections.add(columns);
        }
      }
    } catch (Exception e) {
      LOG.debug("Could not build template preview: " + e.getMessage());
      return new ArrayList<>();
    }
    return sections;
  }

  private static Column toColumn(Element columnEl) {
    Column column = new Column();
    String cssClass = columnEl.getAttribute("class");
    Matcher matcher = GRID_SPAN.matcher(cssClass);
    // Use the smallest breakpoint declared first, otherwise full width
    column.span = matcher.find() ? Math.max(1, Math.min(12, Integer.parseInt(matcher.group(1)))) : 12;
    NodeList widgetNodes = columnEl.getElementsByTagName("widget");
    for (int w = 0; w < widgetNodes.getLength(); w++) {
      String name = ((Element) widgetNodes.item(w)).getAttribute("name");
      if (StringUtils.isNotBlank(name)) {
        column.widgets.add(name);
      }
    }
    return column;
  }

  static class Column {
    int span = 12;
    List<String> widgets = new ArrayList<>();
  }
}
