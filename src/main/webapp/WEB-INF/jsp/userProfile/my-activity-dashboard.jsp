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
<%@ taglib prefix="fmt" uri="http://java.sun.com/jsp/jstl/fmt" %>
<style>
  .activity-summary-grid {
    margin-bottom: 1.75rem;
  }
  .activity-summary-card {
    --activity-accent: var(--theme-primary-background-color);
    background:
      radial-gradient(circle at 100% 0, color-mix(in srgb, var(--activity-accent) 14%, transparent), transparent 48%),
      var(--theme-surface-background-color);
    border: 1px solid color-mix(in srgb, var(--theme-surface-text-color) 12%, transparent);
    border-radius: 1rem;
    box-shadow: 0 .25rem .75rem color-mix(in srgb, var(--theme-body-text-color) 8%, transparent);
    color: var(--theme-surface-text-color);
    margin-bottom: .75rem;
    min-width: 0;
    overflow: hidden;
    padding: 1.25rem;
    position: relative;
    transition: box-shadow 180ms ease, transform 180ms ease;
  }
  .activity-summary-card::before {
    background: var(--activity-accent);
    content: "";
    height: .25rem;
    inset: 0 auto auto 0;
    position: absolute;
    width: 100%;
  }
  .activity-summary-card.activity-summary-card-success {
    --activity-accent: var(--theme-success-background-color);
  }
  .activity-summary-card.activity-summary-card-secondary {
    --activity-accent: color-mix(in srgb, var(--theme-primary-background-color) 45%, var(--theme-secondary-background-color));
  }
  .activity-summary-header {
    align-items: center;
    display: flex;
    gap: 1rem;
    justify-content: space-between;
    min-height: 3.25rem;
  }
  .activity-summary-metric {
    min-width: 0;
  }
  .activity-summary-card strong {
    color: var(--theme-surface-text-color);
    display: block;
    font-size: clamp(2rem, 4vw, 2.75rem);
    font-weight: 700;
    letter-spacing: -.04em;
    line-height: 1;
    overflow-wrap: anywhere;
  }
  .activity-summary-label {
    color: color-mix(in srgb, var(--theme-surface-text-color) 72%, transparent);
    display: block;
    font-size: .875rem;
    font-weight: 600;
    margin-top: .5rem;
  }
  .activity-summary-icon {
    align-items: center;
    background: color-mix(in srgb, var(--activity-accent) 14%, var(--theme-surface-background-color));
    border: 1px solid color-mix(in srgb, var(--activity-accent) 28%, transparent);
    border-radius: .8rem;
    color: var(--activity-accent);
    display: inline-flex;
    flex: 0 0 3rem;
    font-size: 1.25rem;
    height: 3rem;
    justify-content: center;
    width: 3rem;
  }
  .activity-summary-context {
    border-top: 1px solid color-mix(in srgb, var(--theme-surface-text-color) 10%, transparent);
    color: color-mix(in srgb, var(--theme-surface-text-color) 58%, transparent);
    display: flex;
    font-size: .75rem;
    justify-content: space-between;
    margin-top: 1.15rem;
    padding-top: .75rem;
  }
  <%-- @media (hover: hover) {
    .activity-summary-card:hover {
      box-shadow: 0 .65rem 1.5rem color-mix(in srgb, var(--theme-body-text-color) 13%, transparent);
      transform: translateY(-.2rem);
    }
  } --%>
  @media (prefers-reduced-motion: reduce) {
    .activity-summary-card {
      transition: none;
    }
  }
</style>
<section class="activity-summary-grid grid-x grid-margin-x small-up-1 medium-up-3" aria-label="Recent activity statistics">
  <div class="activity-summary-card cell">
    <div class="activity-summary-header">
      <div class="activity-summary-metric">
        <strong><fmt:formatNumber value="${contributionCount}" /></strong>
        <span class="activity-summary-label">Recent activity</span>
      </div>
      <span class="activity-summary-icon"><i class="fa fa-chart-line" aria-hidden="true"></i></span>
    </div>
    <div class="activity-summary-context">
      <span>All contributions</span>
      <i class="fa fa-arrow-trend-up" aria-hidden="true"></i>
    </div>
  </div>
  <div class="activity-summary-card activity-summary-card-success cell">
    <div class="activity-summary-header">
      <div class="activity-summary-metric">
        <strong><fmt:formatNumber value="${recentContributionCount}" /></strong>
        <span class="activity-summary-label">In the last 30 days</span>
      </div>
      <span class="activity-summary-icon"><i class="fa fa-calendar-check" aria-hidden="true"></i></span>
    </div>
    <div class="activity-summary-context">
      <span>Rolling window</span>
      <i class="fa fa-calendar" aria-hidden="true"></i>
    </div>
  </div>
  <div class="activity-summary-card activity-summary-card-secondary cell">
    <div class="activity-summary-header">
      <div class="activity-summary-metric">
        <strong><fmt:formatNumber value="${activeDayCount}" /></strong>
        <span class="activity-summary-label">Active days</span>
      </div>
      <span class="activity-summary-icon"><i class="fa fa-sun" aria-hidden="true"></i></span>
    </div>
    <div class="activity-summary-context">
      <span>Days you contributed</span>
      <i class="fa fa-circle-check" aria-hidden="true"></i>
    </div>
  </div>
</section>
