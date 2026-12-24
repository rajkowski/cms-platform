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
<%@ taglib prefix="html" uri="/WEB-INF/tlds/html-functions.tld" %>
<%@ taglib prefix="date" uri="/WEB-INF/tlds/date-functions.tld" %>
<%@ taglib prefix="user" uri="/WEB-INF/tlds/user-functions.tld" %>
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<jsp:useBean id="blog" class="com.simisinc.platform.domain.model.cms.Blog" scope="request"/>
<jsp:useBean id="blogPost" class="com.simisinc.platform.domain.model.cms.BlogPost" scope="request"/>
<jsp:useBean id="showTitle" class="java.lang.String" scope="request"/>
<jsp:useBean id="showAuthor" class="java.lang.String" scope="request"/>
<jsp:useBean id="showDate" class="java.lang.String" scope="request"/>
<jsp:useBean id="showHeaderImage" class="java.lang.String" scope="request"/>
<c:if test="${userSession.hasRole('admin') || userSession.hasRole('content-manager')}">
  <script>
    function deletePost() {
      if (!confirm("Are you sure you want to DELETE this post?")) {
        return;
      }
      window.location.href = '${widgetContext.uri}?action=deletePost&widget=${widgetContext.uniqueId}&token=${userSession.formToken}&blogPostId=${blogPost.id}';
    }
  </script>
</c:if>
<c:if test="${!empty title}">
  <h2 class="platform-blog-widget-title"><c:if test="${!empty icon}"><i class="fa ${icon}" aria-hidden="true"></i> </c:if><c:out value="${title}"/></h2>
</c:if>
<%@include file="../page_messages.jspf" %>
<c:if test="${!blog.enabled}">
  <div class="callout warning">Currently marked offline</div>
</c:if>
<c:if test="${empty blogPost.published}">
  <div class="callout warning">Currently not published</div>
</c:if>
<article class="platform-blog-container platform-blog-article">
  <c:if test="${showTitle eq 'true' || showAuthor eq 'true' || (showDate eq 'true' && !empty blogPost.startDate) || !empty blogPost.tagsList || date:isAfterNow(blogPost.startDate)}">
    <header class="platform-blog-article-header">
      <c:if test="${showTitle eq 'true'}">
        <div class="platform-blog-title">
          <h1>${html:toHtml(blogPost.title)}</h1>
        </div>
      </c:if>
      <c:if test="${showAuthor eq 'true' || (showDate eq 'true' && !empty blogPost.startDate) || !empty blogPost.tagsList || date:isAfterNow(blogPost.startDate)}">
        <div class="platform-blog-byline">
          <c:if test="${showAuthor eq 'true'}">
            <div class="platform-blog-meta-item">
              <i class="fa fa-user" aria-hidden="true"></i>
              <span><span class="show-for-sr">Author: </span><c:out value="${user:name(blogPost.createdBy)}"/></span>
            </div>
          </c:if>
          <c:if test="${showDate eq 'true' && !empty blogPost.startDate}">
            <fmt:formatDate var="blogPostStartDateIso" pattern="yyyy-MM-dd" value="${blogPost.startDate}" />
            <div class="platform-blog-meta-item">
              <i class="fa fa-calendar" aria-hidden="true"></i>
              <time datetime="${blogPostStartDateIso}">
                <c:out value="${date:formatMonthDayYear(blogPost.startDate)}"/>
              </time>
            </div>
          </c:if>
          <c:if test="${!empty blogPost.tagsList}">
            <div class="platform-blog-tags" aria-label="Tags">
              <c:forEach items="${blogPost.tagsList}" var="tag">
                <span class="label secondary"><c:out value="${tag}"/></span>
              </c:forEach>
            </div>
          </c:if>
          <c:if test="${date:isAfterNow(blogPost.startDate)}">
            <div class="platform-blog-status">
              <span class="label success"><i class="fa fa-bell" aria-hidden="true"></i> Set to display <c:out value="${date:relative(blogPost.startDate)}" /></span>
            </div>
          </c:if>
        </div>
      </c:if>
    </header>
  </c:if>
  <c:if test="${showHeaderImage eq 'true' && !empty blogPost.imageUrl}">
    <figure class="platform-blog-article-image">
      <img src="${ctx}<c:out value="${blogPost.imageUrl}"/>" alt="<c:out value="${blogPost.title}"/>" style="object-position: <c:out value="${blogPost.imageFocalPoint}"/>" loading="eager" decoding="async"/>
    </figure>
  </c:if>
  <div class="platform-blog-body platform-blog-article-body">
    ${blogPost.body}
  </div>
</article>
<footer class="platform-blog-article-footer">
  <a class="button radius secondary no-gap" href="${ctx}${blog.link}"><i class="fa fa-arrow-left" aria-hidden="true"></i> Back to List</a>
  <c:if test="${userSession.hasRole('admin') || userSession.hasRole('content-manager')}">
    <div class="platform-blog-editor-actions">
      <c:choose>
        <c:when test="${!empty link}">
          <a class="button radius secondary no-gap" href="${ctx}/blog-editor?blogUniqueId=${blog.uniqueId}&returnPage=${link}&blogPostId=${blogPost.id}"><i class="fa fa-edit" aria-hidden="true"></i> Edit Post</a>
        </c:when>
        <c:otherwise>
          <a class="button radius secondary no-gap" href="${ctx}/blog-editor?blogUniqueId=${blog.uniqueId}&returnPage=/${blog.uniqueId}&blogPostId=${blogPost.id}"><i class="fa fa-edit" aria-hidden="true"></i> Edit Post</a>
        </c:otherwise>
      </c:choose>
      <button class="button radius alert no-gap" type="button" onclick="deletePost()"><i class="fa fa-trash-o" aria-hidden="true"></i> Delete Post</button>
    </div>
  </c:if>
</footer>