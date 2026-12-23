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
<%@ page import="static com.zeroio.platform.ApplicationInfo.VERSION" %>
<%@ taglib prefix="c" uri="http://java.sun.com/jsp/jstl/core" %>
<%@ taglib prefix="fn" uri="http://java.sun.com/jsp/jstl/functions" %>
<%@ taglib prefix="fmt" uri="http://java.sun.com/jsp/jstl/fmt" %>
<%@ taglib prefix="font" uri="/WEB-INF/tlds/font-functions.tld" %>
<%@ taglib prefix="g" uri="http://granule.com/tags" %>
<%@ taglib prefix="html" uri="/WEB-INF/tlds/html-functions.tld" %>
<%@ taglib prefix="web" uri="/WEB-INF/tlds/web.tld" %>
<jsp:useBean id="userSession" class="com.simisinc.platform.presentation.controller.UserSession" scope="session"/>
<jsp:useBean id="widgetContext" class="com.simisinc.platform.presentation.controller.WidgetContext" scope="request"/>
<jsp:useBean id="blog" class="com.simisinc.platform.domain.model.cms.Blog" scope="request"/>
<jsp:useBean id="blogPost" class="com.simisinc.platform.domain.model.cms.BlogPost" scope="request"/>
<g:compress>
  <link rel="stylesheet" type="text/css" href="${ctx}/css/platform-editor.css" />
