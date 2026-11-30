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
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<jsp:useBean id="item" class="com.simisinc.platform.domain.model.items.Item" scope="request"/>
<jsp:useBean id="title" class="java.lang.String" scope="request"/>
<style>
  .item-version-list table {
    margin-bottom: 0;
  }
  .item-version-list th:last-child,
  .item-version-list td:last-child {
    text-align: right;
    white-space: nowrap;
  }
  .item-version-preview-frame {
    background: #fff;
    border: 1px solid #d9d9d9;
    height: 70vh;
    min-height: 420px;
    width: 100%;
  }
  .item-version-preview-meta {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: .5rem;
    justify-content: space-between;
    margin-bottom: .75rem;
  }
  .item-version-diff-ins {
    background: #e5f5e8;
  }
  .item-version-diff-del {
    background: #fde9e7;
  }
  .item-version-navigation {
    align-items: center;
    display: flex;
    gap: .5rem;
    justify-content: space-between;
    margin-bottom: .75rem;
  }
  .item-version-navigation .button {
    margin: 0;
  }
  @media (max-width: 640px) {
    .item-version-list th:last-child,
    .item-version-list td:last-child {
      text-align: left;
    }
  }
</style>
<c:if test="${!empty title}">
  <h3><c:out value="${title}"/></h3>
</c:if>
<p class="margin-bottom-10">Review the page as it looked in a previous version, compare it with the current page, or restore it.</p>
<div id="itemVersionHistoryList${widgetContext.uniqueId}" class="item-version-list" aria-live="polite">
  <p><i class="fas fa-spinner fa-spin" aria-hidden="true"></i> Loading version history...</p>
</div>

<div class="reveal large" id="itemVersionPreviewReveal${widgetContext.uniqueId}" data-reveal>
  <div class="item-version-preview-meta">
    <div>
      <h3 class="no-gap" id="itemVersionPreviewTitle${widgetContext.uniqueId}">Version preview</h3>
      <p class="subheader no-gap" id="itemVersionPreviewDetails${widgetContext.uniqueId}"></p>
    </div>
    <button type="button" class="button alert hollow no-gap js-restore-preview-version" data-version-id="">Restore this version</button>
  </div>
  <div class="item-version-navigation">
    <button type="button" class="button secondary small js-previous-item-version">
      <i class="fas fa-chevron-left" aria-hidden="true"></i> Previous
    </button>
    <span id="itemVersionPreviewPosition${widgetContext.uniqueId}"></span>
    <button type="button" class="button secondary small js-next-item-version">
      Next <i class="fas fa-chevron-right" aria-hidden="true"></i>
    </button>
  </div>
  <iframe class="item-version-preview-frame" id="itemVersionPreviewFrame${widgetContext.uniqueId}" title="Saved item page preview" sandbox></iframe>
  <button class="close-button" data-close aria-label="Close preview" type="button">
    <span aria-hidden="true">&times;</span>
  </button>
</div>

<div class="reveal large" id="itemVersionCompareReveal${widgetContext.uniqueId}" data-reveal>
  <div class="item-version-preview-meta">
    <div>
      <h3 class="no-gap">Compare with Current</h3>
      <p class="subheader no-gap">Only user-facing fields are shown. The right column is the live page.</p>
    </div>
    <button type="button" class="button alert no-gap js-restore-compare-version" data-version-id="">Restore this version</button>
  </div>
  <div id="itemVersionComparison${widgetContext.uniqueId}" class="table-scroll"></div>
  <button class="close-button" data-close aria-label="Close comparison" type="button">
    <span aria-hidden="true">&times;</span>
  </button>
</div>

