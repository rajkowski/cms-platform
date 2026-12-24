<%--
  ~ Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
  ~ Copyright 2022 SimIS Inc.
  ~
  ~ Licensed under the Apache License, Version 2.0 (the "License");
  ~ you may not use this file except in compliance with the License.
  ~ You may obtain a copy of the License at
  ~
  ~     http://www.apache.org/licenses/LICENSE-2.0
  ~
  ~ Unless required by applicable law or agreed to in writing, software
  ~ distributed under the License is distributed on an "AS IS" BASIS,
  ~ WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  ~ See the License for the specific language governing permissions and
  ~ limitations under the License.
  --%>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core" %>
<%@ taglib prefix="fmt" uri="http://java.sun.com/jsp/jstl/fmt" %>
<%@ taglib prefix="fn" uri="http://java.sun.com/jsp/jstl/functions" %>
<%@ taglib prefix="font" uri="/WEB-INF/tlds/font-functions.tld" %>
<%@ taglib prefix="html" uri="/WEB-INF/tlds/html-functions.tld" %>
<%@ taglib prefix="text" uri="/WEB-INF/tlds/text-functions.tld" %>
<%@ taglib prefix="date" uri="/WEB-INF/tlds/date-functions.tld" %>
<%@ taglib prefix="user" uri="/WEB-INF/tlds/user-functions.tld" %>
<%@ taglib prefix="url" uri="/WEB-INF/tlds/url-functions.tld" %>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<jsp:useBean id="blog" class="com.simisinc.platform.domain.model.cms.Blog" scope="request"/>
<jsp:useBean id="blogPostList" class="java.util.ArrayList" scope="request"/>
<jsp:useBean id="recordPaging" class="com.github.rajkowski.database.DataConstraints" scope="request"/>
<jsp:useBean id="recordPagingUri" class="java.lang.String" scope="request"/>
<jsp:useBean id="sortBy" class="java.lang.String" scope="request"/>
<jsp:useBean id="sortOrder" class="java.lang.String" scope="request"/>
<jsp:useBean id="showAuthor" class="java.lang.String" scope="request"/>
<jsp:useBean id="showDate" class="java.lang.String" scope="request"/>
<jsp:useBean id="showImage" class="java.lang.String" scope="request"/>
<jsp:useBean id="showTags" class="java.lang.String" scope="request"/>
<jsp:useBean id="showSummary" class="java.lang.String" scope="request"/>
<jsp:useBean id="addDateToTitle" class="java.lang.String" scope="request"/>
<%@include file="../page_messages.jspf" %>
<c:if test="${!blog.enabled}">
  <div class="callout warning">Currently marked offline</div>
