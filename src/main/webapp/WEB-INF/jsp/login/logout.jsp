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
<meta http-equiv="refresh" content="10; url=${ctx}/">
  <style>
    .platform-logout {
      --logout-surface: var(--theme-surface-background-color, #fff);
      --logout-text: var(--theme-surface-text-color, #1f2937);
      max-width: 36rem;
      margin: clamp(2rem, 8vw, 6rem) auto;
      padding: clamp(2rem, 6vw, 3.5rem);
      border: 1px solid color-mix(in srgb, var(--logout-text) 16%, transparent);
      border-radius: .875rem;
      background: var(--logout-surface);
      box-shadow: 0 1rem 3rem color-mix(in srgb, var(--theme-body-text-color, #111) 12%, transparent);
      color: var(--logout-text);
      text-align: center;
    }

    html[data-theme="dark"] .platform-logout {
      --logout-surface: var(--theme-secondary-background-color, #20242b);
      --logout-text: var(--theme-secondary-text-color, #f7f7f7);
    }

    .platform-logout-icon {
      display: inline-flex;
      width: 4rem;
      height: 4rem;
      align-items: center;
      justify-content: center;
      margin-bottom: 1.25rem;
      border-radius: 50%;
      background: color-mix(in srgb, var(--theme-primary-background-color, #1779ba) 14%, transparent);
      color: var(--theme-body-link-color, #1779ba);
      font-size: 1.65rem;
    }

    .platform-logout-eyebrow {
      margin-bottom: .65rem;
      color: var(--theme-body-link-color, #1779ba);
      font-size: .78rem;
      font-weight: 700;
      letter-spacing: .09em;
      text-transform: uppercase;
    }

    .platform-logout h1 {
      margin-bottom: .75rem;
      color: inherit;
      font-size: clamp(2rem, 7vw, 2.75rem);
      font-weight: 650;
      letter-spacing: -.025em;
    }

    .platform-logout-description {
      max-width: 27rem;
      margin: 0 auto 1.75rem;
      color: color-mix(in srgb, var(--logout-text) 76%, transparent);
      font-size: 1.05rem;
      line-height: 1.65;
    }

    .platform-logout .button {
      min-width: 12rem;
      margin-bottom: 1rem;
      border-radius: .45rem;
      font-weight: 600;
    }

    .platform-logout-redirect {
      margin: 0;
      color: color-mix(in srgb, var(--logout-text) 62%, transparent);
      font-size: .875rem;
    }

    @media (max-width: 40em) {
      .platform-logout {
        margin: 1.5rem 1rem;
        padding: 2rem 1.25rem;
      }
    }
  </style>
  <section class="platform-logout" aria-labelledby="platform-logout-title">
    <div class="platform-logout-icon" aria-hidden="true">
      <i class="fa fa-check"></i>
    </div>
    <p class="platform-logout-eyebrow">Session ended</p>
    <h1 id="platform-logout-title">You're logged out</h1>
    <p class="platform-logout-description">Your session has ended securely. You can return home now, or you'll be redirected automatically in a few seconds.</p>
    <a class="button primary large" href="${ctx}/">Return to home <i class="fa fa-arrow-right" aria-hidden="true"></i></a>
    <p class="platform-logout-redirect" role="status" aria-live="polite">Redirecting to the home page...</p>
  </section>
