/*
 * Copyright 2026 Matt Rajkowski (https://github.com/rajkowski)
 * Copyright 2022 SimIS Inc. (https://www.simiscms.com)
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

package com.simisinc.platform.presentation.controller;

import static com.simisinc.platform.presentation.controller.UserSession.WEB_SOURCE;
import static javax.servlet.http.HttpServletResponse.SC_INTERNAL_SERVER_ERROR;
import static javax.servlet.http.HttpServletResponse.SC_MOVED_PERMANENTLY;
import static javax.servlet.http.HttpServletResponse.SC_MOVED_TEMPORARILY;
import static javax.servlet.http.HttpServletResponse.SC_NOT_FOUND;
import static javax.servlet.http.HttpServletResponse.SC_UNAUTHORIZED;

import java.io.IOException;
import java.util.Enumeration;
import java.util.List;
import java.util.Map;

import javax.servlet.Filter;
import javax.servlet.FilterChain;
import javax.servlet.FilterConfig;
import javax.servlet.ServletException;
import javax.servlet.ServletRequest;
import javax.servlet.ServletResponse;
import javax.servlet.http.Cookie;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import javax.servlet.jsp.jstl.core.Config;

import org.apache.commons.lang3.StringUtils;
import org.apache.commons.lang3.Strings;
import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;
import org.apache.hc.core5.net.InetAddressUtils;

import com.github.rajkowski.database.DB;
import com.simisinc.platform.application.CreateSessionCommand;
import com.simisinc.platform.application.LoadUserCommand;
import com.simisinc.platform.application.LoadVisitorCommand;
import com.simisinc.platform.application.SaveSessionCommand;
import com.simisinc.platform.application.SaveVisitorCommand;
import com.simisinc.platform.application.admin.LoadSitePropertyCommand;
import com.simisinc.platform.application.cms.BlockedIPListCommand;
import com.simisinc.platform.application.cms.HostnameCommand;
import com.simisinc.platform.application.cms.LoadBlockedIPListCommand;
import com.simisinc.platform.application.cms.LoadRedirectsCommand;
import com.simisinc.platform.application.cms.LoadWebPageCommand;
import com.simisinc.platform.application.cms.UrlCommand;
import com.simisinc.platform.application.cms.ValidateUserAccessToWebPageCommand;
import com.simisinc.platform.application.cms.WebPageXmlLayoutCommand;
import com.simisinc.platform.application.ecommerce.CartCommand;
import com.simisinc.platform.application.ecommerce.LoadCartCommand;
import com.simisinc.platform.application.ecommerce.PricingRuleCommand;
import com.simisinc.platform.application.login.AuthenticateLoginCommand;
import com.simisinc.platform.application.login.LogoutCommand;
import com.simisinc.platform.application.oauth.OAuthConfigurationCommand;
import com.simisinc.platform.application.oauth.OAuthRequestCommand;
import com.simisinc.platform.domain.model.User;
import com.simisinc.platform.domain.model.Visitor;
import com.simisinc.platform.domain.model.cms.WebPage;
import com.simisinc.platform.domain.model.ecommerce.Cart;
import com.simisinc.platform.domain.model.ecommerce.PricingRule;
import com.simisinc.platform.domain.model.login.UserLogin;
import com.simisinc.platform.infrastructure.database.ConnectionPool;
import com.simisinc.platform.infrastructure.persistence.SessionRepository;
import com.simisinc.platform.infrastructure.persistence.login.UserLoginRepository;
import com.zeroio.platform.application.cms.WorkspaceResolutionCommand;
import com.zeroio.platform.application.login.WorkspaceCoordinatorCommand;
import com.zeroio.platform.domain.model.tenant.Workspace;
import com.zeroio.platform.domain.model.tenant.WorkspaceContext;
import com.zeroio.platform.infrastructure.database.WorkspaceContextManager;
import com.zeroio.platform.infrastructure.permission.Permission;
import com.zeroio.platform.presentation.controller.RoleConstants;

/**
 * Sets up the framework for the visitor
 *
 * @author matt rajkowski
 * @created 4/6/18 8:23 AM
 */
public class WebRequestFilter implements Filter {

  private static Log LOG = LogFactory.getLog(WebRequestFilter.class);

  private boolean requireSSL = false;
  private Map<String, String> redirectMap = null;

