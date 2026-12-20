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
package com.zeroio.platform.infrastructure.persistence.tenant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.sql.Connection;
import java.sql.Statement;

import javax.sql.DataSource;

import org.h2.jdbcx.JdbcDataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.github.rajkowski.database.DB;
import com.github.rajkowski.database.TenantRegistry;
import com.simisinc.platform.infrastructure.persistence.SitePropertyRepository;
import com.zeroio.platform.application.cms.WorkspaceResolutionCommand;
import com.zeroio.platform.application.login.WorkspaceAccessCommand;
import com.zeroio.platform.domain.model.tenant.Workspace;
import com.zeroio.platform.infrastructure.database.WorkspaceContextManager;

class WorkspaceTenantRepositoryTest {

  private DataSource dataSource;

  @BeforeEach
  void setUp() throws Exception {
    JdbcDataSource source = new JdbcDataSource();
    source.setURL("jdbc:h2:mem:tenant_" + System.nanoTime() + ";MODE=PostgreSQL;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE");
    source.setUser("sa");
    dataSource = source;
    DB.setDataSource(dataSource);
    DB.setTenantRegistry(new TenantRegistry());
    try (Connection connection = dataSource.getConnection(); Statement statement = connection.createStatement()) {
      statement.execute(
          "CREATE TABLE workspaces (workspace_id BIGINT PRIMARY KEY, workspace_unique_id VARCHAR(255) UNIQUE NOT NULL, name VARCHAR(255), site_url VARCHAR(512), canonical_domain VARCHAR(255), file_root VARCHAR(1024), active BOOLEAN, owner BIGINT, description VARCHAR(255), department VARCHAR(255), show_in_catalog BOOLEAN, created_by BIGINT, modified_by BIGINT, created TIMESTAMP, modified TIMESTAMP)");
      statement.execute(
          "CREATE TABLE site_properties (property_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, property_order INT, property_label VARCHAR(255), property_name VARCHAR(255) UNIQUE, property_value VARCHAR(1024), property_type VARCHAR(255))");
      statement.execute("CREATE TABLE users (user_id BIGINT PRIMARY KEY, first_name VARCHAR(255), last_name VARCHAR(255), email VARCHAR(255))");
      statement.execute(
          "CREATE TABLE workspace_domains (workspace_domain_id BIGINT PRIMARY KEY, workspace_id BIGINT, host_pattern VARCHAR(255), wildcard BOOLEAN, active BOOLEAN)");
      statement.execute("CREATE TABLE workspace_access_grants (workspace_id BIGINT, user_id BIGINT, active BOOLEAN)");
      statement.execute("CREATE TABLE pool_databases (pool_database_id BIGINT PRIMARY KEY)");
      statement.execute("CREATE TABLE workspace_data_sources (workspace_id BIGINT PRIMARY KEY REFERENCES workspaces(workspace_id), pool_database_id BIGINT REFERENCES pool_databases(pool_database_id))");
      statement.execute("INSERT INTO pool_databases VALUES (10), (20)");
      statement.execute(
          "INSERT INTO workspaces (workspace_id, workspace_unique_id, name, site_url, canonical_domain, file_root, active, show_in_catalog) VALUES (1, 'exact-workspace', 'Exact', 'https://exact.example.com', 'exact.example.com', '/var/cms/exact', TRUE, TRUE), (2, 'wildcard-workspace', 'Wildcard', 'https://wild.example.com', 'wild.example.com', '/var/cms/wildcard', TRUE, FALSE), (3, 'inactive-workspace', 'Inactive', 'https://inactive.example.com', 'inactive.example.com', '/var/cms/inactive', FALSE, TRUE)");
      statement.execute(
          "INSERT INTO workspace_domains VALUES (1, 1, 'exact.example.com', FALSE, TRUE), (2, 2, '*.example.com', TRUE, TRUE), (3, 3, 'inactive.example.com', FALSE, TRUE)");
      statement.execute("INSERT INTO workspace_access_grants VALUES (1, 10, TRUE), (2, 10, TRUE)");
      statement.execute(
          "INSERT INTO site_properties (property_order, property_name, property_value) VALUES (1, 'site.name', 'Exact'), (2, 'site.description', 'Original')");
    }
  }

  @AfterEach
  void tearDown() {
    WorkspaceContextManager.clear();
    DB.setTenantRegistry(new TenantRegistry());
  }

