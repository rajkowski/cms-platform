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
<%@ taglib prefix="url" uri="/WEB-INF/tlds/url-functions.tld" %>
<%@ taglib prefix="text" uri="/WEB-INF/tlds/text-functions.tld" %>
<%@ taglib prefix="category" uri="/WEB-INF/tlds/category-functions.tld" %>
<%@ taglib prefix="item" uri="/WEB-INF/tlds/item-functions.tld" %>
<%@ taglib prefix="user" uri="/WEB-INF/tlds/user-functions.tld" %>
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<jsp:useBean id="collection" class="com.simisinc.platform.domain.model.items.Collection" scope="request"/>
<jsp:useBean id="itemList" class="java.util.ArrayList" scope="request"/>
<jsp:useBean id="category" class="com.simisinc.platform.domain.model.items.Category" scope="request"/>
<jsp:useBean id="recordPaging" class="com.github.rajkowski.database.DataConstraints" scope="request"/>
<jsp:useBean id="tableColumnsList" class="java.util.LinkedHashMap" scope="request"/>
<jsp:useBean id="isSearchResults" class="java.lang.String" scope="request"/>
<jsp:useBean id="title" class="java.lang.String" scope="request"/>
<jsp:useBean id="showPaging" class="java.lang.String" scope="request"/>
<c:if test="${!empty title}">
  <h4><c:if test="${!empty icon}"><i class="fa ${icon}"></i> </c:if><c:out value="${title}" /></h4>
