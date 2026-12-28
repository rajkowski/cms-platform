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
<%@ taglib prefix="fmt" uri="http://java.sun.com/jsp/jstl/fmt" %>
<%@ taglib prefix="date" uri="/WEB-INF/tlds/date-functions.tld" %>
<%@ taglib prefix="markdown" uri="/WEB-INF/tlds/markdown-functions.tld" %>
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<jsp:useBean id="xapiStatementList" class="java.util.ArrayList" scope="request"/>
<%@include file="../page_messages.jspf" %>
<style>
  .activity-widget-heading {
    align-items: flex-start;
    display: flex;
    gap: 2rem;
    justify-content: space-between;
    margin-bottom: 1.5rem;
  }
  .activity-widget-heading h3 {
    color: var(--theme-surface-text-color);
    font-size: clamp(1.25rem, 3vw, 1.75rem);
    margin: 0;
  }
  .activity-widget-description {
    color: color-mix(in srgb, var(--theme-surface-text-color) 68%, transparent);
    margin: .25rem 0 0;
    max-width: 23rem;
  }
  .activity-table-scroll {
    overflow-x: auto;
  }
  .activity-table {
    background: transparent;
    margin-bottom: 0;
    min-width: 32rem;
    width: 100%;
  }
  .activity-table thead,
  .activity-table tbody,
  .activity-table tbody tr {
    background: transparent;
  }
  .activity-table thead {
    background: color-mix(in srgb, var(--theme-surface-text-color) 7%, var(--theme-surface-background-color));
  }
  .activity-table th {
    color: var(--theme-surface-text-color);
  }
  .activity-table tbody tr {
    border-bottom: 1px solid color-mix(in srgb, var(--theme-surface-text-color) 18%, transparent);
  }
  .activity-table tbody tr:last-child {
    border-bottom: 0;
  }
  .activity-table td {
    color: var(--theme-surface-text-color);
    padding-bottom: 1rem;
    padding-top: 1rem;
  }
  .activity-statement p {
    margin-bottom: 0;
  }
  .activity-when {
    color: color-mix(in srgb, var(--theme-surface-text-color) 68%, transparent);
    min-width: 9rem;
    text-align: right;
  }
  .activity-when strong,
  .activity-when span {
    display: block;
  }
  .activity-when strong {
    color: var(--theme-surface-text-color);
  }
  .activity-when span {
    font-size: .75rem;
  }
  .activity-empty {
    color: color-mix(in srgb, var(--theme-surface-text-color) 68%, transparent);
    padding: 3rem 1rem;
    text-align: center;
  }
  .activity-empty i,
  .activity-empty strong,
  .activity-empty span {
    display: block;
  }
  .activity-empty i {
    color: var(--theme-primary-background-color);
    font-size: 2rem;
    margin-bottom: .75rem;
  }
  @media print, screen and (max-width: 39.99875em) {
    .activity-widget-heading {
      display: block;
    }
    .activity-widget-description {
      margin-top: .5rem;
    }
  }
</style>
<div class="activity-widget">
  <div class="activity-widget-heading">
    <div>
      <c:if test="${!empty title}">
        <h3><c:if test="${!empty icon}"><i class="fa ${icon}"></i> </c:if><c:out value="${title}"/></h3>
      </c:if>
    </div>
    <p class="activity-widget-description">A view of where you have been active.</p>
  </div>
  <div class="activity-table-scroll">
    <table class="activity-table unstriped">
      <thead>
        <tr>
          <th scope="col">Activity</th>
          <th scope="col">When</th>
        </tr>
      </thead>
      <tbody>
        <c:forEach items="${xapiStatementList}" var="statement">
          <tr>
            <td class="activity-statement no-gap-all">
              ${markdown:html(statement.messageSnapshot)}
            </td>
            <td class="activity-when" nowrap>
              <strong><c:out value="${date:relative(statement.occurredAt != null ? statement.occurredAt : statement.created)}" /></strong>
              <span><fmt:formatDate pattern="MMM d, yyyy" value="${statement.occurredAt != null ? statement.occurredAt : statement.created}" /></span>
            </td>
          </tr>
        </c:forEach>
        <c:if test="${empty xapiStatementList}">
          <tr>
            <td class="activity-empty" colspan="2">
              <i class="fa fa-sparkles" aria-hidden="true"></i>
              <strong>Your activity will appear here</strong>
              <span>Share, comment, or contribute to start building your history.</span>
            </td>
          </tr>
        </c:if>
      </tbody>
    </table>
  </div>
</div>
