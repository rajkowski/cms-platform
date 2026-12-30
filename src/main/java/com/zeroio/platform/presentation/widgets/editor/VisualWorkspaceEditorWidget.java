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

package com.zeroio.platform.presentation.widgets.editor;

import java.sql.Timestamp;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TimeZone;

import javax.servlet.jsp.jstl.core.Config;

import org.apache.commons.beanutils.ConvertUtils;
import org.apache.commons.lang3.StringUtils;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.simisinc.platform.application.DataException;
import com.simisinc.platform.application.cms.GenerateLinkFromNameCommand;
import com.simisinc.platform.application.cms.SaveBlogCommand;
import com.simisinc.platform.application.cms.SaveCalendarCommand;
import com.simisinc.platform.application.cms.SaveWikiCommand;
import com.simisinc.platform.domain.model.SiteProperty;
import com.simisinc.platform.domain.model.cms.Blog;
import com.simisinc.platform.domain.model.cms.Calendar;
import com.simisinc.platform.domain.model.cms.TableOfContents;
import com.simisinc.platform.domain.model.cms.TableOfContentsLink;
import com.simisinc.platform.domain.model.cms.Wiki;
import com.simisinc.platform.infrastructure.persistence.cms.BlogPostRepository;
import com.simisinc.platform.infrastructure.persistence.cms.BlogPostSpecification;
import com.simisinc.platform.infrastructure.persistence.cms.BlogRepository;
import com.simisinc.platform.infrastructure.persistence.cms.CalendarEventRepository;
import com.simisinc.platform.infrastructure.persistence.cms.CalendarEventSpecification;
import com.simisinc.platform.infrastructure.persistence.cms.CalendarRepository;
import com.simisinc.platform.infrastructure.persistence.cms.TableOfContentsRepository;
import com.simisinc.platform.infrastructure.persistence.cms.WikiPageRepository;
import com.simisinc.platform.infrastructure.persistence.cms.WikiPageSpecification;
import com.simisinc.platform.infrastructure.persistence.cms.WikiRepository;
import com.simisinc.platform.presentation.controller.SqlTimestampConverter;
import com.simisinc.platform.presentation.controller.WidgetContext;
import com.simisinc.platform.presentation.widgets.GenericWidget;
import com.zeroio.platform.infrastructure.permission.Permission;

/**
 * Presents and updates the active workspace's visual theme and safe site properties.
 */
public class VisualWorkspaceEditorWidget extends GenericWidget {

  private static final long serialVersionUID = 1L;
  private static final Log LOG = LogFactory.getLog(VisualWorkspaceEditorWidget.class);
  private static final String ACCESS_PERMISSION = "cms.visual-workspace-editor.access";
  private static final String EDITOR_JSP = "/cms/visual-workspace-editor.jsp";
  private static final String FOOTER_SHORTCUTS_ID = "footer-sticky-links";
  private static final int FOOTER_SHORTCUTS_LIMIT = 10;
  private static final Set<String> REQUEST_METADATA = Set.of("widget", "token", "action", "returnPage");

  @Override
  public WidgetContext execute(WidgetContext context) {
    if (!hasAccess(context)) {
      return context;
    }
    renderEditor(context, null, Map.of());
    return context;
  }

  @Override
  public WidgetContext post(WidgetContext context) {
    if (!hasAccess(context)) {
      return context;
    }

    String action = context.getParameter("action");
    if ("saveFooterShortcuts".equals(action)) {
      saveFooterShortcuts(context);
      return context;
    }
    if ("saveBlog".equals(action) || "deleteBlog".equals(action)) {
      manageBlog(context, action);
      return context;
    }
    if ("saveCalendar".equals(action) || "deleteCalendar".equals(action)) {
      manageCalendar(context, action);
      return context;
    }
    if ("saveWiki".equals(action) || "deleteWiki".equals(action)) {
      manageWiki(context, action);
      return context;
    }

    if (!canEditSiteSettings(context)) {
      LOG.warn("User " + context.getUserId() + " cannot save workspace site settings");
      context.setErrorMessage("You do not have permission to update site settings.");
      renderEditor(context, null, Map.of());
      return context;
    }

    Map<String, String> submittedValues = new LinkedHashMap<>();
    for (Map.Entry<String, String[]> entry : context.getParameterMap().entrySet()) {
      if (!REQUEST_METADATA.contains(entry.getKey())) {
        String[] values = entry.getValue();
        submittedValues.put(entry.getKey(), values == null || values.length == 0 ? "" : values[0]);
      }
    }

    VisualWorkspaceEditorCommand.SaveResult result = VisualWorkspaceEditorCommand.saveValues(submittedValues, "site.");
    if (result.isSuccessful()) {
      updateTimeZone(context, submittedValues.get("site.timezone"));
      context.setSuccessMessage("Values were saved.");
      renderEditor(context, null, Map.of());
    } else {
      LOG.warn("Visual workspace editor values were not saved for user " + context.getUserId());
      context.setErrorMessage("Some values could not be saved. Review the highlighted settings and try again.");
      renderEditor(context, submittedValues, result.getErrors());
    }
    return context;
  }