<script>
  (function () {
    var widgetId = '${widgetContext.uniqueId}';
    var itemId = '${item.id}';
    var formToken = '${userSession.formToken}';
    var contextPath = '${ctx}';
    var versionsById = {};
    var versionList = [];
    var currentVersion = null;
    var previewIndex = -1;
    var historyUrl = contextPath + '/json/itemVersions?itemId=' + encodeURIComponent(itemId);
    var restoreUrl = contextPath + '/json/itemVersionRestore';
    var fieldDefinitions = [
      ['name', 'Name'],
      ['summary', 'Summary'],
      ['description', 'Description'],
      ['location_name', 'Location'],
      ['street', 'Street'],
      ['address_line_2', 'Address line 2'],
      ['address_line_3', 'Address line 3'],
      ['city', 'City'],
      ['state', 'State'],
      ['postal_code', 'Postal code'],
      ['county', 'County'],
      ['country', 'Country'],
      ['phone_number', 'Phone number'],
      ['email', 'Email'],
      ['url', 'Website'],
      ['image_url', 'Image'],
      ['barcode', 'Item ID'],
      ['cost', 'Price'],
      ['expected_date', 'Expected date'],
      ['start_date', 'Start date'],
      ['end_date', 'End date'],
      ['expiration_date', 'Expiration date'],
      ['tags', 'Tags'],
      ['keywords', 'Keywords']
    ];

    function escapeHtml(input) {
      if (input === null || input === undefined) {
        return '';
      }
      return String(input)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
    }

    function parseVersionData(version) {
      if (!version || !version.versionData) {
        return {};
      }
      try {
        var data = JSON.parse(version.versionData);
        return data && typeof data === 'object' ? data : {};
      } catch (e) {
        return {};
      }
    }

    function formatDate(value) {
      if (!value) {
        return 'Unknown date';
      }
      var date = new Date(value);
      return isNaN(date.getTime()) ? String(value) : date.toLocaleString([], {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      });
    }

    function displayValue(value) {
      if (value === null || value === undefined || value === '') {
        return '<span class="subheader">Not set</span>';
      }
      if (Array.isArray(value)) {
        return value.map(escapeHtml).join(', ');
      }
      if (typeof value === 'object') {
        return '<span class="subheader">Not set</span>';
      }
      return escapeHtml(value);
    }

    function plainValue(value) {
      if (value === null || value === undefined) {
        return '';
      }
      if (Array.isArray(value)) {
        return value.join(', ');
      }
      if (typeof value === 'object') {
        return '';
      }
      return String(value);
    }

    function customFields(data) {
      return Array.isArray(data.field_values) ? data.field_values.filter(function (field) {
        return field && (field.label || field.name) && plainValue(field.value);
      }) : [];
    }

    function userFields(data) {
      var fields = [];
      fieldDefinitions.forEach(function (definition) {
        var value = data[definition[0]];
        if (plainValue(value)) {
          fields.push({
            key: definition[0],
            label: definition[1],
            value: value
          });
        }
      });
      customFields(data).forEach(function (field) {
        fields.push({
          key: 'custom.' + (field.name || field.label),
          label: field.label || field.name,
          value: field.value
        });
      });
      return fields;
    }

    function sanitizeRichHtml(input) {
      var parser = new DOMParser();
      var doc = parser.parseFromString(String(input || ''), 'text/html');
      var allowedTags = {
        A: true, B: true, BLOCKQUOTE: true, BR: true, DIV: true, EM: true, H1: true, H2: true, H3: true,
        H4: true, H5: true, H6: true, HR: true, I: true, LI: true, OL: true, P: true, SPAN: true,
        STRONG: true, TABLE: true, TBODY: true, TD: true, TH: true, THEAD: true, TR: true, U: true, UL: true
      };
      Array.prototype.slice.call(doc.body.querySelectorAll('*')).forEach(function (element) {
        if (!allowedTags[element.tagName]) {
          element.remove();
          return;
        }
        Array.prototype.slice.call(element.attributes).forEach(function (attribute) {
          var allowedLink = element.tagName === 'A' && attribute.name === 'href'
              && /^(https?:|mailto:|tel:|\/)/i.test(attribute.value);
          if (!allowedLink) {
            element.removeAttribute(attribute.name);
          }
        });
        if (element.tagName === 'A') {
          element.setAttribute('target', '_blank');
          element.setAttribute('rel', 'noopener noreferrer');
        }
      });
      return doc.body.innerHTML;
    }

    function previewFieldHtml(label, value, type) {
      var output = displayValue(value);
      if (type === 'url' && value) {
        var href = String(value);
        if (/^https?:\/\//i.test(href) || href.charAt(0) === '/') {
          output = '<a href="' + escapeHtml(href) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(href) + '</a>';
        }
      } else if (type === 'email' && value) {
        output = '<a href="mailto:' + escapeHtml(value) + '">' + escapeHtml(value) + '</a>';
      }
      return '<dt>' + escapeHtml(label) + '</dt><dd>' + output + '</dd>';
    }

    function buildPreviewDocument(version) {
      var data = parseVersionData(version);
      var title = plainValue(data.name) || version.name || 'Untitled item';
      var summary = sanitizeRichHtml(data.summary);
      var description = sanitizeRichHtml(data.description);
      var details = '';
      var detailFields = [
        ['location_name', 'Location'],
        ['street', 'Street'],
        ['address_line_2', 'Address line 2'],
        ['address_line_3', 'Address line 3'],
        ['city', 'City'],
        ['state', 'State'],
        ['postal_code', 'Postal code'],
        ['county', 'County'],
        ['country', 'Country'],
        ['phone_number', 'Phone number'],
        ['email', 'Email', 'email'],
        ['url', 'Website', 'url'],
        ['barcode', 'Item ID'],
        ['cost', 'Price'],
        ['expected_date', 'Expected date'],
        ['start_date', 'Start date'],
        ['end_date', 'End date'],
        ['expiration_date', 'Expiration date']
      ];
      detailFields.forEach(function (field) {
        if (plainValue(data[field[0]])) {
          details += previewFieldHtml(field[1], data[field[0]], field[2]);
        }
      });
      customFields(data).forEach(function (field) {
        details += previewFieldHtml(field.label || field.name, field.value, field.type);
      });
      var tags = Array.isArray(data.tags) ? data.tags : [];
      var imageUrl = plainValue(data.image_url);
      var safeImage = /^https?:\/\/|^\//i.test(imageUrl)
          ? '<img class="item-image" src="' + escapeHtml(imageUrl) + '" alt="">'
          : '';
      return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>' +
          'body{background:#f5f5f5;color:#202124;font-family:Arial,sans-serif;line-height:1.5;margin:0}.page{display:grid;gap:18px;grid-template-columns:minmax(0,2fr) minmax(240px,1fr);margin:0 auto;max-width:1200px;padding:18px}.title{background:#dbb47d;border-radius:5px;box-shadow:0 2px 5px #0002;grid-column:1/-1;padding:18px 20px}.title h1{font-size:26px;font-weight:400;margin:0}.card{background:#fff;border:1px solid #d9d9d9;border-radius:6px;box-shadow:0 1px 4px #0001;padding:18px}.card h2{font-size:20px;margin:0 0 14px}.content{overflow-wrap:anywhere}.content img{height:auto;max-width:100%}.content table{border-collapse:collapse;max-width:100%}.content td,.content th{border:1px solid #ddd;padding:6px}.item-image{display:block;height:auto;margin-bottom:16px;max-width:100%}dl{margin:0}dt{font-weight:bold;margin-top:12px}dt:first-child{margin-top:0}dd{margin:3px 0 0;overflow-wrap:anywhere}.tags span{background:#e9eef5;border-radius:12px;display:inline-block;margin:0 4px 6px 0;padding:3px 9px}a{color:#1264a3}.empty{color:#666;font-style:italic}@media(max-width:720px){.page{grid-template-columns:1fr}.title{grid-column:auto}.title h1{font-size:22px}}</style></head><body>' +
          '<main class="page"><header class="title"><h1>' + escapeHtml(title) + '</h1></header>' +
          '<section><div class="card"><h2>Information</h2><div class="content">' + safeImage + (summary || '<span class="empty">No summary was provided.</span>') + '</div></div>' +
          '<div class="card" style="margin-top:18px"><h2>Details</h2><div class="content">' + (description || '<span class="empty">No description was provided.</span>') + '</div></div></section>' +
          '<aside><div class="card"><h2>Information</h2>' + (details ? '<dl>' + details + '</dl>' : '<span class="empty">No additional information was provided.</span>') + '</div>' +
          (tags.length ? '<div class="card tags" style="margin-top:18px"><h2>Tags</h2>' + tags.map(function (tag) {
            return '<span>' + escapeHtml(tag) + '</span>';
          }).join('') + '</div>' : '') +
          '</aside></main></body></html>';
    }

    function loadVersions() {
      var target = $('#itemVersionHistoryList' + widgetId);
      target.html('<p><i class="fas fa-spinner fa-spin" aria-hidden="true"></i> Loading version history...</p>');
      $.ajax({
        url: historyUrl,
        cache: false,
        dataType: 'json'
      }).done(function (response) {
        var payload = response && response.data !== undefined ? response.data : response;
        currentVersion = payload && payload.current ? payload.current : null;
        versionList = payload && Array.isArray(payload.versions)
            ? payload.versions
            : (Array.isArray(payload) ? payload : []);
        if (!currentVersion) {
          currentVersion = {
            name: 'Current page',
            versionData: '{}'
          };
        }
        versionsById = {};
        var html = '<table class="stack hover"><thead><tr><th scope="col">Version</th><th scope="col">Saved</th><th scope="col">Actions</th></tr></thead><tbody>';
        html += '<tr class="item-version-current"><td><strong>' + escapeHtml(currentVersion.name || 'Untitled item')
            + '</strong><br><span class="success label">Current</span></td><td>'
            + escapeHtml(formatDate(currentVersion.created)) + '<br><small>By '
            + escapeHtml(currentVersion.createdByName || 'Current editor') + '</small></td>'
            + '<td><button type="button" class="button small secondary no-gap js-preview-current-version">'
            + '<i class="fas fa-eye" aria-hidden="true"></i> Review</button></td></tr>';
        versionList.forEach(function (version) {
          versionsById[String(version.versionId)] = version;
          html += '<tr>'
              + '<td><strong>' + escapeHtml(version.name || 'Untitled item') + '</strong></td>'
              + '<td>' + escapeHtml(formatDate(version.created)) + '<br><small>By ' + escapeHtml(version.createdByName || 'Unknown user') + '</small></td>'
              + '<td><button type="button" class="button small secondary no-gap margin-right-5 js-preview-item-version" data-version-id="' + version.versionId + '">'
              + '<i class="fas fa-eye" aria-hidden="true"></i> Review</button>'
              + '<button type="button" class="button small secondary hollow no-gap margin-right-5 js-compare-current-version" data-version-id="' + version.versionId + '">Compare</button>'
              + '<button type="button" class="button small alert hollow no-gap js-restore-item-version" data-version-id="' + version.versionId + '">Restore</button></td></tr>';
        });
        html += '</tbody></table>';
        if (versionList.length === 0) {
          html += '<div class="callout secondary margin-top-15"><strong>No previous versions yet.</strong><p class="no-gap">A version is saved automatically before the item is updated.</p></div>';
        }
        target.html(html);
      }).fail(function (xhr) {
        var message = xhr && xhr.status === 403 ? 'You do not have permission to review this item.' : 'The version history could not be loaded.';
        target.html('<div class="callout alert"><strong>' + escapeHtml(message) + '</strong>'
            + '<p class="no-gap"><button type="button" class="button tiny secondary no-gap js-retry-item-versions">Try again</button></p></div>');
      });
    }

    function reviewVersion(version) {
      if (!version) {
        return;
      }
      var isCurrent = version === currentVersion;
      var details = formatDate(version.created) + ' by ' + (version.createdByName || 'Unknown user');
      $('#itemVersionPreviewTitle' + widgetId).text(parseVersionData(version).name || version.name || 'Version preview');
      $('#itemVersionPreviewDetails' + widgetId).text(details);
      previewIndex = isCurrent ? 0 : versionList.findIndex(function (candidate) {
        return String(candidate.versionId) === String(version.versionId);
      }) + 1;
      var restoreButton = $('#itemVersionPreviewReveal' + widgetId + ' .js-restore-preview-version');
      restoreButton.toggleClass('hide', isCurrent).attr('data-version-id', isCurrent ? '' : String(version.versionId));
      $('#itemVersionPreviewPosition' + widgetId).text(isCurrent
          ? 'Current live page'
          : 'Previous version ' + previewIndex + ' of ' + versionList.length);
      $('#itemVersionPreviewReveal' + widgetId + ' .js-previous-item-version')
          .prop('disabled', previewIndex <= 0);
      $('#itemVersionPreviewReveal' + widgetId + ' .js-next-item-version')
          .prop('disabled', previewIndex >= versionList.length);
      document.getElementById('itemVersionPreviewFrame' + widgetId).srcdoc = buildPreviewDocument(version);
      if (!$('#itemVersionPreviewReveal' + widgetId).hasClass('is-open')) {
        $('#itemVersionPreviewReveal' + widgetId).foundation('open');
      }
    }

    function compareVersionToCurrent(version) {
      if (!version || !currentVersion) {
        return;
      }
      var previousFields = userFields(parseVersionData(version));
      var currentFields = userFields(parseVersionData(currentVersion));
      var allFields = {};
      previousFields.concat(currentFields).forEach(function (field) {
        allFields[field.key] = {label: field.label};
      });
      previousFields.forEach(function (field) {
        allFields[field.key].previous = field.value;
      });
      currentFields.forEach(function (field) {
        allFields[field.key].current = field.value;
      });
      var rows = '';
      Object.keys(allFields).sort(function (a, b) {
        return allFields[a].label.localeCompare(allFields[b].label);
      }).forEach(function (key) {
        var field = allFields[key];
        var previous = plainValue(field.previous);
        var current = plainValue(field.current);
        if (previous !== current) {
          rows += '<tr><th scope="row">' + escapeHtml(field.label) + '</th>'
              + '<td class="item-version-diff-del">' + displayValue(field.previous) + '</td>'
              + '<td class="item-version-diff-ins">' + displayValue(field.current) + '</td></tr>';
        }
      });
      var comparison = $('#itemVersionComparison' + widgetId);
      if (!rows) {
        comparison.html('<div class="callout success"><strong>No user-facing field differences were found.</strong></div>');
      } else {
        comparison.html('<table class="hover stack"><thead><tr><th>Field</th><th>'
            + escapeHtml(formatDate(version.created)) + '</th><th>Current</th></tr></thead><tbody>'
            + rows + '</tbody></table>');
      }
      $('#itemVersionCompareReveal' + widgetId + ' .js-restore-compare-version')
          .attr('data-version-id', String(version.versionId));
      $('#itemVersionCompareReveal' + widgetId).foundation('open');
    }

    function restoreVersion(versionId, trigger) {
      var version = versionsById[String(versionId)];
      if (!version) {
        return;
      }
      var message = 'Restore the version saved ' + formatDate(version.created) + '? '
          + 'The current page will remain in history so it can be restored later.';
      if (!window.confirm(message)) {
        return;
      }
      var buttons = $('.js-restore-item-version, .js-restore-preview-version, .js-restore-compare-version');
      buttons.prop('disabled', true);
      if (trigger) {
        trigger.html('<i class="fas fa-spinner fa-spin" aria-hidden="true"></i> Restoring...');
      }
      $.ajax({
        type: 'POST',
        url: restoreUrl,
        dataType: 'json',
        data: {
          itemId: itemId,
          versionId: versionId,
          token: formToken
        }
      }).done(function () {
        window.location.href = contextPath + '/show/<c:out value="${item.uniqueId}"/>';
      }).fail(function (xhr) {
        var error = xhr && xhr.responseText ? xhr.responseText : 'The version could not be restored.';
        window.alert(error);
        buttons.prop('disabled', false);
        if (trigger) {
          trigger.text('Restore');
        }
      });
    }

    loadVersions();

    $('#itemVersionHistoryList' + widgetId).on('click', '.js-preview-current-version', function () {
      reviewVersion(currentVersion);
    });
    $('#itemVersionHistoryList' + widgetId).on('click', '.js-preview-item-version', function () {
      reviewVersion(versionsById[String($(this).attr('data-version-id'))]);
    });
    $('#itemVersionHistoryList' + widgetId).on('click', '.js-compare-current-version', function () {
      compareVersionToCurrent(versionsById[String($(this).attr('data-version-id'))]);
    });
    $('#itemVersionHistoryList' + widgetId).on('click', '.js-restore-item-version', function () {
      restoreVersion($(this).attr('data-version-id'), $(this));
    });
    $('#itemVersionHistoryList' + widgetId).on('click', '.js-retry-item-versions', loadVersions);
    $('#itemVersionPreviewReveal' + widgetId).on('click', '.js-restore-preview-version', function () {
      restoreVersion($(this).attr('data-version-id'), $(this));
    });
    $('#itemVersionCompareReveal' + widgetId).on('click', '.js-restore-compare-version', function () {
      restoreVersion($(this).attr('data-version-id'), $(this));
    });
    $('#itemVersionPreviewReveal' + widgetId).on('click', '.js-previous-item-version', function () {
      if (previewIndex === 1) {
        reviewVersion(currentVersion);
      } else if (previewIndex > 1) {
        reviewVersion(versionList[previewIndex - 2]);
      }
    });
    $('#itemVersionPreviewReveal' + widgetId).on('click', '.js-next-item-version', function () {
      if (previewIndex === 0) {
        reviewVersion(versionList[0]);
      } else if (previewIndex < versionList.length) {
        reviewVersion(versionList[previewIndex]);
      }
    });
  })();
</script>
