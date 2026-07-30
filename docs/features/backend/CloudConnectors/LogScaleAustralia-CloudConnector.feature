Feature: Cloud Connector — Log Ingestion Routing to LogScale Australia

  Background:
    Given the system has two LogScale ingest endpoints configured
    And the "us" ingest endpoint is "{LOGSCALE_URL}/api/v1/ingest/humio-unstructured"
    And the "au" ingest endpoint is "{LOGSCALE_AU_URL}/api/v1/ingest/humio-unstructured"
    And the connector vendor is irrelevant to server routing

  # ── Success: Subscription routing ─────────────────────────────────────────
  Scenario Outline: Connector sends logs to the correct LogScale server based on subscription
    Given a company has an active subscription linked to the "<server_region>" LogScale server
    And the connector credentials carry the "<server_region>" LogScale URL and ingest token
    When the CloudConnectorJob processes and sends logs for that company
    Then the NewLogScaleConnection should be built with the "<server_region>" ingest URL
    And the ingest token used should belong to the "<server_region>" repository
    And the logs should NOT be sent to the "<other_server>" server
    Examples:
      | server_region | other_server |
      | au            | us           |
      | us            | au           |

  Scenario Outline: All connector vendors route to the correct server for AU subscriptions
    Given a company has an active subscription linked to the "<server_region>" LogScale server
    And a "<vendor>" connector is active for that company
    When the CloudConnectorJob executes for the "<vendor>" connector
    Then the "<vendor>" logs should be ingested at the "<server_region>" ingest endpoint
    And the parser name and version are sent as metadata regardless of server
    Examples:
      | server_region | vendor                |
      | au            | akamai                |
      | au            | aws_cloudtrail        |
      | au            | azure_audit_logs      |
      | au            | cisco_duo             |
      | au            | cisco_umbrella        |
      | au            | crowdstrike           |
      | au            | google_workspace      |
      | au            | microsoft_defender    |
      | au            | microsoft_entra_id    |
      | au            | okta                  |
      | au            | sentinelone           |
      | au            | sophos_edr            |

  Scenario: Connector status is set to ONLINE after successful log ingestion to AU
    Given a company has a subscription on the "au" server
    And the CloudConnectorJob processes logs successfully
    When the logs are sent to the AU ingest endpoint
    Then the connector status should be updated to "online" in Revamp
    And a heartbeat should be sent with the correct log count, start time, and end time

  Scenario: Connector self-reschedules correctly when behind, preserving AU routing
    Given a company has a subscription on the "au" server
    And the connector is flagged as behind (runJobAtEnding = true)
    When the current CloudConnectorJob finishes sending logs to AU
    Then a new CloudConnectorJob should be dispatched on the correct vendor queue
    And the new job should carry the AU LogScale URL and ingest token
    And the dispatch delay should be 15 seconds

  Scenario: Concurrent job lock prevents duplicate log ingestion to AU
    Given a company has a subscription on the "au" server
    And a CloudConnectorJob is already running for the same connector ID
    When a second CloudConnectorJob is dispatched for the same connector
    Then the second job should detect the active lock and skip execution
    And a log entry "Job already running for {connectorId}" should be recorded
    And no duplicate logs should be sent to the AU ingest endpoint

  # ── Error: Credential errors ───────────────────────────────────────────────
  Scenario Outline: Connector fails with invalid ingest token for the active server
    Given a company has a subscription on the "<server_region>" server
    And the ingest token stored in BasicCredential is invalid or expired
    When the CloudConnectorJob attempts to send logs to the "<server_region>" ingest endpoint
    Then the LogScale ingest endpoint should return a 401 Unauthorized response
    And the connector status should be updated to "error" in Revamp
    And an error log should be recorded with the connector ID and agent name
    And the invalid token should NOT be logged in plain text
    Examples:
      | server_region |
      | au            |
      | us            |

  Scenario Outline: Connector fails to authenticate against the vendor API
    Given a company has a subscription on the "<server_region>" server
    And the vendor API credentials (e.g. client ID, client secret) are invalid
    When the CloudConnectorJob calls authenticate() for the connector
    Then a FailedToAuthenticateException should be thrown
    And the connector status should be updated to "error" in Revamp
    And an error log of type "ConnectorError" should be sent to the "<server_region>" LogScale server
    And no vendor logs should be collected or ingested
    Examples:
      | server_region |
      | au            |
      | us            |

  # ── Error: Integration errors (vendor API) ────────────────────────────────
  Scenario Outline: Vendor API returns an error during log collection
    Given a company has a subscription on the "<server_region>" server
    And the vendor API returns a 500 error during processLogs()
    When the CloudConnectorJob executes
    Then an ApplicationException should be caught by CloudConnectorService
    And a ConnectorError log should be sent to the "<server_region>" LogScale server
    And the connector status should be updated to "error" in Revamp
    And no partial logs should be forwarded to the "<server_region>" ingest endpoint
    Examples:
      | server_region |
      | au            |
      | us            |

  Scenario Outline: Vendor API returns a non-retryable API response exception
    Given a company has a subscription on the "<server_region>" server
    And the vendor API returns an ApiResponseException (e.g. 403 Forbidden)
    When the CloudConnectorService calls processLogs()
    Then the ApiResponseException should be re-thrown without swallowing
    And the connector status should be updated to "error" in Revamp
    And the error details should be logged with the agent name and connector ID
    Examples:
      | server_region |
      | au            |
      | us            |

  # ── Error: Ingestion errors (LogScale) ────────────────────────────────────
  Scenario Outline: LogScale AU ingest endpoint is unavailable during log send
    Given a company has a subscription on the "<server_region>" server
    And the "<server_region>" LogScale ingest endpoint is returning a 503 error
    When the CloudConnectorJob attempts to flush a log batch
    Then an ApplicationException should be raised in ChunkLogsHandler
    And the connector status should be updated to "error" in Revamp
    And a system error log should be recorded with the failure details
    And the "<other_server>" server should receive no requests
    Examples:
      | server_region | other_server |
      | au            | us           |
      | us            | au           |

  Scenario Outline: LogScale ingest endpoint returns 401 on token mismatch during batch send
    Given a company has a subscription on the "<server_region>" server
    And the ingest token does not match any repository on the "<server_region>" server
    When a log batch is flushed to the "<server_region>" ingest endpoint
    Then the ingest call should return HTTP 401
    And the connector status should be updated to "error"
    And the error log should include the agent name, org name, and server region
    Examples:
      | server_region |
      | au            |
      | us            |

  Scenario Outline: Connector status update to Revamp fails after an ingestion error
    Given a company has a subscription on the "<server_region>" server
    And the LogScale ingest endpoint has failed
    And the Revamp API is also unavailable when updating the connector status
    When CloudConnectorService attempts to update the status to "error"
    Then the secondary failure should be caught and logged independently
    And the system should not throw an unhandled exception from the status update failure
    Examples:
      | server_region |
      | au            |
      | us            |

  # ── Edge cases ────────────────────────────────────────────────────────────
  Scenario Outline: Time window filter is preserved correctly across servers
    Given a company has a subscription on the "<server_region>" server
    And the connector has a last-used filter date stored in Revamp config
    When the connector initializes filters via initFilters()
    Then the time window should be calculated from the last stored date
    And the calculated window should apply regardless of the LogScale server region
    And the "<server_region>" ingest URL should be used when sending filtered logs
    Examples:
      | server_region |
      | au            |
      | us            |

  Scenario: Error log (ConnectorError) is sent to the same server as the subscription
    Given a company has a subscription on the "au" server
    And an ApplicationException occurs during processLogs()
    When CloudConnectorService handles the error
    Then the ConnectorError event should be sent to the AU LogScale server
    And the error event should use the AU ingest token from the connector credentials
    And the vEventType should follow the pattern "{ParserName}-ConnectorError"
    And the vLogType should be "CONNECTOR_HEALTH"
