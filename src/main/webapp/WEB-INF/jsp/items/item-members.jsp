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
<%@ taglib prefix="js" uri="/WEB-INF/tlds/javascript-escape.tld" %>
<%@ taglib prefix="user" uri="/WEB-INF/tlds/user-functions.tld" %>
<%@ taglib prefix="collection" uri="/WEB-INF/tlds/collection-functions.tld" %>
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<jsp:useBean id="memberList" class="java.util.ArrayList" scope="request"/>
<jsp:useBean id="recordPaging" class="com.github.rajkowski.database.DataConstraints" scope="request"/>
<jsp:useBean id="canDelete" class="java.lang.String" scope="request"/>
<c:if test="${!empty title}">
  <div class="item-members-heading">
    <span class="item-members-heading-icon" aria-hidden="true"><c:if test="${!empty icon}"><i class="fa ${icon}"></i></c:if></span>
    <div>
      <span class="item-chat-panel-kicker">Following this item</span>
      <h2><c:out value="${title}" /></h2>
    </div>
    <c:if test="${!empty memberList}"><span class="item-members-count">${fn:length(memberList)}</span></c:if>
  </div>
</c:if>
<%@include file="../page_messages.jspf" %>
<c:if test="${empty memberList}">
  <div class="item-members-empty">
    <i class="fa fa-users" aria-hidden="true"></i>
    <p>No participants yet</p>
  </div>
</c:if>
<c:if test="${!empty memberList}">
  <ul class="no-bullet item-members-list">
    <c:forEach items="${memberList}" var="member">
      <c:set var="user" scope="request" value="${user:userById(member.userId)}"/>
      <li class="item-members-person">
        <span class="item-members-avatar" aria-hidden="true">
          <c:choose>
            <c:when test="${!empty user.firstName}"><c:out value="${fn:substring(user.firstName, 0, 1)}"/><c:if test="${!empty user.lastName}"><c:out value="${fn:substring(user.lastName, 0, 1)}"/></c:if></c:when>
            <c:otherwise><i class="fa fa-user"></i></c:otherwise>
          </c:choose>
        </span>
        <span class="item-members-details">
          <strong><c:out value="${user:name(member.userId)}" /></strong>
          <c:if test="${!empty user.title}"><small><c:out value="${user.title}" /></small></c:if>
          <c:if test="${empty user.title && !empty user.city}"><small><c:out value="${user.city}" /></small></c:if>
          <c:if test="${!empty member.roleList}">
            <span class="item-members-roles">
              <c:forEach items="${member.roleList}" var="memberRole">
                <span class="item-member-role"><c:out value="${memberRole.title}" /></span>
              </c:forEach>
            </span>
          </c:if>
        </span>
        <c:if test="${canDelete eq 'true'}">
          <a class="item-members-remove" title="Remove member" aria-label="Remove <c:out value="${user:name(member.userId)}" />"
              href="${widgetContext.uri}?command=delete&amp;widget=${widgetContext.uniqueId}&amp;token=${userSession.formToken}&amp;memberId=${member.id}"
              onclick="return confirm('Are you sure you want to remove <c:out value="${js:escape(user:name(member.userId))}" />?');">
            <i class="fa fa-times" aria-hidden="true"></i>
          </a>
        </c:if>
      </li>
    </c:forEach>
  </ul>
</c:if>