</c:if>
<c:choose>
  <c:when test="${!empty blogPostList}">
    <div class="platform-blog-list-container">
      <div class="platform-blog-list-header">
        <c:if test="${!empty title}">
          <h4><c:if test="${!empty icon}"><i class="fa ${icon}"></i> </c:if><c:out value="${title}"/></h4>
        </c:if>
        <c:if test="${showSort eq 'true'}">
          <div class="platform-sort-options">
            <ul class="dropdown menu" data-dropdown-menu>
              <li class="has-submenu">
                <a href="#" aria-label="Sort posts by date">
                  <i class="fa fa-sort-amount-desc" aria-hidden="true"></i>
                  <c:choose>
                    <c:when test="${sortOrder eq 'oldest'}">Oldest first</c:when>
                    <c:otherwise>Newest first</c:otherwise>
                  </c:choose>
                </a>
                <ul class="submenu menu vertical" data-submenu>
                  <c:choose>
                    <c:when test="${sortBy eq 'date' && sortOrder eq 'newest'}">
                      <li><a href="?sortBy=date&sortOrder=newest"><i class="${font:fal()} fa-fw fa-check"></i> Newest</a></li>
                      <li><a href="?sortBy=date&sortOrder=oldest"><i class="${font:fal()} fa-fw"></i> Oldest</a></li>
                    </c:when>
                    <c:when test="${sortBy eq 'date' && sortOrder eq 'oldest'}">
                      <li><a href="?sortBy=date&sortOrder=newest"><i class="${font:fal()} fa-fw"></i> Newest</a></li>
                      <li><a href="?sortBy=date&sortOrder=oldest"><i class="${font:fal()} fa-fw fa-check"></i> Oldest</a></li>
                    </c:when>
                    <c:otherwise>
                      <li><a href="?sortBy=date&sortOrder=newest">Newest</a></li>
                      <li><a href="?sortBy=date&sortOrder=oldest">Oldest</a></li>
                    </c:otherwise>
                  </c:choose>
                </ul>
              </li>
            </ul>
          </div>
        </c:if>
      </div>
      <div class="platform-blog-list">
        <c:forEach items="${blogPostList}" var="blogPost">
          <article class="platform-blog-list-item<c:if test="${showImage eq 'true' && !empty blogPost.imageUrl}"> platform-blog-list-item-with-image</c:if>">
            <c:if test="${showImage eq 'true' && !empty blogPost.imageUrl}">
              <div class="platform-blog-image">
                <a href="${ctx}/${blog.uniqueId}/${blogPost.uniqueId}" aria-label="Read <c:out value="${blogPost.title}"/>">
                  <img alt="<c:out value="${blogPost.title}"/>" src="${ctx}${blogPost.imageUrl}" style="object-position: <c:out value="${blogPost.imageFocalPoint}"/>" loading="lazy" decoding="async"/>
                </a>
              </div>
            </c:if>
            <div class="platform-blog-list-content">
              <c:if test="${empty blogPost.published || date:isAfterNow(blogPost.startDate)}">
                <div class="platform-blog-status">
                  <c:if test="${empty blogPost.published}"><span class="label warning">Not published</span></c:if>
                  <c:if test="${date:isAfterNow(blogPost.startDate)}"><span class="label success">Set to display <c:out value="${date:relative(blogPost.startDate)}" /></span></c:if>
                </div>
              </c:if>
              <div class="platform-blog-title">
                <h3><a href="${ctx}/${blog.uniqueId}/${blogPost.uniqueId}">${html:toHtml(blogPost.title)}</a></h3>
                <c:if test="${!empty blogPost.city || (addDateToTitle eq 'true' && !empty blogPost.startDate)}">
                  <div class="platform-blog-title-meta">
                    <c:if test="${!empty blogPost.city}">
                      <span class="platform-blog-city"><i class="fa fa-map-marker" aria-hidden="true"></i> <c:out value="${blogPost.city}"/></span>
                    </c:if>
                    <c:if test="${addDateToTitle eq 'true' && !empty blogPost.startDate}">
                      <span class="platform-blog-date"><i class="fa fa-calendar" aria-hidden="true"></i> <c:out value="${date:formatMonthDayYear(blogPost.startDate)}"/></span>
                    </c:if>
                  </div>
                </c:if>
              </div>
              <c:if test="${(showAuthor eq 'true' && blogPost.createdBy > 0) || (showDate eq 'true' && !empty blogPost.startDate) || (showTags eq 'true' && !empty blogPost.tagsList)}">
                <div class="platform-blog-byline">
                  <c:if test="${showAuthor eq 'true' && blogPost.createdBy > 0}">
                    <div class="platform-blog-meta-item">
                      <i class="fa fa-user" aria-hidden="true"></i>
                      <span><c:out value="${user:name(blogPost.createdBy)}"/></span>
                    </div>
                  </c:if>
                  <c:if test="${showDate eq 'true' && !empty blogPost.startDate}">
                    <div class="platform-blog-meta-item">
                      <i class="fa fa-calendar" aria-hidden="true"></i>
                      <span><c:out value="${date:formatMonthDayYear(blogPost.startDate)}"/></span>
                    </div>
                  </c:if>
                  <c:if test="${showTags eq 'true' && !empty blogPost.tagsList}">
                    <div class="platform-blog-tags">
                      <i class="fa fa-tags" aria-hidden="true"></i>
                      <span class="show-for-sr">Tags:</span>
                      <c:forEach items="${blogPost.tagsList}" var="tag">
                        <span class="label secondary"><c:out value="${tag}"/></span>
                      </c:forEach>
                    </div>
                  </c:if>
                </div>
              </c:if>
              <c:if test="${showSummary eq 'true' || showReadMore eq 'true'}">
                <div class="platform-blog-body">
                  <c:if test="${showSummary eq 'true'}">
                    <p>
                      <c:choose>
                        <c:when test="${!empty blogPost.summary}">
                          ${html:toHtml(text:trim(html:text(blogPost.summary), 256, true))}
                        </c:when>
                        <c:otherwise>
                          ${html:toHtml(text:trim(html:text(blogPost.body), 220, true))}
                        </c:otherwise>
                      </c:choose>
                    </p>
                  </c:if>
                  <c:if test="${showReadMore eq 'true'}">
                    <a href="${ctx}/${blog.uniqueId}/${blogPost.uniqueId}" class="read-more">
                      <c:out value="${readMoreText}" />
                      <i class="fa fa-arrow-right" aria-hidden="true"></i>
                    </a>
                  </c:if>
                </div>
              </c:if>
            </div>
          </article>
        </c:forEach>
      </div>
      <%-- Paging Control --%>
      <%@include file="../paging_control.jspf" %>
    </div>
  </c:when>
  <c:otherwise>
    <c:if test="${!empty title}">
      <h4><c:if test="${!empty icon}"><i class="fa ${icon}"></i> </c:if><c:out value="${title}"/></h4>
    </c:if>
    <div class="platform-blog-empty-state">
      <i class="fa fa-newspaper-o" aria-hidden="true"></i>
      <p>No posts were found</p>
    </div>
  </c:otherwise>
</c:choose>