</g:compress>
<web:script package="hugerte" file="hugerte.min.js" />
<script>
  hugerte.init({
    selector: '.html-field',
    branding: false,
    width: '100%',
    height: '100%',
    menubar: false,
    relative_urls: false,
    convert_urls: true,
    convert_unsafe_embeds: true,
    sandbox_iframes: true,
    content_css: [
      '${ctx}/css/${font:fontawesome()}/css/all.min.css',
      '${ctx}/css/${font:fontawesome()}/css/v4-shims.min.css',
      '${ctx}/css/platform.css?v=${VERSION}'
      <c:if test="${!empty includeGlobalStylesheet}">,'${ctx}/css/custom/stylesheet.css?v=${includeGlobalStylesheetLastModified}'</c:if>
      <c:if test="${!empty includeStylesheet}">,'${ctx}/css/custom/stylesheet${includeStylesheet}.css?v=${includeStylesheetLastModified}'</c:if>
    ],
    content_style: "body.platform-content { overflow: auto !important; }",
    body_class: 'web-content platform-content',
    noneditable_class: 'mceNonEditable',
    browser_spellcheck: true,
    plugins: 'advlist autolink lists link image charmap preview anchor searchreplace visualblocks code insertdatetime media table wordcount',
    toolbar: 
      [
        'link image media diagram table fontawesome | notesMenu | visualblocks  code',
        'blocks | bold italic backcolor | alignleft aligncenter alignright alignjustify | bullist numlist outdent indent | hr | anchor | removeformat | undo redo'
      ],
    toolbar_mode: 'wrap',
    // toolbar: 'link image media table | undo redo | blocks | bold italic backcolor | bullist numlist outdent indent hr | removeformat | visualblocks code',
    external_plugins: {
        // "contentblock": "${ctx}/javascript/tinymce-plugins/contentblock/plugin.js?v=${VERSION}",
        "fontawesome": "${ctx}/javascript/tinymce-plugins/fontawesome/plugin.js?v=${VERSION}",
        "diagram": "${ctx}/javascript/tinymce-plugins/diagram/plugin.js?v=${VERSION}",
        // "cards": "${ctx}/javascript/tinymce-plugins/cards/plugin.js?v=${VERSION}",
        "notes": "${ctx}/javascript/tinymce-plugins/notes/plugin.js?v=${VERSION}",
        // "panels": "${ctx}/javascript/tinymce-plugins/panels/plugin.js?v=${VERSION}",
        // "templates": "${ctx}/javascript/tinymce-plugins/templates/plugin.js?v=${VERSION}"
        // "imageversion": "${ctx}/javascript/tinymce-plugins/imageversion/plugin.js?v=${VERSION}"
    },
    image_class_list: [
      {title: 'None', value: ''},
      {title: 'Image Left/Wrap Text Right', value: 'image-left'},
      {title: 'Image Right/Wrap Text left', value: 'image-right'},
      {title: 'Image Center On Line', value: 'image-center'}
    ],
    link_class_list: [
      {title: 'None', value: ''},
      {title: 'Button', value: 'button'},
      {title: 'Button Primary', value: 'button primary'},
      {title: 'Button Primary Radius', value: 'button primary radius'},
      {title: 'Button Primary Round', value: 'button primary round'},
      {title: 'Button Secondary', value: 'button secondary'},
      {title: 'Button Secondary Radius', value: 'button secondary radius'},
      {title: 'Button Secondary Round', value: 'button secondary round'},
      {title: 'Button Box', value: 'button box'},
      {title: 'Button Box Radius', value: 'button box radius'},
      {title: 'Button Box Round', value: 'button box round'},
      {title: 'Call to Action', value: 'button call-to-action'}
    ],
    extended_valid_elements: 'span[*]',
    file_picker_types: 'file image media',
    // link_default_target: '_blank',
    file_picker_callback: function (callback, value, meta) {
        FileBrowser(value, meta.filetype, function (fileUrl) {
            callback(fileUrl);
        });
    },
    images_upload_url: '${ctx}/image-upload?widget=imageUpload1&token=${userSession.formToken}',
    paste_data_images: true,
    automatic_uploads: true
  });

  function FileBrowser(value, type, callback) {
    // type will be: file, image, media
    var cmsType = 'image';
    if (type === 'media') {
      cmsType = 'video';
    } else if (type === 'file') {
      cmsType = 'file';
    }
    var cmsURL = '${ctx}/' + cmsType + '-browser';
    const instanceApi = hugerte.activeEditor.windowManager.openUrl({
        title: 'Browser',
        url: cmsURL,
        width: 850,
        height: 650,
        onMessage: function(dialogApi, details) {
            callback(details.content);
            instanceApi.close();
        }
    });
    return false;
  }
  
  <%-- Handle banner image uploads --%>
  function SavePhoto(e) {
    var file = e.files[0]; // similar to: document.getElementById("file").files[0]
    var formData = new FormData();
    formData.append("file", file);
    var xhr = new XMLHttpRequest();
    xhr.onreadystatechange = function() {
      if (this.readyState === 4) {
        if (this.status === 200) {
          var fileData = JSON.parse(this.responseText);
          var imageInput = document.getElementById("imageUrl");
          imageInput.value = fileData.location;
          imageInput.dispatchEvent(new imageInput.ownerDocument.defaultView.Event("input", { bubbles: true }));
          document.getElementById("imageUrlPreview").src = fileData.location;
        } else {
          document.getElementById("imageFile").value = "";
          alert('There was an error with the file. Make sure to use a .jpg or .png');
        }
      }
    };
    xhr.open("POST", '${ctx}/image-upload?widget=imageUpload1&token=${userSession.formToken}');
    xhr.send(formData);
  }