  @Override
  public void init(FilterConfig config) throws ServletException {
    LOG.info("WebRequestFilter starting up...");
    String startupSuccessful = (String) config.getServletContext().getAttribute(ContextConstants.STARTUP_SUCCESSFUL);
    if (!"true".equals(startupSuccessful)) {
      throw new ServletException("Startup failed due to previous error");
    }
    String ssl = LoadSitePropertyCommand.loadByName("system.ssl");
    if ("true".equals(ssl)) {
      LOG.info("SSL is required by system.ssl");
      requireSSL = true;
    }

    // @todo option to reload
    redirectMap = LoadRedirectsCommand.load();

    // Preload the blocked IP list
    LoadBlockedIPListCommand.retrieveCachedIpAddressList();
  }

  @Override
  public void destroy() {

  }

  @Override
  public void doFilter(ServletRequest request, ServletResponse servletResponse, FilterChain chain)
      throws ServletException, IOException {

    HttpServletRequest httpServletRequest = (HttpServletRequest) request;

    // Reset to the application datasource at the start of each request; tenant routing below may override it.
    // This also prevents a tenant datasource from leaking into a request on a reused thread.
    DB.setDataSource(ConnectionPool.getApplicationDataSource());
    DB.clearTenantDataSource();

    String scheme = request.getScheme();
    String contextPath = httpServletRequest.getContextPath();
    String requestURI = httpServletRequest.getRequestURI();
    String resource = requestURI.substring(contextPath.length());
    String ipAddress = request.getRemoteAddr();
    String referer = httpServletRequest.getHeader("Referer");
    String userAgent = httpServletRequest.getHeader("USER-AGENT");

    // Log the request
    LOG.debug(httpServletRequest.getMethod() + " " + resource);

    // Show the resource and headers
    if (LOG.isTraceEnabled()) {
      LOG.trace("Resource: " + resource);
      Enumeration<?> headerNames = httpServletRequest.getHeaderNames();
      while (headerNames.hasMoreElements()) {
        String name = (String) headerNames.nextElement();
        LOG.debug("Header: " + name + "=" + httpServletRequest.getHeader(name));
      }
    }

    // Check allowed host names
    if (!HostnameCommand.passesCheck(request.getServerName())) {
      LOG.debug("Host name check failed for server name: " + request.getServerName());
      do404(servletResponse);
      return;
    }

    // Block and log certain requests across all app resources
    if (!BlockedIPListCommand.passesCheck(resource, ipAddress)) {
      LOG.debug("Blocked IP address: " + ipAddress + " for resource: " + resource);
      do404(servletResponse);
      return;
    }

    // Check for tenant routing feature
    boolean tenantRoutingEnabled = WorkspaceResolutionCommand.isTenantRoutingEnabled();
    boolean isDefaultTenant = !tenantRoutingEnabled || WorkspaceResolutionCommand.isDefaultWorkspace(request.getServerName());

    try {
      // Determine the tenant context for this request
      if (tenantRoutingEnabled) {
        // Check CMS_TENANT_DEFAULT_URL to see if this is the default workspace
        if (isDefaultTenant) {
          LOG.debug("Default tenant detected for host " + request.getServerName());
        } else {
          // Resolve the workspace for the non-default tenant
          Workspace workspace = WorkspaceResolutionCommand.resolveWorkspace(request.getServerName());
          if (workspace == null) {
            LOG.debug("Workspace could not be resolved for host " + request.getServerName());
            do404(servletResponse);
            return;
          }
          // Activate the workspace context and data source
          WorkspaceContextManager.activate(workspace.getId(), request.getServerName(), workspace.getFileRoot());
          LOG.debug("Resolved workspace " + workspace.getId() + " for host " + request.getServerName());
          // Users on a workspace are authenticated via the workspace-handoff mechanism
          if (resource.equals(PageServlet.WORKSPACE_HANDOFF_RESOURCE)) {
            // Handle the workspace handoff (instantiate user for this workspace)
            String redirect = WorkspaceCoordinatorCommand.handleWorkspaceHandoff(httpServletRequest,
                (HttpServletResponse) servletResponse);
            if (redirect == null) {
              // redirect to the default site
              do302(servletResponse, WorkspaceResolutionCommand.getDefaultWorkspaceUrl());
              return;
            }
            do302(servletResponse, redirect);
            return;
          }

        }
      }

      // Allow if an SSL renewal request
      if (resource.startsWith("/.well-known/acme-challenge")) {
        chain.doFilter(request, servletResponse);
        return;
      }

      // Allow this request to forward to the sitemap.xml processor
      if (resource.equals("/sitemap.xml")) {
        chain.doFilter(request, servletResponse);
        return;
      }

      // Check redirects
      if (redirectMap != null) {
        String redirect = redirectMap.get(resource);
        if (redirect != null) {
          // Handle a redirect immediately
          do301(servletResponse, redirect);
          return;
        }
      }

      // Handle logouts immediately
      if (resource.equals("/logout")) {
        // Log out of the system
        LogoutCommand.logout(httpServletRequest.getSession(), ((HttpServletResponse) servletResponse), httpServletRequest.isSecure());
        // Redirect to OAuth Provider via the home page
        if (OAuthConfigurationCommand.isEnabled()) {
          // If the site allows public access, redirect to the home page
          if (OAuthConfigurationCommand.allowsPublicAccess()) {
            do302(servletResponse, httpServletRequest.getContextPath() + "/");
            return;
          } else {
            // When a user has logged out, if this is a private site then gate them at a logged out page.
            do401(request, servletResponse);
            return;
          }
        }
      }

      // Redirect to SSL
      if (requireSSL && !"https".equalsIgnoreCase(scheme)) {
        CharSequence serverName = request.getServerName();
        if (!"localhost".equals(serverName) && !serverName.toString().endsWith(".localhost")
            && !serverName.toString().endsWith(".localdomain") && !serverName.toString().endsWith(".local")
            && !InetAddressUtils.isIPv4(serverName) && !InetAddressUtils.isIPv6(serverName)) {
          // Check protocol, server name, port number, and server path
          if (StringUtils.isBlank(httpServletRequest.getRequestURL())) {
            LOG.error("No request URL found, cannot redirect to SSL");
            do500(servletResponse);
            return;
          }
          // Use the exact URL, but switch the scheme to https
          LOG.debug("Redirecting to SSL: " + request.getServerName());
          // If the request is not secure, redirect to the same URL with https
          // Replace "http://" with "https://"
          String requestURL = httpServletRequest.getRequestURL().toString();
          requestURL = Strings.CS.replace(requestURL, "http://", "https://");
          // The request URL is built from the client-supplied Host header, so it is only echoed back when the
          // hostname is named by an allow list. Otherwise prefer the configured site, because the allow list is
          // empty unless an operator created hostname-allow-list.csv, and an empty list vouches for nothing.
          String siteUrl = StringUtils.trimToNull(LoadSitePropertyCommand.loadByName("site.url"));
          if (siteUrl != null && !HostnameCommand.isExplicitlyAllowed(request.getServerName())) {
            requestURL = Strings.CS.removeEnd(siteUrl, "/") + safeRedirectPath(requestURI);
          }
          LOG.debug("Redirecting to: " + requestURL);
          do301(servletResponse, requestURL);
          return;
        }
      }

      // REST API has own clients
      if (resource.startsWith("/api")) {
        // Chain to RestRequestFilter
        chain.doFilter(request, servletResponse);
        return;
      }

      // Allow some browser resources
      if (isStaticResource(resource)) {
        chain.doFilter(request, servletResponse);
        return;
      }

      // Users on the default tenant are authenticated via the standard login mechanism
      if (isDefaultTenant) {
        // Unless the user is visiting a page with guest access that's allowed, require OAuth authentication
        if (!allowsGuestAccess(httpServletRequest.getMethod(), resource)) {
          // If OAuth is required, and the user is not verified, redirect to provider
          String oauthRedirect = OAuthRequestCommand.handleRequest((HttpServletRequest) request, (HttpServletResponse) servletResponse,
              oauthResource(httpServletRequest, resource));
          if (OAuthConfigurationCommand.hasInvalidConfiguration()) {
            LOG.error("OAUTH: OAUTH is enabled but configuration is incomplete");
            do500(servletResponse);
            return;
          }
          if (oauthRedirect != null) {
            if (StringUtils.isBlank(oauthRedirect)) {
              LOG.error("OAUTH: A redirect url could not be created");
              do500(servletResponse);
              return;
            }
            LOG.debug("OAUTH: Redirecting to " + oauthRedirect);
            do302(servletResponse, oauthRedirect);
            return;
          }
        }
      }

      // A method to retain controller data between GET requests
      HttpSession session = httpServletRequest.getSession();
      ControllerSession controllerSession = (ControllerSession) session.getAttribute(SessionConstants.CONTROLLER);
      if (controllerSession == null) {
        synchronized (httpServletRequest.getSession()) {
          controllerSession = (ControllerSession) session.getAttribute(SessionConstants.CONTROLLER);
          if (controllerSession == null) {
            LOG.debug("Creating a new controller session");
            controllerSession = new ControllerSession();
            httpServletRequest.getSession().setAttribute(SessionConstants.CONTROLLER, controllerSession);
          }
        }
      }

      // Determine several values from user cookies to use in functions
      Cookie[] cookies = httpServletRequest.getCookies();
      String cookieViewMode = null;
      String cookieVisitorToken = null;
      String cookieCartToken = null;
      String cookieUserToken = null;
      String cookieRegionCode = null;

      if (cookies != null) {
        for (Cookie thisCookie : cookies) {
          if (thisCookie.getName().equals(CookieConstants.VIEW_MODE)) {
            cookieViewMode = StringUtils.trimToNull(thisCookie.getValue());
          } else if (thisCookie.getName().equals(CookieConstants.USER_TOKEN)) {
            cookieUserToken = StringUtils.trimToNull(thisCookie.getValue());
          } else if (thisCookie.getName().equals(CookieConstants.VISITOR_TOKEN)) {
            cookieVisitorToken = StringUtils.trimToNull(thisCookie.getValue());
          } else if (thisCookie.getName().equals(CookieConstants.CART_TOKEN)) {
            cookieCartToken = StringUtils.trimToNull(thisCookie.getValue());
          } else if (thisCookie.getName().equals(CookieConstants.REGION_CODE)) {
            cookieRegionCode = StringUtils.trimToNull(thisCookie.getValue());
          }
        }
      }

      // Check headers to see if this is a container-only experience (no menus/footers)
      if ("container".equals(httpServletRequest.getHeader(SessionConstants.X_VIEW_MODE))) {
        // Add a cookie in case session invalidates
        Cookie cookie = new Cookie(CookieConstants.VIEW_MODE, "container");
        if (request.isSecure()) {
          cookie.setSecure(true);
        }
        cookie.setHttpOnly(true);
        cookie.setPath("/");
        cookie.setMaxAge(-1);
        ((HttpServletResponse) servletResponse).addCookie(cookie);
        session.setAttribute(SessionConstants.X_VIEW_MODE, "container");
      } else if ("normal".equals(httpServletRequest.getHeader(SessionConstants.X_VIEW_MODE))) {
        // Remove the cookie
        Cookie cookie = new Cookie(CookieConstants.VIEW_MODE, "");
        if (request.isSecure()) {
          cookie.setSecure(true);
        }
        cookie.setHttpOnly(true);
        cookie.setPath("/");
        cookie.setMaxAge(0);
        ((HttpServletResponse) servletResponse).addCookie(cookie);
        session.setAttribute(SessionConstants.X_VIEW_MODE, "normal");
      } else {
        // Set the session either way for efficiency
        if (session.getAttribute(SessionConstants.X_VIEW_MODE) == null) {
          boolean foundCookie = false;
          if (cookieViewMode != null && "container".equals(cookieViewMode)) {
            foundCookie = true;
            session.setAttribute(SessionConstants.X_VIEW_MODE, "container");
          }
          if (!foundCookie) {
            // This is a normal web request
            session.setAttribute(SessionConstants.X_VIEW_MODE, "normal");
          }
        }
      }

      // Make sure the web visitor has session information
      LOG.debug("Checking session...");
      UserSession userSession = (UserSession) session.getAttribute(SessionConstants.USER);
      boolean doSaveSession = false;
      if (userSession == null) {
        synchronized (httpServletRequest.getSession()) {
          userSession = (UserSession) session.getAttribute(SessionConstants.USER);
          if (userSession == null) {
            LOG.debug("Creating user session...");
            // Start a new session
            userSession = CreateSessionCommand.createSession(WEB_SOURCE, httpServletRequest.getSession().getId(), ipAddress, referer,
                userAgent);
            httpServletRequest.getSession().setAttribute(SessionConstants.USER, userSession);
            // Determine if this is a monitoring app
            if (httpServletRequest.getHeader("X-Monitor") == null) {
              doSaveSession = true;
            }
          }
        }
        if (doSaveSession) {
          // Save the new session
          SaveSessionCommand.saveSession(userSession);
        }
      }

      // Check once to see if this browser has a cookie for the user
      boolean userVerifiedThisRequest = false;
      if (!userSession.isLoggedIn() && !userSession.isCookieChecked() && !resource.equals("/logout")) {
        // Only check for the cookie once per session
        userSession.setCookieChecked(true);

        // Determine if this is a visitor
        Visitor visitor = null;
        if (StringUtils.isNotBlank(cookieVisitorToken)) {
          // Found a visitor token
          visitor = LoadVisitorCommand.loadVisitorByToken(cookieVisitorToken);
          if (visitor != null) {
            userSession.setVisitorId(visitor.getId());
          }
        }

        // Determine if there is a cart
        if (StringUtils.isNotBlank(cookieCartToken)) {
          LOG.debug("Setting an existing cart from token: " + cookieCartToken);
          Cart cart = LoadCartCommand.loadCartByToken(cookieCartToken);
          if (cart != null) {
            LOG.debug("Cart was found in database: " + cookieCartToken);
            userSession.setCart(cart);
          }
        }

        // Make sure the visitor has a token
        if (visitor == null) {
          // Create and store a new token
          LOG.debug("Creating a visitor token...");
          visitor = SaveVisitorCommand.saveVisitor(userSession);
        } else {
          // Make sure the sessionId is set
          if (doSaveSession) {
            SessionRepository.updateVisitorId(userSession, visitor);
          }
        }

        {
          // Create or extend the visitor cookie
          int oneYearSecondsInt = 365 * 24 * 60 * 60;
          Cookie cookie = new Cookie(CookieConstants.VISITOR_TOKEN, visitor.getToken());
          if (request.isSecure()) {
            cookie.setSecure(true);
          }
          cookie.setHttpOnly(true);
          cookie.setPath("/");
          cookie.setMaxAge(oneYearSecondsInt);
          ((HttpServletResponse) servletResponse).addCookie(cookie);
        }

        // Check the visitor's cart
        if ("true".equals(LoadSitePropertyCommand.loadByName("site.cart"))) {
          // Instantiate the visitor's cart for reference
          if (userSession.getCart() != null) {
            // Create or extend the cart cookie
            int twoWeeksSecondsInt = 14 * 24 * 60 * 60;
            Cookie cookie = new Cookie(CookieConstants.CART_TOKEN, userSession.getCart().getToken());
            if (request.isSecure()) {
              cookie.setSecure(true);
            }
            cookie.setHttpOnly(true);
            cookie.setPath("/");
            cookie.setMaxAge(twoWeeksSecondsInt);
            ((HttpServletResponse) servletResponse).addCookie(cookie);
          } else {
            // Cleanup the cookie since the token is no longer valid
            Cookie cookie = new Cookie(CookieConstants.CART_TOKEN, "");
            if (request.isSecure()) {
              cookie.setSecure(true);
            }
            cookie.setHttpOnly(true);
            cookie.setPath("/");
            cookie.setMaxAge(0);
            ((HttpServletResponse) servletResponse).addCookie(cookie);
          }
        }

        // Attempt to login the user
        if (cookieUserToken != null) {
          User user = AuthenticateLoginCommand.getAuthenticatedUser(cookieUserToken);
          if (user != null) {
            // Let the request know an authenticated user was retrieved
            userVerifiedThisRequest = true;
            // Log the user in
            LOG.debug("Got a token user: " + user.getId());
            userSession.login(user);
            if (user.getTimeZone() != null) {
              Config.set(request, Config.FMT_TIME_ZONE, user.getTimeZone());
            }
            // Track the login
            UserLogin userLogin = new UserLogin();
            userLogin.setSource(WEB_SOURCE);
            userLogin.setUserId(user.getId());
            userLogin.setIpAddress(ipAddress);
            userLogin.setSessionId(userSession.getSessionId());
            userLogin.setUserAgent(httpServletRequest.getHeader("USER-AGENT"));
            UserLoginRepository.save(userLogin);
            // Extend the token expiration date
            int twoWeeksSecondsInt = 14 * 24 * 60 * 60;
            AuthenticateLoginCommand.extendTokenExpiration(cookieUserToken, twoWeeksSecondsInt);
            // Extend the cookie
            Cookie cookie = new Cookie(CookieConstants.USER_TOKEN, cookieUserToken);
            if (request.isSecure()) {
              cookie.setSecure(true);
            }
            cookie.setHttpOnly(true);
            cookie.setPath("/");
            cookie.setMaxAge(twoWeeksSecondsInt);
            ((HttpServletResponse) servletResponse).addCookie(cookie);
          } else {
            // Cleanup the cookie since the token is no longer valid
            Cookie cookie = new Cookie(CookieConstants.USER_TOKEN, "");
            if (request.isSecure()) {
              cookie.setSecure(true);
            }
            cookie.setHttpOnly(true);
            cookie.setPath("/");
            cookie.setMaxAge(0);
            ((HttpServletResponse) servletResponse).addCookie(cookie);
          }
        }
      }

      // Verify the user record on each request
      if (!userVerifiedThisRequest && userSession.isLoggedIn()) {
        // Verify the roles every request for dynamic changes
        User user = AuthenticateLoginCommand.getAuthenticatedUser(cookieUserToken);
        if (user == null) {
          // Logout
          LogoutCommand.logout(httpServletRequest.getSession(), (HttpServletResponse) servletResponse, httpServletRequest.isSecure());
          // Return to login
          do302(servletResponse, "/login");
          return;
        }

        // Update user roles and groups
        LOG.debug("Updating user roles and groups");
        userSession.setRoleList(user.getRoleList());
        userSession.setGroupList(user.getGroupList());
      }

      // Tenant sessions are restored from the host-specific user token after the servlet session expires.
      if (!isDefaultTenant && !userSession.isLoggedIn()
          && !allowsTenantGuestAccess(httpServletRequest.getMethod(), resource, userSession)) {
        do302(servletResponse, WorkspaceResolutionCommand.getDefaultWorkspaceUrl());
        return;
      }

      // The home page can show an overlay (a couple of different kinds)
      if ("get".equalsIgnoreCase(httpServletRequest.getMethod())) {
        // See if this request has an instant promo code
        boolean hasPricingRule = false;
        String promoCode = httpServletRequest.getParameter(RequestConstants.PROMO_CODE);
        if (StringUtils.isNotBlank(promoCode)) {
          PricingRule pricingRule = PricingRuleCommand.findValidPromoCode(promoCode, null);
          if (pricingRule != null) {
            hasPricingRule = true;
            if (userSession.getCart() == null) {
              CartCommand.createCart(userSession);
            }
            userSession.getCart().setPromoCode(pricingRule.getPromoCode());
            httpServletRequest.setAttribute(RequestConstants.PRICING_RULE, pricingRule);
            LOG.debug("Found promo code overlay: " + pricingRule.getPromoCode());
          }
        }
        // If on the home page, and not an instant promo code, check if the site has a promo overlay
        if (resource.equals("/") && !hasPricingRule) {
          if ("true".equals(LoadSitePropertyCommand.loadByName("site.newsletter.overlay"))) {
            String headline = LoadSitePropertyCommand.loadByName("site.newsletter.headline");
            String message = LoadSitePropertyCommand.loadByName("site.newsletter.message");
            if (StringUtils.isNotBlank(headline) && StringUtils.isNotBlank(message)) {
              httpServletRequest.setAttribute(RequestConstants.OVERLAY_HEADLINE, headline);
              httpServletRequest.setAttribute(RequestConstants.OVERLAY_MESSAGE, message);
            }
          }
        }
      }

      // Set region preferences from cookies
      if (cookieRegionCode == null || "null".equals(cookieRegionCode)) {
        userSession.setSelectedRegionCode(null);
      } else {
        // Set region code from cookie
        userSession.setSelectedRegionCode(cookieRegionCode);
        userSession.setShowRegionSelection(false);
      }

      // Handle workspace launch requests
      if (isDefaultTenant && resource.equals(PageServlet.WORKSPACE_LAUNCH_RESOURCE)) {
        // Handle workspace launch specific logic here (create handoff token, and redirect)
        LOG.debug("Handling workspace launch for user: " + userSession.getUserId());
        String targetWorkspaceUniqueId = request.getParameter("workspace");
        if (!userSession.isLoggedIn()) {
          String launchResource = StringUtils.trimToNull(request.getParameter("resource"));
          String returnPage = PageServlet.WORKSPACE_LAUNCH_RESOURCE + "?workspace="
              + UrlCommand.encodeUri(targetWorkspaceUniqueId)
              + (launchResource != null ? "&resource=" + UrlCommand.encodeUri(launchResource) : "");
          do302(servletResponse, "/login?returnPage=" + UrlCommand.encodeUri(returnPage));
          return;
        }
        String redirect = WorkspaceCoordinatorCommand.prepareForLaunch(userSession, targetWorkspaceUniqueId,
            request.getParameter("resource"));
        if (StringUtils.isNotBlank(redirect)) {
          do302(servletResponse, redirect);
          return;
        }
      }

      // Handle visual editor workspace context and switcher availability
      if (userSession.isLoggedIn() && resource.startsWith("/admin/visual-")) {
        List<Workspace> workspaces = WorkspaceCoordinatorCommand.findAuthorizedWorkspaces(userSession);
        WorkspaceContext workspaceContext = WorkspaceContextManager.getCurrentContext();
        long currentWorkspaceId = workspaceContext != null ? workspaceContext.workspaceId() : -1L;
        boolean hasWorkspaceSwitcher = workspaces != null && !workspaces.isEmpty();
        httpServletRequest.setAttribute("editorWorkspaceList", workspaces);
        httpServletRequest.setAttribute("editorCurrentWorkspaceId", currentWorkspaceId);
        String defaultWorkspaceUrl = WorkspaceResolutionCommand.getDefaultWorkspaceUrl();
        String editorWorkspaceDefaultUrl = defaultWorkspaceUrl;
        if (canAccessMainVisualEditor(userSession, workspaceContext, resource) && StringUtils.isNotBlank(defaultWorkspaceUrl)) {
          editorWorkspaceDefaultUrl = StringUtils.removeEnd(defaultWorkspaceUrl, "/") + resource;
        }
        httpServletRequest.setAttribute("editorWorkspaceDefaultUrl", editorWorkspaceDefaultUrl);
        httpServletRequest.setAttribute("editorWorkspaceLaunchBase", workspaceContext != null && defaultWorkspaceUrl != null ? defaultWorkspaceUrl : "");
        httpServletRequest.setAttribute("editorWorkspaceResource", resource);
        httpServletRequest.setAttribute("editorWorkspaceSwitcherAvailable", hasWorkspaceSwitcher);
      }

      // The user is fully initialized at this point
      // Continue to page rendering
      chain.doFilter(request, servletResponse);
    } finally {
      if (tenantRoutingEnabled && !isDefaultTenant) {
        WorkspaceContextManager.clear();
      }
    }
  }

