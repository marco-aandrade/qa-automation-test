Feature: Detections and Incidents
  As a SOC analyst
  I need to triage and act on security detections
  So that I can contain threats within SLA

  Background:
    Given the user is authenticated as a Praxis analyst
    And detections exist within the user's tenant scope

  # ---------------------------------------------------------------------------
  # Detection list
  # ---------------------------------------------------------------------------

  Scenario: Analyst lists all detections with default pagination
    When they GET "/api/v1/detections"
    Then the response status is 200
    And the response contains a list of detection objects

  Scenario: Analyst filters detections by severity
    When they GET "/api/v1/detections?severity=critical"
    Then only critical-severity detections are returned

  Scenario: Analyst filters detections by status
    When they GET "/api/v1/detections?status=open"
    Then only open detections are returned

  Scenario: Analyst searches detections by title keyword
    When they GET "/api/v1/detections?search=phishing"
    Then only detections matching "phishing" are returned

  Scenario: Detection list respects tenant scope
    Given the user is scoped to partner_id 42
    When they GET "/api/v1/detections"
    Then no detections from other partners appear in the list

  # ---------------------------------------------------------------------------
  # Detection detail
  # ---------------------------------------------------------------------------

  Scenario: Analyst retrieves a detection by ID
    Given detection #55 exists and is in scope
    When they GET "/api/v1/detections/55"
    Then the response status is 200
    And the response includes title, severity, status, entities, recommended_actions, and ocsf_payload

  Scenario: Analyst cannot access detection out of their scope
    Given detection #999 belongs to a different tenant
    When the user GETs "/api/v1/detections/999"
    Then the response status is 404

  # ---------------------------------------------------------------------------
  # Detection actions
  # ---------------------------------------------------------------------------

  Scenario: Analyst acknowledges a detection
    Given detection #55 is in status "open"
    When they POST to "/api/v1/detections/55/acknowledge"
    Then the response status is 200
    And detection #55 status changes to "acknowledged"

  Scenario: Analyst escalates a detection to a case
    Given detection #55 is in status "open"
    When they POST to "/api/v1/detections/55/escalate" with optional case details
    Then the response status is 200
    And a Case is created (or linked) in Praxis
    And detection #55 is linked to that case

  Scenario: Analyst suppresses a detection
    Given detection #55 is a confirmed false positive
    When they POST to "/api/v1/detections/55/suppress" with {"reason": "Authorized scan by security team"}
    Then the response status is 200
    And a SuppressionRule is created
    And detection #55 is no longer surfaced in the open list

  # ---------------------------------------------------------------------------
  # Detection groups
  # ---------------------------------------------------------------------------

  Scenario: Analyst views correlated detection groups
    When they GET "/api/v1/detections/groups"
    Then the response returns a list of IncidentGroup objects
    And each group lists its member detection IDs

  # ---------------------------------------------------------------------------
  # Detection rules (admin)
  # ---------------------------------------------------------------------------

  Scenario: Platform admin creates a new detection rule
    Given the user is a platform admin
    When they POST to "/api/v1/detection-rules" with a valid query_dsl and severity threshold
    Then the response status is 201
    And the rule is active and will trigger on future matching events

  Scenario: Platform admin updates a detection rule
    Given detection rule #8 exists
    When they PATCH "/api/v1/detection-rules/8" with an updated query_dsl
    Then the response status is 200
    And the rule is updated

  Scenario: Platform admin enables a previously disabled detection rule
    Given detection rule #8 is disabled
    When they PATCH "/api/v1/detection-rules/8" with {"enabled": true}
    Then the response status is 200
    And the rule starts evaluating new events

  Scenario: Non-admin cannot modify detection rules
    Given the user is not a platform admin
    When they attempt to POST to "/api/v1/detection-rules"
    Then the response status is 403

  # ---------------------------------------------------------------------------
  # Detection sandbox (admin)
  # ---------------------------------------------------------------------------

  Scenario: Platform admin tests a detection rule against sample data
    Given the user is a platform admin
    When they POST to "/api/v1/detection-sandbox" with a rule query and sample event payload
    Then the response shows whether the rule would trigger and which fields matched

  # ---------------------------------------------------------------------------
  # Suppression management
  # ---------------------------------------------------------------------------

  Scenario: Analyst creates a suppression rule
    When they POST to "/api/v1/suppression" with {"condition_expr": "source.ip == '10.0.0.1'", "reason": "Internal scanner", "expires_at": "2026-12-31"}
    Then the response status is 201
    And future detections matching that condition are suppressed

  Scenario: Analyst lists active suppression rules
    When they GET "/api/v1/suppression"
    Then the response returns all active suppression rules in scope

  Scenario: Expired suppression rules are not applied
    Given a suppression rule expired yesterday
    When a new detection matches the expired rule's condition
    Then the detection is NOT suppressed and appears in the open list

  Scenario: Platform admin deletes a suppression rule
    Given suppression rule #3 exists
    When the admin sends DELETE "/api/v1/suppression/3"
    Then the response status is 204
    And future matching detections are no longer suppressed

  # ---------------------------------------------------------------------------
  # MITRE ATT&CK coverage
  # ---------------------------------------------------------------------------

  Scenario: Admin views MITRE ATT&CK coverage map
    Given the user is a platform admin
    When they GET "/api/v1/mitre"
    Then the response returns a list of MitreTechnique objects with coverage_percentage

  Scenario: MITRE coverage updates when a detection rule is linked to a technique
    Given detection rule #8 is linked to MITRE technique "T1078" (Valid Accounts)
    When they GET "/api/v1/mitre"
    Then "T1078" has a coverage_percentage greater than 0
