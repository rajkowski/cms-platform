/*
 * Copyright 2026 Matt Rajkowski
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

import java.awt.Color;
import java.awt.Font;
import java.awt.FontMetrics;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;
import java.io.Reader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;

import org.apache.commons.lang3.StringUtils;
import org.commonmark.node.Node;
import org.commonmark.parser.Parser;
import org.commonmark.renderer.text.TextContentRenderer;

import com.simisinc.platform.application.DataException;

/**
 * Generates a page-like preview image from extractable document text.
 */
class GenerateTextDocumentThumbnailCommand {

  private static final int PAGE_WIDTH = 816;
  private static final int PAGE_HEIGHT = 1056;
  private static final int PAGE_MARGIN = 64;
  private static final int PAGE_FONT_SIZE = 20;
  private static final int MAX_TEXT_CHARACTERS = 6000;

  static boolean supports(String extension, String mimeType) {
    return "txt".equals(extension) || "md".equals(extension) || "markdown".equals(extension)
        || "docx".equals(extension) || "text/plain".equals(mimeType) || "text/markdown".equals(mimeType)
        || "application/vnd.openxmlformats-officedocument.wordprocessingml.document".equals(mimeType);
  }

  static BufferedImage generate(File file, String extension, String mimeType) throws DataException {
    List<String> paragraphs;
    if ("docx".equals(extension)
        || "application/vnd.openxmlformats-officedocument.wordprocessingml.document".equals(mimeType)) {
      paragraphs = paragraphsFromWordDocument(ExtractTextFromWordCommand.textFromFile(file));
    } else if ("md".equals(extension) || "markdown".equals(extension) || "text/markdown".equals(mimeType)) {
      paragraphs = paragraphsFromMarkdown(readTextFile(file));
    } else {
      paragraphs = paragraphsFromPlainText(readTextFile(file));
    }
    if (paragraphs.isEmpty()) {
      throw new DataException("The document does not contain text");
    }

    BufferedImage image = new BufferedImage(PAGE_WIDTH, PAGE_HEIGHT, BufferedImage.TYPE_INT_RGB);
    Graphics2D graphics = image.createGraphics();
    try {
      graphics.setColor(Color.WHITE);
      graphics.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
      graphics.setColor(new Color(70, 70, 70));
      graphics.setFont(new Font(Font.SERIF, Font.PLAIN, PAGE_FONT_SIZE));
      graphics.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
      drawParagraphs(graphics, paragraphs);
    } finally {
      graphics.dispose();
    }
    return image;
  }

  private static String readTextFile(File file) throws DataException {
    StringBuilder text = new StringBuilder(MAX_TEXT_CHARACTERS + 1);
    try (Reader reader = Files.newBufferedReader(file.toPath(), StandardCharsets.UTF_8)) {
      char[] buffer = new char[2048];
      int read;
      while ((read = reader.read(buffer, 0,
          Math.min(buffer.length, MAX_TEXT_CHARACTERS + 1 - text.length()))) > 0) {
        text.append(buffer, 0, read);
      }
    } catch (IOException e) {
      throw new DataException("The document could not be read: " + e.getMessage());
    }
    return text.substring(0, Math.min(text.length(), MAX_TEXT_CHARACTERS));
  }

  private static List<String> paragraphsFromMarkdown(String text) {
    Node document = Parser.builder().build().parse(text);
    TextContentRenderer renderer = TextContentRenderer.builder().build();
    List<String> paragraphs = new ArrayList<>();
    for (Node node = document.getFirstChild(); node != null; node = node.getNext()) {
      addParagraph(paragraphs, renderer.render(node));
    }
    return paragraphs;
  }

  private static List<String> paragraphsFromPlainText(String text) {
    List<String> paragraphs = new ArrayList<>();
    for (String paragraph : text.split("\\R\\s*\\R")) {
      addParagraph(paragraphs, paragraph.replaceAll("\\s+", " "));
    }
    return paragraphs;
  }

  private static List<String> paragraphsFromWordDocument(String text) {
    List<String> paragraphs = new ArrayList<>();
    if (text == null) {
      return paragraphs;
    }
    for (String paragraph : text.split("\\R")) {
      addParagraph(paragraphs, paragraph);
    }
    return paragraphs;
  }

  private static void addParagraph(List<String> paragraphs, String paragraph) {
    String normalized = StringUtils.normalizeSpace(paragraph);
    if (StringUtils.isNotBlank(normalized)) {
      paragraphs.add(normalized);
    }
  }

  private static void drawParagraphs(Graphics2D graphics, List<String> paragraphs) {
    FontMetrics metrics = graphics.getFontMetrics();
    int lineHeight = metrics.getHeight();
    int x = PAGE_MARGIN;
    int maxY = PAGE_HEIGHT - PAGE_MARGIN;
    int y = PAGE_MARGIN + metrics.getAscent();
    int lineWidth = PAGE_WIDTH - (PAGE_MARGIN * 2);

    for (String paragraph : paragraphs) {
      for (String line : wrapParagraph(metrics, paragraph, lineWidth)) {
        if (y > maxY) {
          return;
        }
        graphics.drawString(line, x, y);
        y += lineHeight;
      }
      y += lineHeight / 2;
    }
  }

  private static List<String> wrapParagraph(FontMetrics metrics, String paragraph, int lineWidth) {
    List<String> lines = new ArrayList<>();
    StringBuilder line = new StringBuilder();
    for (String word : paragraph.split("\\s+")) {
      if (line.length() > 0 && metrics.stringWidth(line + " " + word) > lineWidth) {
        lines.add(line.toString());
        line.setLength(0);
      }
      if (metrics.stringWidth(word) > lineWidth) {
        String remainder = word;
        while (metrics.stringWidth(remainder) > lineWidth) {
          int end = 1;
          while (end < remainder.length() && metrics.stringWidth(remainder.substring(0, end + 1)) <= lineWidth) {
            end++;
          }
          lines.add(remainder.substring(0, end));
          remainder = remainder.substring(end);
        }
        if (!remainder.isEmpty()) {
          line.append(remainder);
        }
      } else if (line.length() > 0) {
        line.append(' ').append(word);
      } else {
        line.append(word);
      }
    }
    if (line.length() > 0) {
      lines.add(line.toString());
    }
    return lines;
  }
}
