<%--
  ~ Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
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
<jsp:useBean id="image" class="java.lang.String" scope="request"/>
<jsp:useBean id="alt" class="java.lang.String" scope="request"/>
<jsp:useBean id="caption" class="java.lang.String" scope="request"/>
<jsp:useBean id="link" class="java.lang.String" scope="request"/>
<jsp:useBean id="classData" class="java.lang.String" scope="request"/>
<jsp:useBean id="display" class="java.lang.String" scope="request"/>
<jsp:useBean id="aspectRatio" class="java.lang.String" scope="request"/>
<jsp:useBean id="imageFocalPoint" class="java.lang.String" scope="request"/>
<c:if test="${!empty image}">
  <figure class="platform-image<c:if test="${!empty classData}"> <c:out value="${classData}"/></c:if>"
          data-display="<c:out value="${display}"/>"
          style="--image-object-position: <c:out value="${imageFocalPoint}"/>;<c:if test="${aspectRatio ne 'auto'}"> --image-aspect-ratio: <c:out value="${aspectRatio}"/>;</c:if>">
    <c:choose>
      <c:when test="${!empty link}">
        <a href="<c:out value="${link}"/>"><img src="<c:out value="${image}"/>" alt="<c:out value="${alt}"/>" loading="lazy"/></a>
      </c:when>
      <c:otherwise>
        <img src="<c:out value="${image}"/>" alt="<c:out value="${alt}"/>" loading="lazy"/>
      </c:otherwise>
    </c:choose>
    <c:if test="${!empty caption}">
      <figcaption><c:out value="${caption}"/></figcaption>
    </c:if>
  </figure>
</c:if>
