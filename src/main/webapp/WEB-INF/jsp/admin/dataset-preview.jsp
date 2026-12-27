<%--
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
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<jsp:useBean id="dataset" class="com.simisinc.platform.domain.model.datasets.Dataset" scope="request"/>
<jsp:useBean id="sampleRows" class="java.util.ArrayList" scope="request"/>
<c:if test="${!empty title}">
  <h4><c:if test="${!empty icon}"><i class="fa ${icon}"></i> </c:if><c:out value="${title}"/></h4>
</c:if>
<%@include file="../page_messages.jspf" %>
<style>
  #dataset-preview {
    font-size: 12px;
    max-height: calc(100vh - 180px);
    overflow: auto;
  }
  #dataset-preview table {
    table-layout: fixed;
    width: max-content;
  }
  #dataset-preview th {
    position: relative;
    box-sizing: border-box;
    width: 130px;
    min-width: 130px;
    max-width: 400px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  #dataset-preview td {
    box-sizing: border-box;
    max-width: 400px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  #dataset-preview .column-resizer {
    position: absolute;
    top: 0;
    right: 0;
    width: 8px;
    height: 100%;
    cursor: col-resize;
    touch-action: none;
  }
</style>
<div id="dataset-preview">
  <table class="unstriped">
    <thead>
      <tr>
        <c:choose>
          <c:when test="${empty dataset.fieldTitles}">
            <th scope="col">Data<span class="column-resizer" aria-hidden="true"></span></th>
          </c:when>
          <c:otherwise>
            <c:forEach items="${dataset.fieldTitles}" var="columnName">
              <th scope="col"><c:out value="${columnName}" /><span class="column-resizer" aria-hidden="true"></span></th>
            </c:forEach>
          </c:otherwise>
        </c:choose>
      </tr>
    </thead>
    <tbody>
      <c:forEach items="${sampleRows}" var="row">
        <tr>
          <c:forEach items="${row}" var="data">
            <td><c:out value="${data}" /></td>
          </c:forEach>
        </tr>
      </c:forEach>
    </tbody>
  </table>
</div>
<script>
  document.querySelectorAll('#dataset-preview .column-resizer').forEach(function (resizer) {
    resizer.addEventListener('pointerdown', function (event) {
      let header = resizer.parentElement;
      let startX = event.clientX;
      let startWidth = header.getBoundingClientRect().width;
      let columnIndex = Array.from(header.parentElement.children).indexOf(header) + 1;

      event.preventDefault();
      resizer.setPointerCapture(event.pointerId);

      function resizeColumn(moveEvent) {
        let width = Math.min(400, Math.max(130, startWidth + moveEvent.clientX - startX));
        document.querySelectorAll('#dataset-preview tr > :nth-child(' + columnIndex + ')').forEach(function (cell) {
          cell.style.width = width + 'px';
          cell.style.minWidth = width + 'px';
          cell.style.maxWidth = width + 'px';
        });
      }

      function stopResizing() {
        resizer.removeEventListener('pointermove', resizeColumn);
        resizer.removeEventListener('pointerup', stopResizing);
        resizer.removeEventListener('pointercancel', stopResizing);
      }

      resizer.addEventListener('pointermove', resizeColumn);
      resizer.addEventListener('pointerup', stopResizing);
      resizer.addEventListener('pointercancel', stopResizing);
    });
  });
</script>