  @Test
  void exactMappingWinsOverWildcardAndInactiveWorkspaceDoesNotResolve() {
    assertEquals(1, WorkspaceResolutionCommand.resolveWorkspace("exact.example.com").getId());
    assertEquals(2, WorkspaceResolutionCommand.resolveWorkspace("child.example.com").getId());
    assertNull(WorkspaceResolutionCommand.resolveWorkspace("inactive.example.com"));
  }

  @Test
  void accessLookupFiltersByActiveGrant() {
    Workspace workspace = WorkspaceRepository.findById(1);
    assertEquals(2, WorkspaceAccessCommand.findAuthorizedWorkspaces(10).size());
    assertFalse(WorkspaceAccessCommand.hasAccess(11, workspace));
  }

  @Test
  void workspaceRecordIncludesConfiguredFileRoot() {
    Workspace workspace = WorkspaceRepository.findById(1);

    assertEquals("/var/cms/exact", workspace.getFileRoot());
    assertEquals("exact-workspace", workspace.getUniqueId());
  }

  @Test
  void workspaceCanBeFoundByUniqueId() {
    Workspace workspace = WorkspaceRepository.findByUniqueId("wildcard-workspace");

    assertEquals(2, workspace.getId());
    assertEquals("wildcard-workspace", workspace.getUniqueId());
  }

  @Test
  void activeCatalogLookupFiltersAtDatabase() {
    WorkspaceSpecification activeSpecification = new WorkspaceSpecification();
    activeSpecification.setActiveOnly(true);
    WorkspaceSpecification catalogSpecification = new WorkspaceSpecification();
    catalogSpecification.setActiveOnly(true);
    catalogSpecification.setShowInCatalog(true);

    assertEquals(2, WorkspaceRepository.findAll(activeSpecification).size());
    assertEquals(1, WorkspaceRepository.findAll(catalogSpecification).size());
    assertEquals(1, WorkspaceRepository.findAll(catalogSpecification).get(0).getId());
  }

  @Test
  void workspaceDatasourceMappingCanBeAssignedAndReplaced() {
    assertEquals(-1, WorkspaceRepository.findById(1).getPoolDatabaseId());
    assertTrue(WorkspaceRepository.saveDataSourceMapping(1, 10));
    assertEquals(10, WorkspaceRepository.findById(1).getPoolDatabaseId());
    assertTrue(WorkspaceRepository.saveDataSourceMapping(1, 20));
    assertEquals(20, WorkspaceRepository.findByUniqueId("exact-workspace").getPoolDatabaseId());
    assertEquals(20, WorkspaceRepository.findByCanonicalDomain("exact.example.com").getPoolDatabaseId());
    assertEquals(20, WorkspaceRepository.findActiveByCanonicalDomain("exact.example.com").getPoolDatabaseId());
    assertEquals(20, WorkspaceRepository.findAllActive().get(0).getPoolDatabaseId());
    assertEquals(20, WorkspaceRepository.findActiveWorkspacesByUserId(10).get(0).getPoolDatabaseId());
    assertEquals(-1, WorkspaceRepository.findById(2).getPoolDatabaseId());
  }

  @Test
  void workspaceDetailsAreSavedToTenantSiteProperties() {
    DB.getTenantRegistry().register("1", dataSource);
    Workspace workspace = WorkspaceRepository.findById(1);
    workspace.setName("Updated workspace");
    workspace.setDescription("Updated description");

    assertSame(workspace, WorkspaceRepository.save(workspace));

    assertEquals("Updated workspace", WorkspaceRepository.findById(1).getName());
    WorkspaceContextManager.withWorkspace(1, workspace.getCanonicalDomain(), workspace.getFileRoot(), () -> {
      assertEquals("Updated workspace", SitePropertyRepository.findByName("site.name").getValue());
      assertEquals("Updated description", SitePropertyRepository.findByName("site.description").getValue());
    });
  }

  @Test
  void workspaceScopeActivatesTenantDatasourceAndCleansUp() {
    DB.getTenantRegistry().register("1", dataSource);
    WorkspaceContextManager.withWorkspace(1, "exact.example.com", "/var/cms/exact", () -> {
      assertEquals(1, WorkspaceContextManager.getCurrentContext().workspaceId());
      assertEquals("/var/cms/exact", WorkspaceContextManager.getCurrentContext().fileRoot());
      assertSame(dataSource, DB.getDataSource());
    });
    assertNull(WorkspaceContextManager.getCurrentContext());
    assertNull(DB.getTenantId());
  }
}