  private void updateTimeZone(WidgetContext context, String timezone) {
    if (StringUtils.isBlank(timezone)) {
      return;
    }
    Config.set(context.getServletContext(), Config.FMT_TIME_ZONE, timezone);
    SqlTimestampConverter converter = (SqlTimestampConverter) ConvertUtils.lookup(Timestamp.class);
    converter.setTimeZone(TimeZone.getTimeZone(ZoneId.of(timezone)));
    ConvertUtils.register(converter, Timestamp.class);
  }

  private boolean hasAccess(WidgetContext context) {
    if (Permission.check(ACCESS_PERMISSION, context.getUserSession())) {
      return true;
    }
    LOG.debug("No permission to: " + VisualWorkspaceEditorWidget.class.getSimpleName());
    return false;
  }

  private void renderEditor(WidgetContext context, Map<String, String> drafts, Map<String, String> errors) {
    Map<String, List<SiteProperty>> sitePropertyGroups = new LinkedHashMap<>();
    Map<String, String> propertyDraftValues = drafts == null ? Map.of() : drafts;
    boolean canEditSiteSettings = canEditSiteSettings(context);
    boolean canManageBlogs = canManageContent(context);
    boolean canManageCalendarsAndWikis = canManageCommunity(context);

    if (canEditSiteSettings) {
      for (SiteProperty property : VisualWorkspaceEditorCommand.loadEditableProperties()) {
        if (property.getName().startsWith("site.")) {
          String category = VisualWorkspacePropertyCatalog.getCategory(property);
          sitePropertyGroups.computeIfAbsent(category, key -> new ArrayList<>()).add(property);
        }
      }
    }

    TableOfContents footerShortcuts = TableOfContentsRepository.findByUniqueId(FOOTER_SHORTCUTS_ID);
    if (footerShortcuts == null) {
      footerShortcuts = new TableOfContents();
      footerShortcuts.setTocUniqueId(FOOTER_SHORTCUTS_ID);
      footerShortcuts.setEntries(new ArrayList<>());
    } else if (footerShortcuts.getEntries() == null) {
      footerShortcuts.setEntries(new ArrayList<>());
    }

    List<Blog> blogs = BlogRepository.findAll();
    Map<Long, Long> blogPostCount = new LinkedHashMap<>();
    BlogPostSpecification blogPostSpecification = new BlogPostSpecification();
    for (Blog blog : blogs) {
      blogPostSpecification.setBlogId(blog.getId());
      blogPostCount.put(blog.getId(), BlogPostRepository.findCount(blogPostSpecification));
    }

    List<Calendar> calendars = CalendarRepository.findAll();
    Map<Long, Long> calendarEventCount = new LinkedHashMap<>();
    CalendarEventSpecification calendarEventSpecification = new CalendarEventSpecification();
    for (Calendar calendar : calendars) {
      calendarEventSpecification.setCalendarId(calendar.getId());
      calendarEventCount.put(calendar.getId(), CalendarEventRepository.findCount(calendarEventSpecification));
    }

    List<Wiki> wikis = WikiRepository.findAll();
    Map<Long, Long> wikiPageCount = new LinkedHashMap<>();
    WikiPageSpecification wikiPageSpecification = new WikiPageSpecification();
    for (Wiki wiki : wikis) {
      wikiPageSpecification.setWikiId(wiki.getId());
      wikiPageCount.put(wiki.getId(), WikiPageRepository.findCount(wikiPageSpecification));
    }

    context.getRequest().setAttribute("sitePropertyGroups", sitePropertyGroups);
    context.getRequest().setAttribute("propertyDraftValues", propertyDraftValues);
    context.getRequest().setAttribute("propertyErrors", errors);
    context.getRequest().setAttribute("canEditSiteSettings", canEditSiteSettings);
    context.getRequest().setAttribute("canManageBlogs", canManageBlogs);
    context.getRequest().setAttribute("canManageCalendarsAndWikis", canManageCalendarsAndWikis);
    context.getRequest().setAttribute("footerShortcuts", footerShortcuts);
    context.getRequest().setAttribute("blogs", blogs);
    context.getRequest().setAttribute("blogPostCount", blogPostCount);
    context.getRequest().setAttribute("calendars", calendars);
    context.getRequest().setAttribute("calendarEventCount", calendarEventCount);
    context.getRequest().setAttribute("wikis", wikis);
    context.getRequest().setAttribute("wikiPageCount", wikiPageCount);
    context.getRequest().setAttribute("timeZoneOptions", ZoneId.getAvailableZoneIds().stream()
        .sorted(Comparator.naturalOrder()).toList());
    context.getRequest().setAttribute("editorReturnPage", "/admin");
    context.setJsp(EDITOR_JSP);
  }