  static boolean canAccessMainVisualEditor(UserSession userSession, WorkspaceContext workspaceContext, String resource) {
    if (userSession == null || !userSession.isLoggedIn()) {
      return false;
    }
    if (workspaceContext == null) {
      return canAccessVisualEditor(userSession, resource);
    }

    User workspaceUser = userSession.getUser();
    String email = workspaceUser != null ? StringUtils.trimToNull(workspaceUser.getEmail()) : null;
    if (email == null) {
      return false;
    }
    return WorkspaceContextManager.withoutWorkspace(() -> {
      User mainUser = LoadUserCommand.loadUserByEmailAddress(email);
      if (mainUser == null) {
        return false;
      }
      UserSession mainUserSession = new UserSession();
      mainUserSession.login(mainUser);
      return canAccessVisualEditor(mainUserSession, resource);
    });
  }

  private static boolean canAccessVisualEditor(UserSession userSession, String resource) {
    return switch (resource) {
      case "/admin/visual-analytics-dashboard" ->
          userSession.hasRole("admin") || userSession.hasRole("content-manager") || userSession.hasRole("community-manager");
      case "/admin/visual-web-sync" -> userSession.hasRole("admin");
      case "/admin/visual-forms-editor" ->
          (userSession.hasRole("admin") || userSession.hasRole("content-manager") || userSession.hasRole("community-manager"))
              && Permission.check("cms.visual-forms-editor.access", userSession);
      case "/admin/visual-theme-editor", "/admin/visual-workspace-editor" ->
          Permission.check("cms.visual-workspace-editor.access", userSession);
      case "/admin/visual-content-editor" -> Permission.check("cms.visual-content-editor.access", userSession);
      case "/admin/visual-crm-editor" -> Permission.check("cms.visual-crm-editor.access", userSession);
      case "/admin/visual-data-editor" -> Permission.check("cms.visual-data-editor.access", userSession);
      case "/admin/visual-document-editor" -> Permission.check("cms.visual-document-editor.access", userSession);
      case "/admin/visual-hierarchy-editor" -> Permission.check("cms.visual-hierarchy-editor.access", userSession);
      case "/admin/visual-image-editor" -> Permission.check("cms.visual-image-editor.access", userSession);
      case "/admin/visual-page-editor" -> Permission.check("cms.visual-page-editor.access", userSession);
      case "/admin/visual-scheduler-editor" -> Permission.check("cms.visual-scheduler-editor.access", userSession);
      case "/admin/visual-workflow-editor" -> Permission.check("cms.visual-workflow-editor.access", userSession);
      default -> false;
    };
  }

