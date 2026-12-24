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
<jsp:useBean id="title" class="java.lang.String" scope="request"/>
<jsp:useBean id="subtitle" class="java.lang.String" scope="request"/>
<jsp:useBean id="image" class="java.lang.String" scope="request"/>
<jsp:useBean id="buttonName" class="java.lang.String" scope="request"/>
<jsp:useBean id="buttonLink" class="java.lang.String" scope="request"/>
<jsp:useBean id="alignment" class="java.lang.String" scope="request"/>
<jsp:useBean id="view" class="java.lang.String" scope="request"/>
<jsp:useBean id="heroStyle" class="java.lang.String" scope="request"/>
<section class="platform-hero<c:if test="${!empty image}"> has-background-image</c:if> <c:out value="${alignment}"/><c:if test="${!empty view}"> <c:out value="${view}"/></c:if>"<c:if test="${!empty heroStyle}"> style="<c:out value="${heroStyle}"/>"</c:if>>
  <c:if test="${!empty image}">
    <img class="platform-hero-background" src="<c:out value="${image}"/>" alt="" style="object-position: <c:out value="${imageFocalPoint}"/>" loading="lazy">
  </c:if>
  <div class="platform-hero-content">
    <c:if test="${!empty title}">
      <h1><c:out value="${title}"/></h1>
    </c:if>
    <c:if test="${!empty subtitle}">
      <p class="lead"><c:out value="${subtitle}"/></p>
    </c:if>
    <c:if test="${!empty buttonLink && !empty buttonName}">
      <a class="button primary radius" href="<c:out value="${buttonLink}"/>"><c:out value="${buttonName}"/></a>
    </c:if>
  </div>
</section>
