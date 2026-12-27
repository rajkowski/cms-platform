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
<%@ taglib prefix="date" uri="/WEB-INF/tlds/date-functions.tld" %>
<%@ taglib prefix="user" uri="/WEB-INF/tlds/user-functions.tld" %>
<%@ taglib prefix="js" uri="/WEB-INF/tlds/javascript-escape.tld" %>
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<jsp:useBean id="recordPaging" class="com.github.rajkowski.database.DataConstraints" scope="request"/>
<jsp:useBean id="item" class="com.simisinc.platform.domain.model.items.Item" scope="request"/>
<jsp:useBean id="activityList" class="java.util.ArrayList" scope="request"/>
<section class="item-chat-panel" aria-labelledby="item-chat-title${widgetContext.uniqueId}">
  <header class="item-chat-panel-header">
    <div>
      <%-- <span class="item-chat-panel-kicker">Discussion</span> --%>
      <h2 id="item-chat-title${widgetContext.uniqueId}" class="platform-activity-title">
        <c:if test="${!empty icon}"><i class="fa ${icon}" aria-hidden="true"></i> </c:if>
        <c:choose>
          <c:when test="${!empty title}"><c:out value="${title}"/></c:when>
          <c:otherwise>Conversation</c:otherwise>
        </c:choose>
      </h2>
      <%-- <a class="item-chat-back" href="${ctx}/show/${item.uniqueId}">
        <i class="fa fa-arrow-left" aria-hidden="true"></i> Back to item
      </a> --%>
    </div>
    <div class="item-chat-live-controls">
      <span id="item-chat-status${widgetContext.uniqueId}" class="item-chat-live-status" role="status" aria-live="polite">
        <span class="item-chat-status-dot" aria-hidden="true"></span> Live
      </span>
      <button id="item-chat-alerts${widgetContext.uniqueId}" class="button tiny secondary hollow item-chat-alerts" type="button" hidden>
        <i class="fa fa-bell" aria-hidden="true"></i>
        Enable alerts
      </button>
    </div>
  </header>
  <%@include file="../page_messages.jspf" %>
  <div id="platform-activity-list${widgetContext.uniqueId}" class="platform-scrollable-view item-chat-message-scroll">
    <c:if test="${empty activityList}">
      <div id="no-messages-found" class="item-chat-empty-state">
        <span class="item-chat-empty-icon" aria-hidden="true"><i class="fa fa-comments"></i></span>
        <h3>Start the conversation</h3>
        <p>Ask a question, share an update, or leave a useful note for the people following this item.</p>
      </div>
    </c:if>
    <c:set var="lastDate" scope="request" value="---"/>
    <ul id="platform-activity-ul${widgetContext.uniqueId}" class="no-bullet item-chat-messages">
      <c:if test="${!empty activityList && recordPaging.totalRecordCount ne activityList.size()}">
        <li id="moreRecords" class="item-chat-history-note">
          <span><i class="fa fa-clock" aria-hidden="true"></i>
            <c:choose>
              <c:when test="${recordPaging.totalRecordCount - activityList.size() == 1}">
                1 older activity
              </c:when>
              <c:otherwise>
                ${recordPaging.totalRecordCount - activityList.size()} older activities
              </c:otherwise>
            </c:choose>
          </span>
        </li>
      </c:if>
      <c:forEach items="${activityList}" var="activity">
        <c:if test="${lastDate ne date:formatMonthDayYear(activity.created)}">
          <li class="platform-activity-date item-chat-date-separator">
            <span><c:out value="${date:formatMonthDayYear(activity.created)}"/></span>
          </li>
        </c:if>
        <c:set var="lastDate" scope="request" value="${date:formatMonthDayYear(activity.created)}"/>
        <li class="item-chat-message<c:if test="${activity.activityType ne 'CHAT'}"> item-chat-system-message</c:if>">
          <div class="platform-activity-image item-chat-avatar" aria-hidden="true">
            <i class="fa <c:choose><c:when test="${activity.activityType eq 'CHAT'}">fa-user</c:when><c:otherwise>fa-bolt</c:otherwise></c:choose>"></i>
          </div>
          <article class="platform-activity-content item-chat-message-card">
            <header class="item-chat-message-meta">
              <c:choose>
                <c:when test="${activity.createdBy gt 0}">
                  <span class="platform-activity-content-name"><c:out value="${user:name(activity.createdBy)}"/></span>
                </c:when>
                <c:when test="${!empty activity.source}">
                  <span class="platform-activity-content-name"><c:out value="${activity.source}"/></span>
                  <span class="item-chat-app-badge">App</span>
                </c:when>
              </c:choose>
              <time class="platform-activity-content-date">${date:formatTime(activity.created)}</time>
            </header>
            <div class="item-chat-message-body<c:if test="${activity.activityType ne 'CHAT'}"> platform-activity-content-other</c:if>">
              ${activity.messageHtml}
            </div>
          </article>
        </li>
      </c:forEach>
    </ul>
  </div>
  <button id="item-chat-new-messages${widgetContext.uniqueId}" class="button small item-chat-new-messages" type="button" hidden>
    <i class="fa fa-arrow-down" aria-hidden="true"></i> New messages
  </button>