  static boolean isPublicAssetGetRequest(String method, String resource) {
    return ("GET".equalsIgnoreCase(method) || "HEAD".equalsIgnoreCase(method)) && resource.startsWith("/assets/");
  }

  static String oauthResource(HttpServletRequest request, String resource) {
    if (!PageServlet.WORKSPACE_LAUNCH_RESOURCE.equals(resource)) {
      return resource;
    }
    String targetWorkspaceUniqueId = StringUtils.trimToNull(request.getParameter("workspace"));
    if (targetWorkspaceUniqueId == null) {
      return resource;
    }
    String launchResource = StringUtils.trimToNull(request.getParameter("resource"));
    return resource + "?workspace=" + UrlCommand.encodeUri(targetWorkspaceUniqueId)
        + (launchResource != null ? "&resource=" + UrlCommand.encodeUri(launchResource) : "");
  }

  private static boolean allowsGuestAccess(String method, String resource) {
    if (!OAuthConfigurationCommand.isEnabled()) {
      return true;
    }
    if (!OAuthConfigurationCommand.allowsPublicAccess()) {
      return false;
    }
    if (resource.equals("/") || isPublicAssetGetRequest(method, resource)) {
      return true;
    }
    WebPage webPage = LoadWebPageCommand.loadByLink(resource);
    return webPage != null
        && webPage.getRoles() != null
        && Strings.CI.equalsAny(RoleConstants.GUEST, webPage.getRoles())
        && (webPage.getGroups() == null || webPage.getGroups().length == 0);
  }

