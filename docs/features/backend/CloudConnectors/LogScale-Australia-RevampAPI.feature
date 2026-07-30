Feature: Dual-server LogScale routing (US + Australia)

  Background:
    Given the system has two LogScale servers configured
    And the "us" server is available at "{LOGSCALE_URL}"
    And the "au" server is available at "{LOGSCALE_AU_URL}"

  # ── Configuration ────────────────────────────────────────────────────────
  Scenario: Australian server configuration is loaded correctly
    Given the environment variables LOGSCALE_AU_URL and LOGSCALE_AU_TOKEN are defined
    When the system initializes
    Then the config "logscale.servers.au.url" should return the value of LOGSCALE_AU_URL
    And the config "logscale.servers.au.token" should return the value of LOGSCALE_AU_TOKEN

  # ── Routing by company ────────────────────────────────────────────────────

  Scenario: Company associated with the Australian server sends logs to the correct server
    Given the company "ACME AU" is linked to the SIEM with region "au"
    When a log is generated for the company "ACME AU"
    Then the SendLogsToLogScaleJob should use the Australian server URL
    And the job should NOT send to the US server

  Scenario: Company associated with the US server continues sending to the US server
    Given the company "ACME US" is linked to the SIEM with region "us"
    When a log is generated for the company "ACME US"
    Then the SendLogsToLogScaleJob should use the US server URLs

  # ── Connector creation ────────────────────────────────────────────────────
  Scenario: Connector creation for an Australian company uses the Australian server
    Given the company "ACME AU" is linked to the SIEM "au"
    When a new connector is created for the company "ACME AU"
    Then the repository should be created on the Australian LogScale server
    And the ingest token should be generated on the Australian server
    And the parser should be synced on the Australian server

  Scenario: Connector creation for a US company uses the US server
    Given the company "ACME US" is linked to the SIEM "us"
    When a new connector is created for the company "ACME US"
    Then the repository should be created on the US LogScale server

  # ── Parser synchronization ────────────────────────────────────────────────
  Scenario Outline: SyncLogScaleParserJob syncs the parser to the correct server
    Given the HumioParser "parser-acme" belongs to a CompanySiem with region "<server_region>"
    When the SyncLogScaleParserJob is executed for "parser-acme"
    Then the GraphQL mutation should be sent to the "<server_region>" server
    Examples:
      | server_region |
      | au            |
      | us            |

  Scenario Outline: Server failure triggers error logging and retries
    Given the "<server_region>" Logscale is returning a 503 error
    When the SendLogsToLogScaleJob attempts to send logs for an "ACME <server_region>" subscription
    Then the job should retry up to 3 times with exponential backoff
    And after exhausting all attempts it should log the error to the system log
    Examples:
      | server_region |
      | au            |
      | us            |

# repository removal
  Scenario Outline: AutoRemoveLogScaleRepositoriesJob removes the repository from the correct server
    Given the repository "repo-acme" exists on the "<server_region>" Logscale server
    And the company's contract has been cancelled
    When the AutoRemoveLogScaleRepositoriesJob is executed
    Then "repo-acme" should be removed from the "<server_region>" server
    And the repository should NOT be looked up on the "<other_server>" server
    Examples:
      | server_region | other_server |
      | au            | us           |
      | us            | au           |