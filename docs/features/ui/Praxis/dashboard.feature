Feature: Dashboard and Mission Control
  As a SOC analyst or manager
  I need to see real-time and historical security metrics
  So that I can monitor the health of operations and prioritize work

  Background:
    Given the user is authenticated as a Praxis analyst

  # ---------------------------------------------------------------------------
  # Main dashboard
  # ---------------------------------------------------------------------------

  Scenario: Analyst loads the main dashboard
    When they navigate to "/dashboard"
    Then the page renders with the configured tile layout
    And each tile shows non-empty metric data

  Scenario: Vijilan-tier user sees cross-tenant metrics
    Given the user has role "vijilan_analyst"
    When they load the dashboard
    Then the metrics aggregate data across all partner tenants

  Scenario: Partner-tier user sees only their tenant's metrics
    Given the user has role "partner_admin" for partner 42
    When they load the dashboard
    Then all metrics are filtered to partner 42's scope

  # ---------------------------------------------------------------------------
  # Dashboard customization
  # ---------------------------------------------------------------------------

  Scenario: User customizes their dashboard layout
    Given the user is on the dashboard
    When they open the customization drawer and add a "Detection Volume" tile
    Then the tile is added to their personal layout
    And the layout persists after page reload

  Scenario: User reorders dashboard tiles
    Given the dashboard has 3 tiles
    When the user drags tile B before tile A
    Then the new order is saved in DashboardLayout.layout_json

  Scenario: User resets dashboard to default layout
    Given the user has a customized layout
    When they click "Reset to Default" in the customization drawer
    Then the layout reverts to the system default

  Scenario: Per-user layouts are isolated
    Given user A has a custom dashboard layout
    When user B loads the dashboard
    Then user B sees their own layout (not user A's)

  # ---------------------------------------------------------------------------
  # Dashboard metrics content
  # ---------------------------------------------------------------------------

  Scenario: Dashboard shows open detection count
    Given there are 15 open detections in scope
    When the user loads the dashboard
    Then the "Open Detections" tile shows count 15

  Scenario: Dashboard shows critical case count
    Given there are 3 critical open cases
    When the user loads the dashboard
    Then the "Critical Cases" tile shows count 3

  Scenario: Dashboard shows SLA breach rate
    Given 2 out of 10 cases this week have breached SLA
    When the user loads the dashboard
    Then the SLA tile shows a breach rate of 20%

  # ---------------------------------------------------------------------------
  # Mission Control
  # ---------------------------------------------------------------------------

  Scenario: Analyst loads Mission Control real-time view
    When they navigate to "/dashboard/mission-control"
    Then the page renders with live SOC KPIs

  Scenario: Mission Control shows MTTR (mean time to respond)
    Given cases have been resolved this week with varying resolution times
    When the user views Mission Control
    Then the MTTR metric is calculated correctly as the average resolution time

  Scenario: Mission Control shows analyst workload distribution
    When the user views Mission Control
    Then a breakdown of open cases per assigned analyst is shown

  Scenario: Mission Control updates in near real-time
    Given Mission Control is open
    When a new critical detection arrives
    Then the "Open Criticals" counter updates without a full page reload

  Scenario: Vijilan admin sees mission control across all partners
    Given the user has role "vijilan_analyst"
    When they load Mission Control
    Then the KPIs aggregate data for all partner tenants

  # ---------------------------------------------------------------------------
  # API data
  # ---------------------------------------------------------------------------

  Scenario: Dashboard data endpoint returns metrics for current user's scope
    When they GET "/api/v1/dashboard"
    Then the response status is 200
    And the payload contains keys: open_detections, open_cases, critical_cases, sla_breach_rate

  Scenario: Mission Control endpoint returns live SOC metrics
    When they GET "/api/v1/mission-control"
    Then the response status is 200
    And the payload contains: active_analysts, mttr_hours, critical_open, queue_depth

  # ---------------------------------------------------------------------------
  # Customer health (admin)
  # ---------------------------------------------------------------------------

  Scenario: Platform admin views customer health scores
    Given the user is a platform admin
    When they GET "/api/v1/customer-health"
    Then the response returns a list of customers with health scores and trending indicators

  Scenario: Customer health score degrades when SLA is breached
    Given a customer has had 3 SLA breaches in the last 7 days
    When the health score is recalculated
    Then the customer's health score decreases
    And the trend indicator shows "degrading"