</c:if>
<%@include file="../page_messages.jspf" %>
<c:choose>
  <c:when test="${!empty itemList}">
    <c:if test="${isSearchResults eq 'true'}">
      <p class="search-results subheader">
        <c:choose>
          <c:when test="${recordPaging.totalRecordCount == 0}">
            No search results found
          </c:when>
          <c:when test="${recordPaging.totalRecordCount == 1}">
            Found 1 result
          </c:when>
          <c:when test="${recordPaging.totalRecordCount < 0}">
            Found <fmt:formatNumber value="${itemList.size()}" /> results
          </c:when>
          <c:otherwise>
            Found <fmt:formatNumber value="${recordPaging.totalRecordCount}" /> results
          </c:otherwise>
        </c:choose>
        <%-- Display on one line with the comma correctly placed --%>
        <c:if test="${!empty searchName}">for <strong>&quot;<c:out value="${searchName}" />&quot;</strong></c:if><c:if test="${!empty searchLocation}">
        near <strong>&quot;<c:out value="${searchLocation}" />&quot;</strong></c:if><c:if test="${!empty category && !empty category.name}">
        in <strong>&quot;<c:out value="${category.name}" />&quot;</strong></c:if><c:if test="${!empty searchTags}">
        having tags <strong>&quot;<c:out value="${searchTags}" />&quot;</strong></c:if><c:if test="${itemList.size() < recordPaging.totalRecordCount}">, showing 
          <c:choose>
            <c:when test="${recordPaging.pageNumber gt 1}">
              page ${recordPaging.pageNumber}...
            </c:when>
            <c:otherwise>
              the first ${recordPaging.pageSize}...
            </c:otherwise>
          </c:choose>
        </c:if>
      </p>
    </c:if>
    <table class="stack">
      <thead>
      <tr>
        <c:if test="${userSession.hasRole('admin') || userSession.hasRole('data-manager')}">
          <th>&nbsp;</th>
        </c:if>
        <c:forEach items="${tableColumnsList}" var="tableColumn" varStatus="status">
          <%-- Determine the width by the number of columns, whole values only --%>
          <th width="<fmt:formatNumber type="number" maxFractionDigits="0" minFractionDigits="0" value="${100 / tableColumnsList.size()}"/>%"><c:out value="${tableColumn.value.label}" /></th>
        </c:forEach>
      </tr>
      </thead>
      <tbody>
      <c:forEach items="${itemList}" var="item">
        <tr>
          <c:if test="${userSession.hasRole('admin') || userSession.hasRole('data-manager')}">
            <td translate="no">
              <a href="/edit/<c:out value="${item.uniqueId}" />?returnPage=${returnPage}"><i class="${font:fal()} fa-edit"></i></a>
            </td>
          </c:if>
          <c:forEach items="${tableColumnsList}" var="tableColumn" varStatus="status">
            <c:choose>
              <%-- Image --%>
              <c:when test="${tableColumn.value.name eq 'image'}">
                <td>
                  <c:choose>
                    <c:when test="${!empty item.imageUrl}">
                      <div class="item-image">
                        <img alt="item" src="<c:out value="${item.imageUrl}"/>" />
                      </div>
                    </c:when>
                    <c:when test="${!empty category.headerBgColor && !empty category.headerTextColor}">
                      <c:choose>
                        <c:when test="${!empty category.icon}">
                          <span class="item-icon padding-10 padding-width-10 margin-right-10" style="background-color:<c:out value="${category.headerBgColor}" />;color:<c:out value="${category.headerTextColor}" />">
                            <i class="${font:far()} fa-fw fa-<c:out value="${category.icon}" />"></i>
                          </span>
                        </c:when>
                        <c:otherwise>
                        <span class="item-icon padding-10 padding-width-10 margin-right-10" style="background-color:<c:out value="${category.headerBgColor}" />;color:<c:out value="${category.headerTextColor}" />">
                          <i class="${font:far()} fa-fw"></i>
                        </span>
                        </c:otherwise>
                      </c:choose>
                    </c:when>
                    <c:when test="${!empty collection.icon}">
                      <i class="item-icon ${font:fad()} fa-<c:out value="${collection.icon}" />"></i>
                    </c:when>
                    <c:otherwise>
                      
                    </c:otherwise>
                  </c:choose>
                </td>
              </c:when>
              <%-- Fields --%>
              <c:when test="${tableColumn.value.name eq 'name'}">
                <td>
                  <a href="${ctx}/show/${item.uniqueId}"><c:out value="${text:trim(item.name, trimValue, true)}"/><c:if test="${empty item.approved}"> <span class="label warning">Needs approval</span></c:if></a>
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'uniqueId'}">
                <td>
                  <a href="${ctx}/show/${item.uniqueId}" translate="no"><c:out value="${item.uniqueId}" /></a>
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'category'}">
                <td>
                  <c:if test="${item.categoryId gt -1}">
                    <c:out value="${category:name(item.categoryId)}" />
                  </c:if>
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'summary'}">
                <td>
                  <c:out value="${item.summary}" escapeXml="false" />                  
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'textSummary'}">
                <td>
                  <c:out value="${html:text(item.summary)}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'description'}">
                <td>
                  <c:out value="${item.description}" escapeXml="false" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'textDescription'}">
                <td>
                  <c:out value="${html:text(item.description)}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'keywords'}">
                <td>
                  <c:out value="${item.keywords}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'tags'}">
                <td>
                  <c:out value="${fn:join(item.tags, ', ')}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'geopoint'}">
                <td>
                  <c:if test="${item.geocoded}">
                    <c:out value="${item.latitude}" />, <c:out value="${item.longitude}" />
                  </c:if>
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'latitude'}">
                <td nowrap>
                  <c:out value="${item.latitude}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'longitude'}">
                <td nowrap>
                  <c:out value="${item.longitude}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'location'}">
                <td>
                  <c:out value="${item.location}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'street'}">
                <td>
                  <c:out value="${item.street}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'addressLine2'}">
                <td>
                  <c:out value="${item.addressLine2}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'addressLine3'}">
                <td>
                  <c:out value="${item.addressLine3}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'city'}">
                <td>
                  <c:out value="${item.city}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'state'}">
                <td>
                  <c:out value="${item.state}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'postalCode'}">
                <td>
                  <c:out value="${item.postalCode}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'country'}">
                <td>
                  <c:out value="${item.country}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'county'}">
                <td>
                  <c:out value="${item.county}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'phoneNumber'}">
                <td nowrap>
                  <c:out value="${item.phoneNumber}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'email'}">
                <td>
                  <c:out value="${item.email}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'cost'}">
                <td>
                  <c:out value="${item.cost}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'startDate'}">
                <td>
                  <c:out value="${item.startDate}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'endDate'}">
                <td>
                  <c:out value="${item.endDate}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'expectedDate'}">
                <td>
                  <c:out value="${item.expectedDate}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'expirationDate'}">
                <td>
                  <c:out value="${item.expirationDate}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'url'}">
                <td>
                  <c:if test="${!empty item.url}">
                    <c:choose>
                      <c:when test="${fn:startsWith(item.url, 'http://') || fn:startsWith(item.url, 'https://')}">
                        <a href="${url:encode(item.url)}" target="_blank" rel="nofollow"><c:out value="${text:trim(item.url, 30, true)}"/></a>
                      </c:when>
                      <c:otherwise>
                        <c:out value="${text:trim(item.url, 30, true)}"/>
                      </c:otherwise>
                    </c:choose>
                  </c:if>
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'imageUrl'}">
                <td>
                  <a target="_blank" href="${item.imageUrl}"><c:out value="${item.imageUrl}" /></a>
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'barcode'}">
                <td>
                  <c:out value="${item.barcode}" />
                </td>
              </c:when>
              <c:when test="${tableColumn.value.name eq 'assignedTo'}">
                <td>
                  <c:if test="${item.assignedTo gt 0}">
                    <c:out value="${user:name(item.assignedTo)}" />
                  </c:if>
                </td>
              </c:when>
              <c:when test="${fn:contains(item.customFieldList, tableColumn.value.name)}">
                <td>
                  <c:out value="${item:customFieldValue(item.customFieldList[tableColumn.value.name])}" />
                </td>
              </c:when>
              <c:otherwise>
                <td>
                  --
                </td>
              </c:otherwise>
            </c:choose>
          </c:forEach>
        </tr>
      </c:forEach>
      </tbody>
    </table>
    <%-- Paging Control --%>
    <c:if test="${showPaging eq 'true'}">
      <c:choose>
        <c:when test="${category.id gt 0 || !empty searchName || !empty searchLocation || !empty searchTags}">
          <c:set var="recordPagingParams" scope="request"><c:if test="${category.id gt 0}">&categoryId=${category.id}</c:if><c:if test="${!empty searchName}">&searchName=${url:encodeUri(searchName)}</c:if><c:if test="${!empty searchLocation}">&searchLocation=${url:encodeUri(searchLocation)}</c:if><c:if test="${!empty searchTags}">&searchTags=${url:encodeUri(searchTags)}</c:if></c:set>
        </c:when>
        <c:when test="${!empty searchCriteria}">
          <c:set var="recordPagingParams" scope="request">${searchCriteria.uri}</c:set>
        </c:when>
      </c:choose>
      <c:if test="${itemFilter eq 'modified' || itemFilter eq 'pending'}"><c:set var="recordPagingParams" scope="request">${recordPagingParams}&itemFilter=${itemFilter}</c:set></c:if>
      <%@include file="../paging_control.jspf" %>
    </c:if>
  </c:when>
  <c:when test="${isSearchResults eq 'true'}">
    <p class="search-results subheader">
      No search results found
    </p>
  </c:when>
  <c:otherwise>
    <p class="subheader">
      No <c:out value="${fn:toLowerCase(collection.name)}"/> were found
    </p>
  </c:otherwise>
</c:choose>