  private void saveFooterShortcuts(WidgetContext context) {
    if (!canEditSiteSettings(context)) {
      context.setErrorMessage("You do not have permission to update Footer Shortcuts.");
      renderEditor(context, null, Map.of());
      return;
    }
    TableOfContents footerShortcuts = TableOfContentsRepository.findByUniqueId(FOOTER_SHORTCUTS_ID);
    if (footerShortcuts == null) {
      footerShortcuts = new TableOfContents();
      footerShortcuts.setTocUniqueId(FOOTER_SHORTCUTS_ID);
    }
    footerShortcuts.setName("Footer Shortcuts");
    footerShortcuts.setCreatedBy(context.getUserId());
    footerShortcuts.setModifiedBy(context.getUserId());
    footerShortcuts.setEntries(parseFooterShortcuts(context));
    if (TableOfContentsRepository.save(footerShortcuts) == null) {
      LOG.warn("Footer Shortcuts were not saved for user " + context.getUserId());
      context.setErrorMessage("Footer Shortcuts could not be saved.");
      renderEditor(context, null, Map.of());
      return;
    }
    context.setSuccessMessage("Footer Shortcuts were saved.");
    redirectToSection(context, "footer-shortcuts");
  }

  private List<TableOfContentsLink> parseFooterShortcuts(WidgetContext context) {
    Map<Integer, TableOfContentsLink> orderedLinks = new LinkedHashMap<>();
    for (int index = 1; index <= FOOTER_SHORTCUTS_LIMIT; index++) {
      String name = StringUtils.trimToEmpty(context.getParameter("footerName" + index));
      if (StringUtils.isBlank(name)) {
        continue;
      }
      int order = context.getParameterAsInt("footerOrder" + index);
      if (order < 1) {
        order = index;
      }
      String link = StringUtils.trimToEmpty(context.getParameter("footerLink" + index));
      if (StringUtils.isBlank(link)) {
        link = GenerateLinkFromNameCommand.getLink(name);
      }
      if (!link.startsWith("/") && !link.startsWith("http://") && !link.startsWith("https://")) {
        link = "/" + link;
      }
      orderedLinks.put((order * 100) + index, new TableOfContentsLink(name, link));
    }
    return orderedLinks.entrySet().stream().sorted(Map.Entry.comparingByKey())
        .map(Map.Entry::getValue).toList();
  }

  private void manageBlog(WidgetContext context, String action) {
    if (!canManageContent(context)) {
      context.setErrorMessage("You do not have permission to manage blogs.");
      renderEditor(context, null, Map.of());
      return;
    }
    long id = context.getParameterAsLong("id");
    if ("deleteBlog".equals(action)) {
      if (!context.hasRole("admin")) {
        context.setErrorMessage("Only administrators can delete blogs.");
        renderEditor(context, null, Map.of());
        return;
      }
      Blog blog = BlogRepository.findById(id);
      if (blog == null || !BlogRepository.remove(blog)) {
        context.setErrorMessage("Blog could not be deleted.");
        renderEditor(context, null, Map.of());
        return;
      }
      context.setSuccessMessage("Blog was deleted.");
    } else {
      Blog blog = new Blog();
      blog.setId(id);
      blog.setName(StringUtils.trimToEmpty(context.getParameter("name")));
      blog.setDescription(StringUtils.trimToNull(context.getParameter("description")));
      blog.setEnabled("true".equals(context.getParameter("enabled")));
      blog.setCreatedBy(context.getUserId());
      blog.setModifiedBy(context.getUserId());
      try {
        if (SaveBlogCommand.saveBlog(blog) == null) {
          throw new DataException("Blog could not be saved.");
        }
        context.setSuccessMessage("Blog was saved.");
      } catch (DataException exception) {
        LOG.warn("Blog was not saved for user " + context.getUserId(), exception);
        context.setErrorMessage(exception.getMessage());
        renderEditor(context, null, Map.of());
        return;
      }
    }
    redirectToSection(context, "blogs");
  }

