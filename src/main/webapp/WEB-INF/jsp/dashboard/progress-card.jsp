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
<%@ taglib prefix="fmt" uri="http://java.sun.com/jsp/jstl/fmt" %>
<%@ taglib prefix="js" uri="/WEB-INF/tlds/javascript-escape.tld" %>
<%@ taglib prefix="web" uri="/WEB-INF/tlds/web.tld" %>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<jsp:useBean id="progressCard" class="com.simisinc.platform.domain.model.dashboard.ProgressCard" scope="request"/>
<jsp:useBean id="textColor" class="java.lang.String" scope="request"/>
<jsp:useBean id="subheaderColor" class="java.lang.String" scope="request"/>
<jsp:useBean id="progressColor" class="java.lang.String" scope="request"/>
<jsp:useBean id="remainderColor" class="java.lang.String" scope="request"/>
<c:if test="${!empty title}">
  <h4><c:if test="${!empty icon}"><i class="fa ${icon}"></i> </c:if><c:out value="${title}"/></h4>
</c:if>
<%@include file="../page_messages.jspf" %>
<web:script package="chartjs" file="chart.umd.js" />
<style>
  .progress-card-horizontal {
    container-type: inline-size;
    min-width: 0;
    width: 100%;
  }
  .progress-card-horizontal-layout {
    display: flex;
    align-items: center;
    gap: clamp(0.75rem, 4cqi, 1.5rem);
    min-width: 0;
  }
  .progress-card-chart {
    position: relative;
    flex: 0 0 auto;
    width: clamp(6.5rem, 30cqi, 12rem);
    max-width: 100%;
    aspect-ratio: 1;
  }
  .progress-card-chart canvas {
    display: block;
    width: 100% !important;
    height: 100% !important;
  }
  .chart-overlay-text {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    margin: 0;
    padding: 0;
    font-size: clamp(1rem, 6cqi, 2.75rem);
    font-weight: bold;
    line-height: 1;
    text-align: center;
  }
  .chart-overlay-text.chart-${widgetContext.uniqueId} {
    color: <c:out value="${textColor}" />;
  }
  .chart-header-text.chart-${widgetContext.uniqueId} {
    font-size: clamp(1.125rem, 5cqi, 1.5rem);
    font-weight: bold;
    line-height: 1.2;
  }
  .chart-subheader-text.chart-${widgetContext.uniqueId} {
    color: <c:out value="${subheaderColor}" />;
  }
  .progress-card-content {
    flex: 1 1 auto;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .progress-card-link {
    flex: 0 0 auto;
  }
  @container (max-width: 18rem) {
    .progress-card-horizontal-layout {
      flex-direction: column;
      gap: 0.75rem;
      text-align: center;
    }
    .progress-card-chart {
      width: min(10rem, 100%);
    }
    .progress-card-link {
      align-self: flex-end;
    }
  }
</style>
<div class="progress-card-horizontal">
  <div class="progress-card-horizontal-layout">
    <div class="progress-card-chart">
      <canvas id="myChart-${widgetContext.uniqueId}"></canvas>
      <c:if test="${progressCard.maxValue > 0}">
        <p id="text${widgetContext.uniqueId}" class="chart-overlay-text chart-${widgetContext.uniqueId}">${progressCard.percentComplete}</p>
      </c:if>
    </div>
    <div class="progress-card-content">
      <c:if test="${!empty progressCard.label}">
        <p class="chart-subheader-text chart-${widgetContext.uniqueId} no-gap"><c:out value="${progressCard.label}" /></p>
      </c:if>
      <c:if test="${!empty progressCard.value}">
        <p class="chart-header-text chart-${widgetContext.uniqueId} no-gap"><c:out value="${progressCard.value}" /></p>
      </c:if>
      <p class="chart-subheader-text chart-${widgetContext.uniqueId} no-gap"><c:out value="${progressCard.maxLabel}" /></p>
      <p class="chart-header-text chart-${widgetContext.uniqueId} no-gap">${progressCard.progress}/${progressCard.maxValue}</p>
    </div>
    <c:if test="${!empty progressCard.link}">
      <div class="progress-card-link">
        <a href="<c:out value="${progressCard.link}" />"><i class="fa fa-2x fa-chevron-right"></i></a>
      </div>
    </c:if>
  </div>
</div>
<script>
  const data${widgetContext.uniqueId} = {
    datasets: [
      {
        data: [${progressCard.progress}, ${progressCard.difference}],
        backgroundColor: [
          '<c:out value="${progressColor}" />',
          '<c:out value="${remainderColor}" />'
        ]
      }
    ]
  };
  let chartContext${widgetContext.uniqueId} = document.getElementById("myChart-${widgetContext.uniqueId}").getContext('2d');
  let myChart${widgetContext.uniqueId} = new Chart(chartContext${widgetContext.uniqueId}, {
    type: "doughnut",
    data: data${widgetContext.uniqueId},
    options: {
      responsive: true,
      maintainAspectRatio: false,
      events: []
    }
  });
</script>