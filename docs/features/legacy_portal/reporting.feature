@legacy_portal
Feature: Reporting & Analytics
  As a partner or Vijilan staff user
  I want to access reports, analytics dashboards, and LogScale/Humio queries
  So that I can monitor security events, subscription activity, and operational metrics

  # ─────────────────────────────────────────────────────────────────────────────
  # Background
  # ─────────────────────────────────────────────────────────────────────────────

  Background: Pre-requisites for Reporting & Analytics
    Given User has a valid active account on the Vijilan Partner Portal
    And User is authenticated via SSO login
    And User has at least one active subscription

  # ─────────────────────────────────────────────────────────────────────────────
  # Role-based access to Reporting section
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @unit @happy_flow
  Scenario Outline: Authorized roles can access the Reporting section
    Given User is logged in with role '<role>'
    When User navigates to the 'Reports' section
    Then The 'Reports' section is displayed and accessible
    Examples:
      | role                |
      | admin               |
      | vijilan_master      |
      | vijilan_soc         |
      | vijilan_sales       |
      | partner_master      |
      | partner_operations  |
      | partner_sales       |

  @regression @unit @unhappy_flow
  Scenario Outline: Demo and denied roles cannot generate or export reports
    Given User is logged in with role '<role>'
    When User attempts to access the 'Reports' section
    Then Access is denied or a read-only indicator is displayed
    And No report generation controls are available
    Examples:
      | role            |
      | partner_demo    |
      | partner_denied  |
      | partner_trial   |

  @regression @unit @unhappy_flow
  Scenario: Trial partner cannot access production reporting dashboards
    Given User is logged in with role 'partner_trial'
    And The partner stage is 'trial'
    When User navigates to the 'Reports' section
    Then The reporting section is restricted
    And A message indicates the account must be fully active to access reports

  @regression @unit @edge_case
  Scenario: partner_trial users are invisible in partner user list queries for report access auditing
    Given An admin user audits reporting access by reviewing the partner user list
    When The default partner user query runs without a role filter
    Then Users with role 'partner_trial' are not returned in the result set
    And The admin must apply an explicit 'partner_trial' filter to locate those users

  # ─────────────────────────────────────────────────────────────────────────────
  # On-demand Reports
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @integration @happy_flow
  Scenario: Partner master generates an on-demand report for their organization
    Given User is logged in with role 'partner_master'
    And User has at least one approved subscription
    When User selects 'Generate Report' on the Reports page
    And User selects report type 'Security Summary'
    And User selects a valid date range
    And User clicks 'Generate'
    Then The report is generated successfully
    And The report is available for download in PDF or CSV format

  @regression @integration @unhappy_flow
  Scenario: On-demand report generation fails when no subscription is active
    Given User is logged in with role 'partner_master'
    And User has no active subscriptions
    When User attempts to generate an on-demand report
    Then An error message is displayed stating no active subscriptions are available
    And No report is produced

  @regression @integration @unhappy_flow
  Scenario: On-demand report fails when the report builder service returns an error
    Given User is logged in with role 'partner_master'
    And User has an active subscription
    But The Report Builder service returns a '500 Internal Server Error'
    When User clicks 'Generate'
    Then An error message is displayed to the user
    And No report file is produced or made available for download

  @regression @integration @edge_case
  Scenario: Report builder endpoint receives a valid JSON body and returns 200
    Given The Report Builder service is running
    And A valid JSON body is submitted to the 'report/create' endpoint
    When A POST request is executed against the 'report/create' endpoint
    Then A '200 (Success)' response is returned
    And The report record is persisted in the database

  @regression @integration @edge_case
  Scenario: Report builder returns 500 on database connection error
    Given The Report Builder service is running
    And A valid JSON body is prepared for the 'report/create' endpoint
    But There is a connection error with the database
    When A POST request is executed against the 'report/create' endpoint
    Then A '500 (Internal Server Error)' response is returned

  # ─────────────────────────────────────────────────────────────────────────────
  # Scheduled Reports
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @integration @happy_flow
  Scenario: partner_master schedules a recurring weekly report
    Given User is logged in with role 'partner_master'
    And User has at least one active subscription
    When User navigates to 'Scheduled Reports'
    And User creates a new schedule with frequency 'Weekly' and day 'Monday'
    And User selects report type 'Threat Summary'
    And User provides a valid recipient email address
    And User saves the schedule
    Then The schedule is created and listed in 'Scheduled Reports'
    And A confirmation message is displayed

  @regression @integration @happy_flow
  Scenario: Scheduled report is delivered to configured recipients on the scheduled day
    Given A weekly scheduled report is configured for 'Monday'
    And The report has at least one valid recipient email
    When The scheduled report job runs on the configured day
    Then The report is generated successfully
    And The report email is delivered to all configured recipients

  @regression @integration @unhappy_flow
  Scenario: Scheduled report email is not delivered when recipient list is empty
    Given A scheduled report is configured without any recipient email
    When The scheduled report job runs
    Then The report generation is skipped or an error is logged
    And No email is dispatched

  @regression @integration @unhappy_flow
  Scenario: Scheduled report job fails when the report builder service is unavailable
    Given A scheduled report is configured and due to run
    But The Report Builder service is unavailable
    When The scheduled report job is triggered
    Then The job fails and the failure is logged
    And No report email is sent to recipients

  @regression @integration @edge_case
  Scenario: Scheduled report respects partner subscription scope and excludes inactive subscriptions
    Given A scheduled report is configured for a partner
    And The partner has one active and one expired subscription
    When The scheduled report runs
    Then The report includes data only from the active subscription
    And Expired, canceled, and deleted subscription data is excluded

  @regression @unit @edge_case
  Scenario Outline: Scheduled report is not available for non-production partner stages
    Given User is logged in with role 'partner_master'
    And The partner stage is '<stage>'
    When User navigates to 'Scheduled Reports'
    Then The schedule creation option is disabled or not displayed
    Examples:
      | stage                |
      | waiting_validation   |
      | msa_signature        |
      | waiting_verification |
      | denied               |
      | canceled             |

  # ─────────────────────────────────────────────────────────────────────────────
  # CSV Data Export
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @unit @happy_flow
  Scenario: Admin or vijilan_bills user exports CSV with full financial and CRM columns
    Given User is logged in with role '<role>'
    When User triggers the CSV export from the partner list
    Then The downloaded CSV includes columns 'QBO status', 'HubSpot ID', 'Employee Count', 'Company Owner', and 'Domain'
    Examples:
      | role          |
      | admin         |
      | vijilan_bills |

  @regression @unit @happy_flow
  Scenario: Standard Vijilan user exports CSV with base columns only
    Given User is logged in with role 'vijilan_sales'
    When User triggers the CSV export from the partner list
    Then The downloaded CSV does not include 'QBO status' or 'HubSpot ID' columns
    And Only standard partner columns are present

  @regression @unit @unhappy_flow
  Scenario: CSV export fails when the export temp directory is not writable
    Given The CSV export temp directory '/partner_portal/files/tmp/' is not writable
    When User triggers the CSV export
    Then The export fails with an appropriate error message
    And No CSV file is produced

  @regression @unit @edge_case
  Scenario: CSV export file is written to the hardcoded temp path with a timestamp in the filename
    Given The CSV export temp directory is writable
    When A CSV export is triggered
    Then The exported file is written to '/partner_portal/files/tmp/'
    And The filename includes a timestamp segment

  # ─────────────────────────────────────────────────────────────────────────────
  # Partnership Level / Tier Analytics
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @unit @happy_flow
  Scenario Outline: Partner tier is correctly calculated based on qualifying device count
    Given A partner has '<device_count>' qualifying devices of types 'Network Appliance', 'Security Appliance', or 'Server'
    When The partnership level is calculated
    Then The partner tier displayed is '<expected_tier>'
    Examples:
      | device_count | expected_tier |
      | 1            | Entry Level   |
      | 2            | Entry Level   |
      | 3            | Bronze        |
      | 4            | Bronze        |
      | 5            | Silver        |
      | 9            | Silver        |
      | 10           | Gold          |
      | 19           | Gold          |
      | 20           | Platinum      |
      | 25           | Platinum      |

  @regression @unit @unhappy_flow
  Scenario: Partner with zero qualifying devices has no tier assigned
    Given A partner has no devices of type 'Network Appliance', 'Security Appliance', or 'Server'
    When The partnership level is calculated
    Then No partnership tier is assigned or displayed

  @regression @unit @edge_case
  Scenario: Agents, Workstations, and Users do not count toward partnership tier
    Given A partner has 50 'Agent' assets, 30 'Workstation' assets, and 20 'User' assets
    And The partner has 0 qualifying device types
    When The partnership level is calculated
    Then No partnership tier is assigned
    And The non-qualifying assets are not reflected in the tier calculation

  @regression @unit @edge_case
  Scenario: Exactly 10 qualifying devices resolves to Gold tier, not Silver
    Given A partner has exactly 10 qualifying devices
    When The partnership level is calculated
    Then The partner tier is 'Gold'
    And The tier is not shown as 'Silver'

  # ─────────────────────────────────────────────────────────────────────────────
  # Active Subscription Count & Reporting Scope
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @unit @happy_flow
  Scenario: Active subscription count excludes terminal-stage contracts
    Given A partner has contracts in stages 'ongoing', 'expired', 'canceled', 'deleted', 'cancel_error', and 'cancel_request'
    When The active subscription count is calculated for reporting
    Then Only the 'ongoing' contract is counted as active
    And Contracts in 'expired', 'canceled', 'deleted', 'cancel_error', and 'cancel_request' stages are excluded

  @regression @unit @edge_case
  Scenario: Contract stuck in cancel_error is not counted as active
    Given A partner has a single contract with stage 'cancel_error'
    When The active subscription count is calculated
    Then The active subscription count is zero
    And A new subscription can be created because the limit gate sees no active subscriptions

  @regression @unit @edge_case
  Scenario: Subscription creation limit is enforced per partner stage in reporting context
    Given A partner is in 'trial' stage
    And The partner already has one QA subscription
    When The system calculates the subscription limit for the trial partner
    Then The subscription limit is '1'
    And Attempting to create a second subscription is blocked

  # ─────────────────────────────────────────────────────────────────────────────
  # LogScale / Humio Query Integration
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @integration @happy_flow
  Scenario: Partner user runs an on-demand LogScale query for their subscription
    Given User is logged in with role 'partner_master'
    And User has an active subscription with a LogScale repository
    When User navigates to the 'LogScale' query interface
    And User enters a valid query against the subscription repository
    And User clicks 'Run Query'
    Then Query results are returned and displayed
    And Results are scoped to the partner's allowed subscribers only

  @regression @integration @happy_flow
  Scenario: LogScale detection triggers a job and produces an alert ticket
    Given An active LogScale repository has an enabled alert policy
    And A detection matching the policy criteria is ingested
    When The 'HumioSQSAlertJob' processes the detection
    And The policy check passes
    And event retrieval completes successfully
    Then An alert ticket is created in the Partner Portal
    And The job status is updated to 'done'

  @regression @integration @unhappy_flow
  Scenario: LogScale API connection failure during job execution marks job as failed
    Given A detection is triggered in LogScale
    But The LogScale API is unreachable
    When The 'HumioSQSAlertJob' attempts to process the event
    Then An exception is logged in the observability repository
    And The job status is changed to 'failed'
    And The job is requeued for re-processing

  @regression @integration @unhappy_flow
  Scenario: Duplicate LogScale events produce only one alert ticket
    Given A detection is triggered in LogScale
    And The HumioSQSAlertJob processes the event
    And The policy check passes
    But Duplicate events are detected during event retrieval
    When The event retrieval step completes
    Then Only one event is produced in the LogScale repository
    And Only one alert ticket is created in the Partner Portal
    And An exception event is logged in the observability repository for the duplicate

  @regression @integration @edge_case
  Scenario: msp_master allowed_subscribers are scoped correctly in LogScale query results
    Given User is logged in with role 'msp_master'
    And The user's 'field_subscribers' contains a comma-separated list of subscriber IDs
    When User runs a LogScale query
    Then Query results are filtered to only the subscribers in the allowed_subscribers session list
    And Subscribers not in the list are not accessible

  @regression @integration @edge_case
  Scenario: msp_master with empty field_subscribers sees no subscriber data in queries
    Given User is logged in with role 'msp_master'
    And The user's 'field_subscribers' field is empty
    When User runs a LogScale query
    Then No subscriber data is returned
    And The allowed_subscribers session list is empty

  # ─────────────────────────────────────────────────────────────────────────────
  # Analytics Dashboards
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @integration @happy_flow
  Scenario: Vijilan user views the Operations Dashboard with correct metric windows
    Given User is logged in as a 'Vijilan' user
    When User navigates to 'Operations > Dashboard'
    Then The heatmap graphic covers the past 7 days excluding today
    And The heatmap contains exactly 168 hourly squares
    And The 'Open Incidents' graph shows data from the last 24 hours
    And The 'Top 10 Issues' panel shows data from the last 24 hours
    And The 'Top 10 Subscribers' panel shows data from the last 24 hours

  @regression @integration @happy_flow
  Scenario: Dashboard issue count matches Issues page count when filtered by team
    Given User is on 'Operations > Dashboard'
    And The dashboard displays an issue count for team 'soc'
    When User navigates to the 'Issues' page and filters by 'team = soc'
    Then The issue count on the Issues page matches the count shown on the dashboard

  @regression @integration @unhappy_flow
  Scenario: Dashboard displays an error message when Aurora query connection fails
    Given User is on 'Operations > Dashboard'
    But There is a connection error with Aurora
    When User reloads the page
    Then An error message is displayed to the user
    And No stale metrics are rendered silently

  @regression @integration @happy_flow
  Scenario Outline: Dashboard subscriber filter updates all widgets
    Given User is on 'Operations > Dashboard'
    When User selects '<subscriber>' from the Subscriber filter
    And User clicks 'Apply'
    Then All dashboard widgets refresh
    And All widgets display only data related to '<subscriber>'
    Examples:
      | subscriber    |
      | Subscriber A  |
      | Subscriber B  |

  @regression @integration @happy_flow
  Scenario Outline: Dashboard relative time filter updates all widgets
    Given User is on 'Operations > Dashboard'
    When User selects '<relative_time>' from the time filter
    And User clicks 'Apply'
    Then All dashboard widgets refresh
    And All widgets display only data within the '<relative_time>' window
    Examples:
      | relative_time       |
      | Last 1 day - 24h    |
      | Last 7 days - 168h  |
      | Last 14 days - 336h |

  @regression @unit @happy_flow
  Scenario: Operations Dashboard Open Incidents table contains required columns
    Given User is on 'Operations > Dashboard'
    When User scrolls to the 'Open Incidents' table
    Then The table displays the 'ID' column
    And The table displays the 'Subject' column
    And The table displays the 'Company' column
    And The table displays the 'Created' column
    And The table displays the 'Team' column
    And The table displays the 'Last Update' column

  # ─────────────────────────────────────────────────────────────────────────────
  # LogScale Dashboard Templates
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @integration @happy_flow
  Scenario Outline: Partner creates a LogScale dashboard template for a supported product
    Given User is logged in as a 'Partner' user
    And User navigates to 'Dashboard Templates'
    And User has an active '<product_template>' subscription
    When User selects to create a new template for '<product_template>'
    And User provides a valid 'company_id'
    And User proceeds with the dashboard creation
    Then The '<product_template>' dashboard template is created successfully
    And A LogScale repository is created for the subscription
    Examples:
      | product_template    |
      | Akamai              |
      | Cisco Duo           |
      | Cisco Umbrella      |
      | Google Workspace    |
      | Google Audit        |
      | Mimecast            |
      | Okta                |
      | Proofpoint          |
      | Crowdstrike         |
      | Sentinel One        |
      | Sophos              |
      | Microsoft Defender  |
      | Microsoft Office365 |
      | Microsoft Entra Id  |

  @regression @integration @unhappy_flow
  Scenario: Dashboard template creation fails when Revamp API is unreachable
    Given User is logged in as a 'Partner' user
    And User navigates to 'Dashboard Templates'
    But There is a connection error with the Revamp API
    When User attempts to create a new dashboard template
    And User provides a valid 'company_id'
    And User proceeds with the dashboard creation
    Then An error message is displayed indicating the dashboard could not be created
    And No LogScale repository is created or modified

  # ─────────────────────────────────────────────────────────────────────────────
  # User Activity History Reporting
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @unit @happy_flow
  Scenario Outline: User activity history records login, logout, and failed login events
    Given A partner user account exists on the portal
    When The user performs a '<event_type>' action
    Then The '<event_type>' event is recorded in the user activity history
    Examples:
      | event_type    |
      | login         |
      | logout        |
      | login_failed  |

  @regression @unit @edge_case
  Scenario: Non-session watchdog events are not recorded in user activity history
    Given A watchdog event of type 'cron_run' is emitted by the system
    When The activity history processor evaluates the event
    Then The event is not written to the user activity history
    And Only 'Session opened', 'Session closed', and 'attempt failed' events are stored

  # ─────────────────────────────────────────────────────────────────────────────
  # Partner Logo Export (Batch/Reporting Context)
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @unit @happy_flow
  Scenario: Logo export processes only approved and active partners
    Given The logo export job is triggered
    When The job queries for eligible partners
    Then Only partners with 'partner_status = 1' and 'partner_stage = approved' are processed
    And Partner logos are exported to '/var/www/html/v1/download/partner_logos/source/'

  @regression @unit @unhappy_flow
  Scenario Outline: Logo export excludes partners in non-approved stages
    Given A partner exists with stage '<stage>' and status '1'
    When The logo export job runs
    Then The partner is not included in the export
    Examples:
      | stage                |
      | trial                |
      | waiting_validation   |
      | msa_signature        |
      | denied               |
      | canceled             |

  @regression @unit @edge_case
  Scenario: Logo export fails when the target directory does not exist
    Given The logo export destination directory '/var/www/html/v1/download/partner_logos/source/' does not exist
    When The logo export job runs
    Then The job fails with an appropriate error
    And No logos are written

  # ─────────────────────────────────────────────────────────────────────────────
  # QBO (QuickBooks Online) Financial Reporting Access
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @unit @happy_flow
  Scenario: QBO payment status is visible only to admin and vijilan_bills users
    Given User is logged in with role '<role>'
    When User views the partner list
    Then QBO credit card status icons are displayed for each partner
    Examples:
      | role          |
      | admin         |
      | vijilan_bills |

  @regression @unit @unhappy_flow
  Scenario: vijilan_sales user cannot see QBO payment status on the partner list
    Given User is logged in with role 'vijilan_sales'
    When User views the partner list
    Then QBO payment status icons are not displayed
    And No QuickBooks financial data is exposed

  @regression @unit @edge_case
  Scenario: QBO customer profile link uses the hardcoded company ID 'c40'
    Given An admin user views a partner's QBO profile link
    When The QBO customer link is rendered
    Then The link URL contains the hardcoded QBO company identifier 'c40'
