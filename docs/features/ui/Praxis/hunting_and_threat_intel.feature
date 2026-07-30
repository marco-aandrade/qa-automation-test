Feature: Threat Hunting and Threat Intelligence
  As a senior SOC analyst
  I need to proactively hunt for threats and manage threat intelligence
  So that I can detect adversaries that evade automated rules

  Background:
    Given the user is authenticated as a Praxis analyst

  # ---------------------------------------------------------------------------
  # Hunting campaigns
  # ---------------------------------------------------------------------------

  Scenario: Analyst creates a threat hunting campaign
    When they POST to "/api/v1/hunting-campaigns" with {"name": "Lateral Movement Hunt", "query_dsl": "...", "scope_assets": ["server-farm"]}
    Then the response status is 201
    And the campaign is created with status "pending"

  Scenario: Analyst lists all hunting campaigns
    When they GET "/api/v1/hunting-campaigns"
    Then the response lists HuntingCampaign objects with name, status, and created_at

  Scenario: Analyst starts a hunting campaign
    Given campaign #7 is in status "pending"
    When they POST to "/api/v1/hunting-campaigns/7/start"
    Then the campaign status changes to "running"
    And the query is dispatched to the underlying SIEM or EDR

  Scenario: Completed hunt returns hits
    Given campaign #7 has finished running
    When they GET "/api/v1/hunting-campaigns/7/hits"
    Then the response lists HuntingHit objects with asset_id, severity, and event_payload

  Scenario: Hunt hit escalates to a detection
    Given hunt hit #5 is assessed as a real threat
    When the analyst POSTs to escalate hit #5
    Then a new detection (or incident) is created from the hit context

  # ---------------------------------------------------------------------------
  # Hunt schedules
  # ---------------------------------------------------------------------------

  Scenario: Analyst schedules a recurring hunt
    When they POST to "/api/v1/hunt-schedules" with {"name": "Weekly Credential Access Hunt", "cron_expression": "0 6 * * 1", "query_dsl": "..."}
    Then the response status is 201
    And the hunt runs every Monday at 06:00

  Scenario: Analyst lists hunt schedules
    When they GET "/api/v1/hunt-schedules"
    Then the response lists all active and inactive HuntSchedule records

  Scenario: Disabling a hunt schedule prevents future runs
    Given hunt schedule #3 is enabled
    When they PATCH "/api/v1/hunt-schedules/3" with {"enabled": false}
    Then no further hunt runs are triggered for schedule #3

  # ---------------------------------------------------------------------------
  # Threat intelligence feeds
  # ---------------------------------------------------------------------------

  Scenario: Analyst views configured threat intel feeds
    When they GET "/api/v1/threat-intel"
    Then the response lists ThreatIntelFeed objects with name, feed_type, and ioc_count

  Scenario: Analyst enriches an observable with threat intel
    When they POST to "/api/v1/entity-enrichment" with {"obs_type": "ip", "value": "1.2.3.4"}
    Then the response returns enrichment data from configured intel providers (VirusTotal, AbuseIPDB, Shodan, MISP)
    And each source's result is labeled independently

  Scenario: Enrichment degrades gracefully when a provider is unavailable
    Given the VirusTotal integration is unavailable
    When they enrich IP "1.2.3.4"
    Then results from the other providers (AbuseIPDB, Shodan) are still returned
    And VirusTotal's result is marked as "unavailable"

  # ---------------------------------------------------------------------------
  # Fleet intelligence
  # ---------------------------------------------------------------------------

  Scenario: Platform admin views fleet-wide threat intelligence
    Given the user is a platform admin
    When they GET "/api/v1/fleet-intel"
    Then the response returns FleetIntelLedger records aggregating threat counts across all tenants

  Scenario: Fleet intel auto-trigger fires on new high-severity detection
    Given a critical detection arrives for tenant T
    When the fleet intel service evaluates it
    Then a FleetIntelLedger entry is created or updated for the matched intel_type

  # ---------------------------------------------------------------------------
  # Watchlist
  # ---------------------------------------------------------------------------

  Scenario: Analyst adds an IP to their personal watchlist
    When they POST to "/api/v1/watchlist" with {"observable_type": "ip", "observable_value": "5.5.5.5", "alert_threshold": 3}
    Then the response status is 201
    And the user is alerted when IP "5.5.5.5" appears in more than 3 detections

  Scenario: Analyst lists their watchlist items
    When they GET "/api/v1/watchlist"
    Then only watchlist entries belonging to the current user are returned

  # ---------------------------------------------------------------------------
  # Entities
  # ---------------------------------------------------------------------------

  Scenario: Analyst lists observable entities
    When they GET "/api/v1/entities"
    Then the response lists Observable/IOC records with type and value

  Scenario: Analyst correlates two observables
    When they POST to "/api/v1/correlations" with {"obs_a_id": 10, "obs_b_id": 15, "correlation_score": 0.85}
    Then the response status is 201
    And the two observables are linked with the given correlation score

  Scenario: Analyst views correlations for a case
    When they GET "/api/v1/correlations?case_id=42"
    Then the response returns all incident/observable correlation links for case #42
