Feature: Assets and Devices
  As a SOC analyst with Portal access
  I need to manage the asset inventory
  So that I can understand scope and impact during investigations

  Background:
    Given the user is authenticated with a valid Portal JWT (tier: vijilan or partner)

  # ---------------------------------------------------------------------------
  # Asset list and filters
  # ---------------------------------------------------------------------------

  Scenario: Analyst lists all assets
    When they GET "/api/v1/portal/assets"
    Then the response status is 200
    And the response contains a list of asset objects with name, type, and status

  Scenario: Analyst filters assets by type
    When they GET "/api/v1/portal/assets?type=server"
    Then only server-type assets are returned

  Scenario: Analyst views asset statistics
    When they GET "/api/v1/portal/assets/stats"
    Then the response returns asset counts grouped by type and status

  Scenario: Analyst views available asset filters
    When they GET "/api/v1/portal/assets/filters"
    Then the response returns available filter options (types, statuses, owners)

  Scenario: Analyst views filter options for creating a new asset
    When they GET "/api/v1/portal/assets/create/filters"
    Then the response returns allowed types and owners for asset creation

  Scenario: Analyst retrieves field schema for a specific asset type
    Given asset type_id "endpoint" exists
    When they GET "/api/v1/portal/assets/create/endpoint/fields"
    Then the response returns the field schema for creating an endpoint asset

  # ---------------------------------------------------------------------------
  # Asset detail
  # ---------------------------------------------------------------------------

  Scenario: Analyst retrieves a specific asset
    Given asset #101 exists and is in scope
    When they GET "/api/v1/portal/assets/101"
    Then the response status is 200
    And the asset detail includes name, type, owner, status, and configuration

  Scenario: Out-of-scope asset returns 404
    Given asset #9999 belongs to a different partner
    When a partner-tier user GETs "/api/v1/portal/assets/9999"
    Then the response status is 404

  # ---------------------------------------------------------------------------
  # Asset events
  # ---------------------------------------------------------------------------

  Scenario: Analyst views security events for a specific asset
    Given asset #101 has associated security events
    When they GET "/api/v1/portal/assets/101/events"
    Then the response returns a chronological list of events for that asset

  # ---------------------------------------------------------------------------
  # Asset creation and management
  # ---------------------------------------------------------------------------

  Scenario: Analyst creates a new asset
    When they POST to "/api/v1/portal/assets" with valid asset data
    Then the response status is 201
    And the new asset appears in the assets list

  Scenario: Asset creation validates required fields
    When they POST to "/api/v1/portal/assets" with missing required fields
    Then the response status is 422

  Scenario: Analyst bulk-activates multiple assets
    Given assets #10, #11, #12 are currently inactive
    When they PATCH "/api/v1/portal/assets/bulk/activate" with {"asset_ids": [10, 11, 12]}
    Then the response status is 200
    And all three assets are marked as active

  Scenario: Analyst bulk-removes multiple assets
    Given assets #13, #14 are no longer in use
    When they PATCH "/api/v1/portal/assets/bulk/remove" with {"asset_ids": [13, 14]}
    Then the response status is 200
    And the assets are deactivated or removed from the inventory

  # ---------------------------------------------------------------------------
  # Discovery and import
  # ---------------------------------------------------------------------------

  Scenario: Analyst triggers asset discovery
    When they POST to "/api/v1/portal/assets/discover" with discovery scope parameters
    Then the response status is 202
    And the discovery is queued; PendingDiscovery records are created

  Scenario: Analyst imports assets from a file or external source
    When they POST to "/api/v1/portal/assets/import" with an asset list payload
    Then the response status is 202
    And the import is processed and assets are created

  # ---------------------------------------------------------------------------
  # Asset items (lower-level inventory)
  # ---------------------------------------------------------------------------

  Scenario: Analyst lists asset items
    When they GET "/api/v1/portal/asset-items"
    Then the response status is 200
    And the list contains asset-item level detail (components, licenses, configurations)

  Scenario: Analyst views asset item filters
    When they GET "/api/v1/portal/asset-items/filters"
    Then available filter options for asset items are returned

  Scenario: Analyst exports asset items as CSV
    When they GET "/api/v1/portal/assets/export.csv"
    Then the response content-type is "text/csv"
    And the CSV contains all assets in scope

  # ---------------------------------------------------------------------------
  # Devices (Portal bridge)
  # ---------------------------------------------------------------------------

  Scenario: Analyst lists managed devices
    When they GET "/api/v1/portal/devices"
    Then the response status is 200
    And the response lists devices with type, OS, and last-seen timestamp

  Scenario: Device list respects tenant scope
    Given the user has role "partner_admin" scoped to partner_id 42
    When they GET "/api/v1/portal/devices"
    Then only devices belonging to partner 42 are returned

  # ---------------------------------------------------------------------------
  # Tenant scope for assets
  # ---------------------------------------------------------------------------

  Scenario: Partner-tier user sees only their partner's assets
    Given the user has role "partner_admin" scoped to partner_id 42
    When they GET "/api/v1/portal/assets"
    Then all returned assets belong to partner_id 42

  Scenario: Vijilan-tier user can see assets across all partners
    Given the user has role "vijilan_analyst"
    When they GET "/api/v1/portal/assets"
    Then assets from multiple partners may be returned