</section>
<script>
  (function () {
    var stream = document.getElementById("platform-activity-list${widgetContext.uniqueId}");
    var messageList = document.getElementById("platform-activity-ul${widgetContext.uniqueId}");
    var status = document.getElementById("item-chat-status${widgetContext.uniqueId}");
    var alertsButton = document.getElementById("item-chat-alerts${widgetContext.uniqueId}");
    var newMessagesButton = document.getElementById("item-chat-new-messages${widgetContext.uniqueId}");
    var minTimestamp = ${minTimestamp};
    var activityDate = '${activityDate}';
    var unreadCount = 0;
    var polling = false;
    var pollTimer = null;
    var suppressNotificationsUntil = 0;

    function resizeStream() {
      var streamRect = stream.getBoundingClientRect();
      var chatMain = stream.closest(".item-chat-main");
      var composer = chatMain ? chatMain.querySelector(".item-chat-composer") : null;
      var composerHeight = composer ? composer.getBoundingClientRect().height : 0;
      var availableHeight = window.innerHeight - streamRect.top - composerHeight - 24;
      stream.style.height = Math.max(140, availableHeight) + "px";
    }

    function isNearBottom() {
      return stream.scrollHeight - stream.scrollTop - stream.clientHeight < 96;
    }

    function scrollToBottom(smooth) {
      stream.scrollTo({
        top: stream.scrollHeight,
        behavior: smooth ? "smooth" : "auto"
      });
      unreadCount = 0;
      newMessagesButton.hidden = true;
    }

    function setStatus(label, connected) {
      status.classList.toggle("item-chat-status-offline", !connected);
      status.innerHTML = "<span class=\"item-chat-status-dot\" aria-hidden=\"true\"></span> " + label;
    }

    function escapeText(value) {
      var element = document.createElement("span");
      element.textContent = value || "";
      return element.innerHTML;
    }

    function addDateSeparator(date) {
      var dateItem = document.createElement("li");
      dateItem.className = "platform-activity-date item-chat-date-separator";
      dateItem.innerHTML = "<span>" + escapeText(date) + "</span>";
      messageList.appendChild(dateItem);
      activityDate = date;
    }

    function addMessage(activity) {
      var isChat = activity.type === "CHAT";
      var item = document.createElement("li");
      item.className = "item-chat-message" + (isChat ? "" : " item-chat-system-message");
      item.innerHTML =
        "<div class=\"platform-activity-image item-chat-avatar\" aria-hidden=\"true\">" +
          "<i class=\"fa " + (isChat ? "fa-user" : "fa-bolt") + "\"></i>" +
        "</div>" +
        "<article class=\"platform-activity-content item-chat-message-card\">" +
          "<header class=\"item-chat-message-meta\">" +
            (activity.user ? "<span class=\"platform-activity-content-name\">" + escapeText(activity.user) + "</span> " : "") +
            (activity.source ? "<span class=\"platform-activity-content-name\">" + escapeText(activity.source) + "</span> " +
              "<span class=\"item-chat-app-badge\">App</span> " : "") +
            "<time class=\"platform-activity-content-date\">" + escapeText(activity.time) + "</time>" +
          "</header>" +
          "<div class=\"item-chat-message-body" + (isChat ? "" : " platform-activity-content-other") + "\">" +
            (activity.messageHtml || "") +
          "</div>" +
        "</article>";
      messageList.appendChild(item);
    }

    function notify(text) {
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification('${js:escape(item.name)}', {
          body: text,
          icon: '${systemPropertyMap['system.www.context']}/images/apple-touch-icon.png'
        });
      }
    }

    function schedulePoll(delay) {
      clearTimeout(pollTimer);
      pollTimer = setTimeout(poll, delay);
    }

    function poll() {
      if (polling || document.visibilityState === "hidden") {
        schedulePoll(5000);
        return;
      }
      polling = true;
      var wasAtBottom = isNearBottom();
      $.ajax({
        url: "${ctx}/json/activityList?itemId=${item.id}&minTimestamp=" + minTimestamp,
        type: "GET",
        dataType: "json",
        timeout: 4000,
        success: function (data) {
          setStatus("Live", true);
          if (data.minTimestamp) {
            minTimestamp = data.minTimestamp;
          }
          if (!data.activityList || data.activityList.length === 0) {
            return;
          }
          var emptyState = document.getElementById("no-messages-found");
          if (emptyState) {
            emptyState.remove();
          }
          data.activityList.forEach(function (activity) {
            if (activity.date !== activityDate) {
              addDateSeparator(activity.date);
            }
            addMessage(activity);
          });
          if (wasAtBottom) {
            scrollToBottom(true);
          } else {
            unreadCount += data.activityList.length;
            newMessagesButton.innerHTML = "<i class=\"fa fa-arrow-down\" aria-hidden=\"true\"></i> " +
              unreadCount + (unreadCount === 1 ? " new message" : " new messages");
            newMessagesButton.hidden = false;
          }
          if (Date.now() >= suppressNotificationsUntil) {
            notify(data.activityList.length === 1 ? "A new message arrived" : data.activityList.length + " new messages arrived");
          }
        },
        error: function () {
          setStatus("Reconnecting", false);
        },
        complete: function () {
          polling = false;
          schedulePoll(5000);
        }
      });
    }

    document.addEventListener("item-chat:refresh", function () {
      suppressNotificationsUntil = Date.now() + 10000;
      poll();
    });

    newMessagesButton.addEventListener("click", function () {
      scrollToBottom(true);
    });

    if ("Notification" in window && Notification.permission === "default") {
      alertsButton.hidden = false;
      alertsButton.addEventListener("click", function () {
        Notification.requestPermission().then(function (permission) {
          alertsButton.hidden = permission !== "default";
          if (permission === "granted") {
            notify("Alerts enabled for this conversation");
          }
        });
      });
    }

    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible" && isNearBottom()) {
        scrollToBottom(false);
      }
    });

    scrollToBottom(false);
    window.addEventListener("resize", resizeStream);
    document.addEventListener("DOMContentLoaded", function () {
      resizeStream();
      scrollToBottom(false);
    });
    window.addEventListener("load", function () {
      resizeStream();
      scrollToBottom(false);
    });
    schedulePoll(5000);
  })();
</script>