</script>
<form method="post" class="platform-blog-composer">
  <%-- Required by controller --%>
  <input type="hidden" name="widget" value="${widgetContext.uniqueId}" />
  <input type="hidden" name="token" value="${userSession.formToken}" />
  <%-- Form values --%>
  <input type="hidden" name="id" value="${blogPost.id}"/>
  <input type="hidden" name="blogId" value="${blog.id}"/>
  <c:if test="${!empty returnPage}">
    <input type="hidden" name="returnPage" value="<c:out value="${returnPage}"/>"/>
  </c:if>
  <header class="platform-blog-composer-header">
    <div>
      <ul class="breadcrumbs">
        <li><a href="${ctx}/${blog.uniqueId}"><c:out value="${blog.name}"/></a></li>
        <li><c:out value="${empty blogPost.uniqueId ? 'New post' : blogPost.title}"/></li>
      </ul>
      <c:choose>
        <c:when test="${!empty title}">
          <h1><c:if test="${!empty icon}"><i class="fa ${icon}" aria-hidden="true"></i> </c:if><c:out value="${title}"/></h1>
        </c:when>
        <c:otherwise>
          <h1><c:out value="${empty blogPost.id || blogPost.id == -1 ? 'Create a post' : 'Edit post'}"/></h1>
        </c:otherwise>
      </c:choose>
    </div>
    <div class="platform-blog-composer-actions">
      <c:if test="${!empty returnPage}">
        <a href="${returnPage}" class="button radius secondary hollow">Cancel</a>
      </c:if>
      <button type="submit" class="button radius success"><i class="fa fa-check" aria-hidden="true"></i> Save post</button>
    </div>
  </header>
  <%@include file="../page_messages.jspf" %>
  <div class="platform-blog-composer-layout">
    <main class="platform-blog-composer-main">
      <div class="platform-blog-composer-title">
        <label for="blogPostTitle" class="show-for-sr">Post title</label>
        <input id="blogPostTitle" type="text" placeholder="Post title" name="title" value="${html:toHtml(blogPost.title)}" maxlength="255" required>
      </div>
      <label for="blogPostBody" class="show-for-sr">Post content</label>
      <textarea id="blogPostBody" name="body" class="html-field"><c:out value="${blogPost.body}"/></textarea>
    </main>
    <aside class="platform-blog-composer-sidebar" aria-label="Post settings">
      <section class="platform-blog-composer-card">
        <div class="platform-blog-composer-card-heading">
          <i class="fa fa-globe" aria-hidden="true"></i>
          <h2>Publishing</h2>
        </div>
        <label class="platform-blog-publish-toggle" for="enabled">
          <span>
            <strong>Published</strong>
            <small>Make this post visible on the site</small>
          </span>
          <input id="enabled" type="checkbox" name="enabled" value="true" <c:if test="${blogPost.id == -1 || !empty blogPost.published}">checked</c:if>/>
        </label>
        <label>Display from
          <div class="input-group">
            <span class="input-group-label"><i class="fa fa-calendar" aria-hidden="true"></i></span>
            <input class="input-group-field" type="text" placeholder="Publish immediately" id="startDate" name="startDate" value="<fmt:formatDate pattern="MM-dd-yyyy HH:mm" value="${blogPost.startDate}" />">
          </div>
        </label>
        <label>Hide on
          <div class="input-group">
            <span class="input-group-label"><i class="fa fa-calendar" aria-hidden="true"></i></span>
            <input class="input-group-field" type="text" placeholder="Never" id="endDate" name="endDate" value="<fmt:formatDate pattern="MM-dd-yyyy HH:mm" value="${blogPost.endDate}" />">
          </div>
        </label>
      </section>
      <section class="platform-blog-composer-card">
        <div class="platform-blog-composer-card-heading">
          <i class="fa fa-tags" aria-hidden="true"></i>
          <h2>Tags</h2>
        </div>
        <p class="platform-blog-composer-help">Press Enter, comma, or Tab to add a tag.</p>
        <input type="hidden" class="blog-tags-value" name="tags" value="<c:out value='${fn:join(blogPost.tagsList, ",")}'/>"/>
        <div class="platform-blog-tag-input" role="group" aria-label="Post tags">
          <div class="platform-blog-tag-chips"></div>
          <input type="text" class="platform-blog-tag-entry" placeholder="Add a tag..." autocomplete="off" aria-label="Add a tag"/>
          <div class="platform-blog-tag-options" role="listbox" hidden></div>
        </div>
      </section>
      <section class="platform-blog-composer-card">
        <div class="platform-blog-composer-card-heading">
          <i class="fa fa-image" aria-hidden="true"></i>
          <h2>Featured image</h2>
        </div>
        <div class="platform-blog-image-preview${empty blogPost.imageUrl ? ' is-empty' : ''}">
          <img id="imageUrlPreview" alt="Featured image preview" src="<c:out value="${blogPost.imageUrl}"/>"/>
          <span><i class="fa fa-image" aria-hidden="true"></i> Choose an image</span>
        </div>
        <input type="text" placeholder="Image URL" id="imageUrl" name="imageUrl" value="<c:out value="${blogPost.imageUrl}"/>">
        <div class="platform-blog-image-actions">
          <label for="imageFile" class="button small secondary hollow"><i class="fa fa-upload" aria-hidden="true"></i> Upload</label>
          <button class="button small secondary hollow" type="button" data-open="imageBrowserReveal"><i class="fa fa-folder-open" aria-hidden="true"></i> Browse</button>
        </div>
        <input type="file" id="imageFile" class="show-for-sr" accept="image/jpeg,image/png,image/gif,image/webp" onchange="SavePhoto(this)">
      </section>
      <section class="platform-blog-composer-card">
        <div class="platform-blog-composer-card-heading">
          <i class="fa fa-search" aria-hidden="true"></i>
          <h2>Search &amp; preview</h2>
        </div>
        <label>Summary
          <textarea name="summary" rows="4" maxlength="1000" placeholder="A short introduction shown in post lists and search results."><c:out value="${blogPost.summary}"/></textarea>
        </label>
        <label>SEO keywords
          <input type="text" placeholder="Optional, comma-separated keywords" name="keywords" value="<c:out value="${blogPost.keywords}"/>">
        </label>
      </section>
    </aside>
  </div>