  static boolean allowsTenantGuestAccess(String method, String resource, UserSession guestSession) {
    String publicAccess = LoadSitePropertyCommand.loadByName("site.public");
    if (publicAccess != null && !"true".equalsIgnoreCase(publicAccess)) {
      return false;
    }
    if (!OAuthConfigurationCommand.isEnabled()) {
      return true;
    }
    if (!OAuthConfigurationCommand.allowsPublicAccess() && !LoadSitePropertyCommand.loadByNameAsBoolean("site.online")) {
      return false;
    }
    if (resource.equals("/") || isPublicAssetGetRequest(method, resource)) {
      return true;
    }
    WebPage webPage = LoadWebPageCommand.loadByLink(resource);
    if (webPage != null) {
      if (!webPage.isEnabled() || !ValidateUserAccessToWebPageCommand.passesWebPageChecks(webPage, guestSession)) {
        return false;
      }
      if (StringUtils.isNotBlank(webPage.getRedirectUrl())) {
        return true;
      }
    }
    Page page = WebPageXmlLayoutCommand.retrievePageForRequest(webPage, resource);
    return page != null && WebComponentCommand.allowsUser(page, guestSession);
  }

  static boolean isStaticResource(String resource) {
    return resource.startsWith("/favicon") || resource.startsWith("/css") || resource.startsWith("/fonts")
        || resource.startsWith("/html") || resource.startsWith("/images") || resource.startsWith("/javascript")
        || resource.startsWith("/combined.css") || resource.startsWith("/combined.js");
  }