  private void manageCalendar(WidgetContext context, String action) {
    if (!canManageCommunity(context)) {
      context.setErrorMessage("You do not have permission to manage calendars.");
      renderEditor(context, null, Map.of());
      return;
    }
    long id = context.getParameterAsLong("id");
    if ("deleteCalendar".equals(action)) {
      if (!context.hasRole("admin")) {
        context.setErrorMessage("Only administrators can delete calendars.");
        renderEditor(context, null, Map.of());
        return;
      }
      Calendar calendar = CalendarRepository.findById(id);
      if (calendar == null || !CalendarRepository.remove(calendar)) {
        context.setErrorMessage("Calendar could not be deleted.");
        renderEditor(context, null, Map.of());
        return;
      }
      context.setSuccessMessage("Calendar was deleted.");
    } else {
      Calendar calendar = new Calendar();
      calendar.setId(id);
      calendar.setName(StringUtils.trimToEmpty(context.getParameter("name")));
      calendar.setDescription(StringUtils.trimToNull(context.getParameter("description")));
      calendar.setColor(StringUtils.trimToNull(context.getParameter("color")));
      calendar.setEnabled("true".equals(context.getParameter("enabled")));
      calendar.setCreatedBy(context.getUserId());
      calendar.setModifiedBy(context.getUserId());
      try {
        if (SaveCalendarCommand.saveCalendar(calendar) == null) {
          throw new DataException("Calendar could not be saved.");
        }
        context.setSuccessMessage("Calendar was saved.");
      } catch (DataException exception) {
        LOG.warn("Calendar was not saved for user " + context.getUserId(), exception);
        context.setErrorMessage(exception.getMessage());
        renderEditor(context, null, Map.of());
        return;
      }
    }
    redirectToSection(context, "calendars");
  }

  private void manageWiki(WidgetContext context, String action) {
    if (!canManageCommunity(context)) {
      context.setErrorMessage("You do not have permission to manage wikis.");
      renderEditor(context, null, Map.of());
      return;
    }
    long id = context.getParameterAsLong("id");
    if ("deleteWiki".equals(action)) {
      if (!context.hasRole("admin")) {
        context.setErrorMessage("Only administrators can delete wikis.");
        renderEditor(context, null, Map.of());
        return;
      }
      Wiki wiki = WikiRepository.findById(id);
      if (wiki == null || !WikiRepository.remove(wiki)) {
        context.setErrorMessage("Wiki could not be deleted.");
        renderEditor(context, null, Map.of());
        return;
      }
      context.setSuccessMessage("Wiki was deleted.");
    } else {
      Wiki wiki = new Wiki();
      wiki.setId(id);
      wiki.setName(StringUtils.trimToEmpty(context.getParameter("name")));
      wiki.setDescription(StringUtils.trimToNull(context.getParameter("description")));
      wiki.setEnabled("true".equals(context.getParameter("enabled")));
      wiki.setCreatedBy(context.getUserId());
      wiki.setModifiedBy(context.getUserId());
      try {
        if (SaveWikiCommand.saveWiki(wiki) == null) {
          throw new DataException("Wiki could not be saved.");
        }
        context.setSuccessMessage("Wiki was saved.");
      } catch (DataException exception) {
        LOG.warn("Wiki was not saved for user " + context.getUserId(), exception);
        context.setErrorMessage(exception.getMessage());
        renderEditor(context, null, Map.of());
        return;
      }
    }
    redirectToSection(context, "wikis");
  }

  private void redirectToSection(WidgetContext context, String section) {
    context.setRedirect(context.getUri() + "?tab=" + section);
  }

  private boolean canEditSiteSettings(WidgetContext context) {
    return canManageContent(context);
  }

  private boolean canManageContent(WidgetContext context) {
    return context.hasRole("admin") || context.hasRole("content-manager");
  }

  private boolean canManageCommunity(WidgetContext context) {
    return canManageContent(context) || context.hasRole("community-manager");
  }
}
