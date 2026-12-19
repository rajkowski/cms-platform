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
<!doctype html>
<html class="no-js" lang="en" xml:lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="x-ua-compatible" content="ie=edge">
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Language" content="en">
  <meta name="robots" content="noindex,nofollow">
  <title>Page not found</title>
  <style>
      :root {
          color-scheme: light dark;
          --page-background-color: #f4f7fb;
          --page-text-color: #1f2937;
          --surface-background-color: #fff;
          --surface-text-color: #1f2937;
          --secondary-background-color: #e8eef7;
          --primary-background-color: #1769aa;
          --primary-text-color: #fff;
          --link-color: #1769aa;
      }
      @media (prefers-color-scheme: dark) {
          :root {
              --page-background-color: #15191f;
              --page-text-color: #f3f4f6;
              --surface-background-color: #242a32;
              --surface-text-color: #f3f4f6;
              --secondary-background-color: #1d2229;
              --primary-background-color: #5aa9e6;
              --primary-text-color: #0b1a25;
              --link-color: #8fc9ef;
          }
      }
      * {
          box-sizing: border-box;
      }
      body {
          min-height: 100vh;
          margin: 0;
          background-color: var(--page-background-color);
          color: var(--page-text-color);
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      .not-found-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 2rem 1rem;
          background:
              radial-gradient(circle at top, color-mix(in srgb, var(--primary-background-color) 14%, transparent), transparent 45%),
              var(--page-background-color);
      }
      .not-found-card {
          width: min(100%, 38rem);
          overflow: hidden;
          border: 1px solid color-mix(in srgb, var(--surface-text-color) 15%, transparent);
          border-radius: .9rem;
          background: var(--surface-background-color);
          box-shadow: 0 1.25rem 3.5rem color-mix(in srgb, var(--page-text-color) 14%, transparent);
          color: var(--surface-text-color);
      }
      .not-found-brand {
          display: flex;
          min-height: 6.5rem;
          align-items: center;
          justify-content: center;
          padding: 1.5rem 2rem;
          background: var(--secondary-background-color);
          color: var(--page-text-color);
          text-decoration: none;
      }
      .not-found-brand-name {
          font-size: 2.5rem;
          font-weight: 750;
          letter-spacing: .06em;
          text-align: center;
      }
      .not-found-content {
          padding: clamp(2rem, 7vw, 3.5rem);
          text-align: center;
      }
      .not-found-status {
          display: inline-flex;
          margin-bottom: 1rem;
          padding: .3rem .75rem;
          border-radius: 999px;
          background: color-mix(in srgb, var(--primary-background-color) 14%, transparent);
          color: var(--link-color);
          font-size: .78rem;
          font-weight: 700;
          letter-spacing: .08em;
          text-transform: uppercase;
      }
      .not-found-content h1 {
          margin-bottom: .75rem;
          color: inherit;
          font-size: clamp(2rem, 8vw, 3rem);
          font-weight: 650;
      }
      .not-found-content p {
          max-width: 29rem;
          margin: 0 auto 1.75rem;
          color: color-mix(in srgb, var(--surface-text-color) 78%, transparent);
          font-size: 1.05rem;
      }
      .not-found-content .button {
          display: inline-block;
          min-width: 11rem;
          margin: 0;
          padding: 15px;
          border-radius: .45rem;
          background-color: var(--primary-background-color);
          color: var(--primary-text-color);
          font-weight: 600;
          line-height: 1.2;
          text-decoration: none;
      }
      .not-found-content .button:hover,
      .not-found-content .button:focus {
          background-color: color-mix(in srgb, var(--primary-background-color) 88%, #000);
          color: var(--primary-text-color);
      }
      .not-found-contact {
          margin: 1rem auto 0 !important;
          font-size: .95rem !important;
      }
      .not-found-contact a {
          color: var(--link-color);
      }
      @media (max-width: 40em) {
          .not-found-page {
              padding: 1rem;
          }
      }
  </style>
</head>
<body>
  <main class="not-found-page">
    <section class="not-found-card" aria-labelledby="not-found-title">
      <a class="not-found-brand" href="${pageContext.request.contextPath}/" aria-label="Home">
        <span class="not-found-brand-name">404</span>
      </a>
      <div class="not-found-content">
        <span class="not-found-status">404 error</span>
        <h1 id="not-found-title">Page not found</h1>
        <p>We couldn't find the page you requested. It may have moved, or you might need to be logged in to view it.</p>
        <a class="button" href="${pageContext.request.contextPath}/">Return to home</a>
        <p class="not-found-contact">Need help? <a href="${pageContext.request.contextPath}/contact-us">Contact us</a>.</p>
      </div>
    </section>
  </main>
</body>
</html>