  /**
   * Restricts a request path so it can only ever be appended to the configured site URL as an absolute path on that
   * site. This keeps the path from changing the host of the redirect (a protocol-relative "//host" or a backslash
   * variant) or from splitting the response header (an embedded control character). Anything unexpected collapses to
   * the site root.
   *
   * @param requestURI the request path from HttpServletRequest.getRequestURI()
   * @return the same path when it is a plain absolute path, otherwise "/"
   */
  static String safeRedirectPath(String requestURI) {
    // Must be an absolute path; reject protocol-relative ("//host") and backslash variants a browser reads as a host
    if (requestURI == null || !requestURI.startsWith("/") || requestURI.startsWith("//") || requestURI.startsWith("/\\")) {
      return "/";
    }
    // Reject control characters, including the CR and LF that could split the response header
    for (int i = 0; i < requestURI.length(); i++) {
      char c = requestURI.charAt(i);
      if (c < 0x20 || c == 0x7f) {
        return "/";
      }
    }
    return requestURI;
  }

  private void do301(ServletResponse servletResponse, String redirectLocation) throws IOException {
    HttpServletResponse response = (HttpServletResponse) servletResponse;
    response.setHeader("Location", redirectLocation);
    response.setStatus(SC_MOVED_PERMANENTLY);
  }

  private void do302(ServletResponse servletResponse, String redirectLocation) throws IOException {
    HttpServletResponse response = (HttpServletResponse) servletResponse;
    response.setHeader("Location", redirectLocation);
    response.setStatus(SC_MOVED_TEMPORARILY);
  }

  private void do401(ServletRequest servletRequest, ServletResponse servletResponse) throws IOException {
    servletRequest.setAttribute("systemPropertyMap", LoadSitePropertyCommand.loadAsMap("system"));
    servletRequest.setAttribute("sitePropertyMap", LoadSitePropertyCommand.loadAsMap("site"));
    servletRequest.setAttribute("themePropertyMap", LoadSitePropertyCommand.loadAsMap("theme"));
    HttpServletResponse response = (HttpServletResponse) servletResponse;
    response.sendError(SC_UNAUTHORIZED);
  }

  private void do404(ServletResponse servletResponse) throws IOException {
    HttpServletResponse response = (HttpServletResponse) servletResponse;
    response.sendError(SC_NOT_FOUND);
  }

  private void do500(ServletResponse servletResponse) throws IOException {
    HttpServletResponse response = (HttpServletResponse) servletResponse;
    response.sendError(SC_INTERNAL_SERVER_ERROR);
  }

}