</form>
<div class="reveal large" id="imageBrowserReveal" data-reveal data-animation-in="slide-in-down fast">
  <h3>Loading...</h3>
</div>
<script>
  $(function () {
    var desktopLayout = window.matchMedia('(min-width: 64em)');
    var resizeComposer = function () {
      var composer = document.querySelector('.platform-blog-composer');
      if (!composer) {
        return;
      }
      document.body.classList.toggle('platform-blog-composer-active', desktopLayout.matches);
      if (!desktopLayout.matches) {
        composer.style.removeProperty('--platform-blog-composer-height');
        return;
      }
      var footer = document.getElementById('platform-footer');
      var footerHeight = footer ? footer.getBoundingClientRect().height : 0;
      var composerTop = composer.getBoundingClientRect().top + window.pageYOffset;
      var availableHeight = document.documentElement.clientHeight - composerTop - footerHeight;
      composer.style.setProperty('--platform-blog-composer-height', Math.max(0, Math.floor(availableHeight)) + 'px');
    };
    window.requestAnimationFrame(resizeComposer);
    $(window).on('resize.blogComposer', resizeComposer);
    $(window).on('load.blogComposer', resizeComposer);
    desktopLayout.addEventListener('change', function () {
      if (desktopLayout.matches) {
        window.scrollTo(0, 0);
      }
      window.requestAnimationFrame(resizeComposer);
    });

    $('#startDate, #endDate').fdatepicker({
      format: 'mm-dd-yyyy hh:ii',
      disableDblClickSelection: true,
      pickTime: true
    });

    $('.platform-blog-composer').each(function () {
      var form = this;
      var tagInput = form.querySelector('.platform-blog-tag-entry');
      var tagContainer = form.querySelector('.platform-blog-tag-input');
      var tagChips = form.querySelector('.platform-blog-tag-chips');
      var tagValue = form.querySelector('.blog-tags-value');
      var tagOptions = form.querySelector('.platform-blog-tag-options');
      if (!tagInput || !tagValue) {
        return;
      }

      var tags = tagValue.value.split(',').map(function (tag) {
        return tag.trim();
      }).filter(Boolean);
      var availableTags = [];
      var visibleTags = [];
      var activeIndex = -1;

      function syncTags() {
        tagChips.innerHTML = '';
        tags.forEach(function (tag, index) {
          var chip = document.createElement('span');
          chip.className = 'platform-blog-tag-chip';

          var label = document.createElement('span');
          label.textContent = tag;

          var remove = document.createElement('button');
          remove.type = 'button';
          remove.className = 'platform-blog-tag-remove';
          remove.setAttribute('aria-label', 'Remove ' + tag);
          remove.innerHTML = '&times;';
          remove.addEventListener('click', function () {
            tags.splice(index, 1);
            syncTags();
            tagInput.focus();
          });

          chip.appendChild(label);
          chip.appendChild(remove);
          tagChips.appendChild(chip);
        });
        tagValue.value = tags.join(',');
      }

      function hideOptions() {
        tagOptions.hidden = true;
        tagOptions.innerHTML = '';
        visibleTags = [];
        activeIndex = -1;
      }

      function addTag(value) {
        var tag = value.trim().replace(/,+$/, '');
        if (tag && !tags.some(function (existingTag) {
          return existingTag.toLowerCase() === tag.toLowerCase();
        })) {
          tags.push(tag);
          syncTags();
        }
        tagInput.value = '';
        hideOptions();
      }

      function showOptions() {
        var query = tagInput.value.trim().toLowerCase();
        visibleTags = availableTags.filter(function (tag) {
          return tag.toLowerCase().includes(query) && !tags.some(function (selectedTag) {
            return selectedTag.toLowerCase() === tag.toLowerCase();
          });
        }).slice(0, 8);

        tagOptions.innerHTML = '';
        visibleTags.forEach(function (tag, index) {
          var option = document.createElement('button');
          option.type = 'button';
          option.className = 'platform-blog-tag-option' + (index === activeIndex ? ' is-active' : '');
          option.setAttribute('role', 'option');
          option.textContent = tag;
          option.addEventListener('mousedown', function (event) {
            event.preventDefault();
            addTag(tag);
          });
          tagOptions.appendChild(option);
        });
        tagOptions.hidden = visibleTags.length === 0;
      }

      tagInput.addEventListener('input', function () {
        activeIndex = -1;
        showOptions();
      });
      tagInput.addEventListener('focus', showOptions);
      tagInput.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowDown' && visibleTags.length) {
          event.preventDefault();
          activeIndex = (activeIndex + 1) % visibleTags.length;
          showOptions();
        } else if (event.key === 'ArrowUp' && visibleTags.length) {
          event.preventDefault();
          activeIndex = (activeIndex - 1 + visibleTags.length) % visibleTags.length;
          showOptions();
        } else if (event.key === 'Enter' || event.key === ',' || (event.key === 'Tab' && tagInput.value.trim())) {
          event.preventDefault();
          addTag(activeIndex >= 0 ? visibleTags[activeIndex] : tagInput.value);
        } else if (event.key === 'Backspace' && !tagInput.value && tags.length) {
          tags.pop();
          syncTags();
        } else if (event.key === 'Escape') {
          hideOptions();
        }
      });
      document.addEventListener('click', function (event) {
        if (!tagContainer.contains(event.target)) {
          hideOptions();
        }
      });
      form.addEventListener('submit', function () {
        if (tagInput.value.trim()) {
          addTag(tagInput.value);
        }
        syncTags();
      });

      fetch('${ctx}/json/tags')
        .then(function (response) {
          if (!response.ok) {
            throw new Error('Tag suggestions request failed');
          }
          return response.json();
        })
        .then(function (data) {
          availableTags = Array.isArray(data) ? data : (data.data || []);
        })
        .catch(function (error) {
          console.warn('Unable to load tag suggestions', error);
        });

      syncTags();
    });

    var imageInput = document.getElementById('imageUrl');
    var imagePreview = document.getElementById('imageUrlPreview');
    var previewContainer = imagePreview && imagePreview.closest('.platform-blog-image-preview');
    if (imageInput && imagePreview && previewContainer) {
      function updateImagePreview() {
        var imageUrl = imageInput.value.trim();
        imagePreview.src = imageUrl;
        previewContainer.classList.toggle('is-empty', !imageUrl);
      }
      imageInput.addEventListener('input', updateImagePreview);
      imagePreview.addEventListener('error', function () {
        previewContainer.classList.add('is-empty');
      });
      updateImagePreview();
    }
  });

  $('#imageBrowserReveal').on('open.zf.reveal', function () {
    $('#imageBrowserReveal').html("<h3>Loading...</h3>");
    $.ajax({
      url: '${ctx}/image-browser?inputId=imageUrl&view=reveal',
      cache: false,
      dataType: 'html'
    }).done(function (content) {
      setTimeout(function () {
        $('#imageBrowserReveal').html(content);
        $('#imageBrowserReveal').trigger('resizeme.zf.trigger');
      }, 1000);
    });
  });
</script>