/*
 * Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

package com.simisinc.platform.application.cms;

import com.simisinc.platform.application.DataException;
import com.simisinc.platform.domain.model.cms.BlogPost;
import com.simisinc.platform.infrastructure.persistence.cms.BlogPostRepository;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.mockito.MockedStatic;

import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.any;
import static org.mockito.Mockito.mockStatic;

class SaveBlogPostCommandTest {

  @Test
  void normalizesTagsBeforeSaving() throws DataException {
    BlogPost blogPostBean = newBlogPost();
    blogPostBean.setTagsList(new String[] {" CMS ", "Release,News", "", "Release"});

    try (MockedStatic<BlogPostRepository> blogPostRepository = mockStatic(BlogPostRepository.class)) {
      blogPostRepository.when(() -> BlogPostRepository.findByUniqueId(anyLong(), anyString())).thenReturn(null);
      blogPostRepository.when(() -> BlogPostRepository.save(any(BlogPost.class))).thenAnswer(invocation -> invocation.getArgument(0));

      BlogPost savedBlogPost = SaveBlogPostCommand.saveBlogPost(blogPostBean);

      Assertions.assertArrayEquals(new String[] {"CMS", "Release", "News"}, savedBlogPost.getTagsList());
    }
  }

  @Test
  void rejectsTagsThatExceedStorageLimit() {
    BlogPost blogPostBean = newBlogPost();
    blogPostBean.setTagsList(new String[] {"a".repeat(256)});

    DataException exception = Assertions.assertThrows(DataException.class, () -> SaveBlogPostCommand.saveBlogPost(blogPostBean));

    Assertions.assertTrue(exception.getMessage().contains("Tags cannot exceed 255 characters"));
  }

  private static BlogPost newBlogPost() {
    BlogPost blogPost = new BlogPost();
    blogPost.setBlogId(1L);
    blogPost.setTitle("Platform update");
    blogPost.setBody("<p>The latest update.</p>");
    blogPost.setCreatedBy(1L);
    blogPost.setModifiedBy(1L);
    return blogPost;
  }
}
