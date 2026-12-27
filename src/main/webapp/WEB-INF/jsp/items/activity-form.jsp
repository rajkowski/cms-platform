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
<%@ taglib prefix="item" uri="/WEB-INF/tlds/item-functions.tld" %>
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<jsp:useBean id="recordPaging" class="com.github.rajkowski.database.DataConstraints" scope="request"/>
<jsp:useBean id="activity" class="com.simisinc.platform.domain.model.items.Activity" scope="request"/>
<jsp:useBean id="item" class="com.simisinc.platform.domain.model.items.Item" scope="request"/>
<form id="item-chat-form${widgetContext.uniqueId}" class="item-chat-form" method="post">
  <%-- Required by controller --%>
  <input type="hidden" name="widget" value="${widgetContext.uniqueId}"/>
  <input type="hidden" name="token" value="${userSession.formToken}"/>
  <%-- Form values --%>
  <input type="hidden" name="id" value="${activity.id}"/>
  <c:if test="${!empty returnPage}">
    <input type="hidden" name="returnPage" value="<c:out value="${returnPage}"/>"/>
  </c:if>
  <c:if test="${!empty title}">
    <h4><c:if test="${!empty icon}"><i class="fa ${icon}"></i> </c:if><c:out value="${title}"/></h4>
  </c:if>
  <%@include file="../page_messages.jspf" %>
  <%-- <label for="item-chat-message${widgetContext.uniqueId}" class="item-chat-composer-label">Message participants</label> --%>
  <div class="item-chat-composer-box">
    <textarea id="item-chat-message${widgetContext.uniqueId}" name="messageText" rows="2" maxlength="10000"
        placeholder="Share a message with everyone following this item..."
        required aria-describedby="item-chat-composer-hint${widgetContext.uniqueId}"><c:out value="${activity.messageText}"/></textarea>
    <button type="submit" class="button item-chat-send" aria-label="Send message">
      <span>Send</span>
      <i class="fa fa-paper-plane" aria-hidden="true"></i>
    </button>
  </div>
  <p id="item-chat-composer-hint${widgetContext.uniqueId}" class="item-chat-composer-hint">
    <span><i class="fa fa-users" aria-hidden="true"></i> Visible to participants</span>
    <span class="show-for-medium">Enter to send &middot; Shift+Enter for a new line</span>
  </p>
  <p id="item-chat-form-error${widgetContext.uniqueId}" class="item-chat-form-error" role="alert" hidden></p>
</form>
<script>
  (function () {
    var form = document.getElementById("item-chat-form${widgetContext.uniqueId}");
    var message = document.getElementById("item-chat-message${widgetContext.uniqueId}");
    var submitButton = form.querySelector('button[type="submit"]');
    var formError = document.getElementById("item-chat-form-error${widgetContext.uniqueId}");

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!message.value.trim() || submitButton.disabled) {
        return;
      }
      submitButton.disabled = true;
      form.classList.add("item-chat-form-sending");
      formError.hidden = true;
      fetch(form.action || window.location.href, {
        method: "POST",
        body: new URLSearchParams(new FormData(form)),
        headers: {
          "X-Requested-With": "XMLHttpRequest"
        }
      }).then(function (response) {
        if (!response.ok) {
          throw new Error("The message could not be sent.");
        }
        return response.text();
      }).then(function () {
        message.value = "";
        message.style.height = "auto";
        document.dispatchEvent(new CustomEvent("item-chat:refresh"));
        message.focus();
      }).catch(function (error) {
        formError.textContent = error.message || "The message could not be sent. Please try again.";
        formError.hidden = false;
      }).finally(function () {
        submitButton.disabled = false;
        form.classList.remove("item-chat-form-sending");
      });
    });

    message.addEventListener("keydown", function (event) {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        if (message.value.trim() && !form.querySelector('button[type="submit"]').disabled) {
          form.requestSubmit();
        }
      }
    });
    message.addEventListener("input", function () {
      message.style.height = "auto";
      message.style.height = Math.min(message.scrollHeight, 180) + "px";
    });
  })();
</script>
