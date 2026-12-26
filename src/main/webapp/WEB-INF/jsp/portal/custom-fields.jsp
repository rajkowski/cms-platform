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
<%@ taglib prefix="url" uri="/WEB-INF/tlds/url-functions.tld" %>
<%@ taglib prefix="text" uri="/WEB-INF/tlds/text-functions.tld" %>
<%@ taglib prefix="item" uri="/WEB-INF/tlds/item-functions.tld" %>
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<jsp:useBean id="fieldList" class="java.util.ArrayList" scope="request"/>
<jsp:useBean id="searchLink" class="java.lang.String" scope="request"/>
<c:if test="${!empty title}">
  <h4><c:if test="${!empty icon}"><i class="fa ${icon}"></i> </c:if><c:out value="${title}" /></h4>
</c:if>
<%@include file="../page_messages.jspf" %>
<c:forEach items="${fieldList}" var="field" varStatus="status">
  <c:if test="${!empty field.value}">
    <c:choose>
      <c:when test="${'html' eq field.type}">
        <c:if test="${!empty field.label}">
          <p><strong><c:out value="${field.label}"/>:</strong></p>
        </c:if>
        <div class="platform-content">
          <c:out value="${field.value}" escapeXml="false"/>
        </div>
      </c:when>
      <c:when test="${'image' eq field.type}">
        <p><img src="<c:out value="${field.value}" />" /></p>
      </c:when>
      <c:when test="${'tags' eq field.property}">
        <p>
          <c:forEach items="${fn:split(field.value, '|')}" var="tag" varStatus="tagStatus">
            <span class="badge"><a href="${ctx}${searchLink}?label=${fn:escapeXml(tag)}"><c:out value="${tag}"/></a></span>
          </c:forEach>
        </p>
      </c:when>
      <c:when test="${'url' eq field.type && (fn:startsWith(item:customFieldValue(field), 'http://') || fn:startsWith(item:customFieldValue(field), 'https://'))}">
        <p><a class="button small no-gap" href="${url:encode(item:customFieldValue(field))}" target="_blank" rel="nofollow">${field.label} <i class="fa fa-external-link"></i></a></p>
      </c:when>
      <c:when test="${'url' eq field.type && fn:startsWith(field.value, '/')}">
        <p><a class="button small no-gap" href="${url:encode(field.value)}" target="_blank" rel="nofollow"><c:out value="${field.label}" /> <i class="fa fa-external-link"></i></a></p>
      </c:when>
      <c:otherwise>
        <c:if test="${!empty field.label}">
          <p class="no-gap"><strong><c:out value="${field.label}"/>:</strong></p>
        </c:if>
        <p><c:out value="${item:customFieldValue(field)}"/></p>
      </c:otherwise>
    </c:choose>
  </c:if>
</c:forEach>