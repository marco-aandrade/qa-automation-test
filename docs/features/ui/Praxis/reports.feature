Feature: Reports
  As a SOC engineer or analyst
  I need to generate, schedule, and share security reports
  So that partners and customers can track security posture over time

  Background:
    Given the user is authenticated as an analyst or above

  # ---------------------------------------------------------------------------
  # Report list
  # ---------------------------------------------------------------------------

  Scenario: User lists all available reports
    When they GET "/api/v1/reports"
    Then the response status is 200
    And the list contains report objects with name, created_at, and status

  Scenario: Reports list is tenant-scoped
    Given the user has role "partner_admin" scoped to partner_id 42
    When they GET "/api/v1/reports"
    Then only reports belonging to partner 42 are returned

  # ---------------------------------------------------------------------------
  # Report creation and detail
  # ---------------------------------------------------------------------------

  Scenario: User creates a new report from the builder
    When they POST to "/api/v1/reports" with {"name": "Monthly Threat Summary", "layout_json": {...}, "filters": {"date_range": "last_30_days"}}
    Then the response status is 201
    And the report object is returned with an ID and status "draft"

  Scenario: User retrieves a report by ID
    Given report #15 exists
    When they GET "/api/v1/reports/15"
    Then the response status is 200
    And the report detail includes layout_json, filters, and schedule configuration

  # ---------------------------------------------------------------------------
  # Report templates (catalog)
  # ---------------------------------------------------------------------------

  Scenario: User browses the report template catalog
    When they GET "/api/v1/portal/reports"
    Then the response lists available report templates with name, category, and description

  Scenario: Vijilan admin creates a new report template
    Given the user is a Vijilan-tier admin
    When they POST to the report template management endpoint with a new template definition
    Then the template appears in the catalog for all tenants

  Scenario: Platform admin can edit report templates
    Given report template #3 exists
    When a platform admin updates the template layout
    Then the updated layout applies to all future reports using that template

  # ---------------------------------------------------------------------------
  # Report scheduling
  # ---------------------------------------------------------------------------

  Scenario: User schedules a report for weekly delivery
    Given report #15 exists
    When they configure a schedule with cron "0 8 * * 1" (every Monday at 8am) and recipients ["ciso@partner.com"]
    Then a ReportSchedule is created
    And the report is queued for generation every Monday at 8am

  Scenario: Disabling a report schedule stops future sends
    Given a report schedule is enabled for report #15
    When the user disables the schedule
    Then no further report runs are queued

  Scenario: Scheduled report generates and sends output
    Given report #15 has an active schedule
    When the cron fires at the scheduled time
    Then a ReportOutput record is created with rendered_html
    And the report is sent to the configured recipients

  # ---------------------------------------------------------------------------
  # Report builder (canvas)
  # ---------------------------------------------------------------------------

  Scenario: User adds a metric tile to the report canvas
    Given the user is on the report builder at "/reports/builder"
    When they select a "metric tile" from the tile palette and drop it on the canvas
    Then the tile appears on the canvas with a configuration panel

  Scenario: User configures a chart tile with a data source
    Given a chart tile is on the canvas
    When the user selects data source "detections by severity" and a time range of "last 7 days"
    Then the tile previews the chart with live data

  Scenario: Report canvas preserves layout across save and reload
    Given the user has arranged 4 tiles on the canvas
    When they save the report
    And reload the page
    Then the tiles appear in the same positions with the same configuration

  Scenario: User removes a tile from the canvas
    Given the report canvas has 3 tiles
    When the user deletes one tile
    Then only 2 tiles remain on the canvas and the report is saved

  # ---------------------------------------------------------------------------
  # Portal bridge reports
  # ---------------------------------------------------------------------------

  Scenario: Partner user accesses portal reports
    Given the user has a valid Portal JWT with role "partner_admin"
    When they GET "/api/v1/portal/reports"
    Then the response status is 200
    And reports are scoped to partner 42

  Scenario: Vijilan-admin can see reports across all partners
    Given the user has role "vijilan_analyst"
    When they GET "/api/v1/portal/reports"
    Then reports from multiple partners may be returned

  # ---------------------------------------------------------------------------
  # Results view
  # ---------------------------------------------------------------------------

  Scenario: User views the result of a generated report
    Given a ReportOutput exists for report #15
    When they GET the report result page at "/reports/catalog/result?report_id=15"
    Then the rendered HTML report is displayed

  Scenario: Report result includes all configured tiles with data
    Given report #15 has 3 tiles configured
    When the report is rendered
    Then all 3 tiles appear with non-empty data in the output HTML
