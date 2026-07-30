Feature: Praxis x Portal Architecture Validation

  Scenario: Ensure communication only via API
    Given the Portal needs to access data from Praxis
    When a request is made
    Then it must occur exclusively through the versioned API
    And there must be no direct access to the Praxis database

  Scenario: Ensure API versioning
    Given a new version of the Praxis API
    When the Portal consumes endpoints
    Then the contract must remain compatible
    And breaking changes must be versioned

  Scenario: Praxis as the sole inventory source
    Given a tenant with monitored assets
    When the Portal displays inventory
    Then the data must come exclusively from Praxis via API

  Scenario: Consistency between Portal and Praxis
    Given asset data in Praxis
    When the Portal queries that data
    Then the displayed values must be identical

  Scenario: Invoice generation in Portal
    Given usage data provided by Praxis
    When the billing cycle is executed
    Then the invoice must be generated exclusively in the Portal

  Scenario: Data reconciliation
    Given a tenant with 200 contracted users
    And 247 monitored users
    When the Portal performs reconciliation
    Then it must show 47 unbilled users

  Scenario: Multi-tenant isolation
    Given multiple tenants
    When data is queried
    Then no tenant must access another tenant's data

  Scenario: Praxis API failure
    Given the Praxis API is unavailable
    When the Portal attempts to access data
    Then the system must handle the error gracefully

  Scenario: Tenant A cannot access Tenant B data
    Given tenant A has usage data
    And tenant B has distinct data
    When tenant A requests /tenants/B/usage
    Then it must receive an authorization error (403 or 404)
    And no data from tenant B must be returned

  Scenario: A tenant token cannot access another tenant
    Given a valid token for tenant A
    When it attempts to access tenant B's data
    Then access must be denied

  Scenario: Billing does not mix data between tenants
    Given tenant A with 100 users
    And tenant B with 300 users
    When invoices are generated
    Then tenant A receives a charge based on 100
    And tenant B receives a charge based on 300

  Scenario: Reconciliation per tenant
    Given tenant A has a discrepancy
    And tenant B does not
    When the Portal displays reconciliation
    Then only tenant A must show a difference

  Scenario: Simultaneous updates from multiple tenants
    Given multiple tenants sending events at the same time
    When Praxis processes the events
    Then each tenant must keep its data isolated
    And there must be no mixing of counts

  Scenario: Cache does not share data between tenants
    Given response cache is enabled
    When tenant A makes a request
    And tenant B makes the same request
    Then responses must differ according to the tenant
    And there must be no data leakage between tenants
