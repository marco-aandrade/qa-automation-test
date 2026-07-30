Feature: Compliance and Evidence
  As a SOC engineer or compliance manager
  I need to map security controls to compliance frameworks and collect evidence
  So that the organization can demonstrate regulatory compliance

  Background:
    Given the user is authenticated as a Praxis analyst or admin

  # ---------------------------------------------------------------------------
  # Compliance packs
  # ---------------------------------------------------------------------------

  Scenario: Admin lists available compliance packs
    When they GET "/api/v1/compliance-packs"
    Then the response lists CompliancePack objects with name, framework (SOC2, ISO27001, NIST, etc.), and requirements count

  Scenario: Admin activates a compliance pack for a tenant
    Given compliance pack "SOC2-Type2" exists
    When they POST to "/api/v1/compliance-packs/{pack_id}/activate" for tenant_node #5
    Then a CompliancePackStatus record is created with status "pending_review"

  Scenario: Compliance pack status updates as controls are verified
    Given CompliancePack "SOC2-Type2" is activated for tenant #5
    When all requirements in the pack have evidence attached
    Then the pack status changes to "compliant"

  Scenario: Non-admin cannot activate compliance packs
    Given the user is not a platform admin
    When they attempt to activate a compliance pack
    Then the response status is 403

  # ---------------------------------------------------------------------------
  # Compliance framework mapping
  # ---------------------------------------------------------------------------

  Scenario: Admin maps a detection rule to a compliance requirement
    When they POST to "/api/v1/compliance" with {"detection_rule_id": 8, "framework": "SOC2", "control_id": "CC6.1"}
    Then the response status is 201
    And detection rule #8 is linked to control "CC6.1"

  Scenario: Compliance mapper shows coverage for a framework
    When they GET "/api/v1/compliance?framework=SOC2"
    Then the response shows which SOC2 controls have detection rules mapped and which are unaddressed

  # ---------------------------------------------------------------------------
  # Evidence collection
  # ---------------------------------------------------------------------------

  Scenario: Analyst manually adds evidence to a case
    Given case #42 exists
    When they POST to "/api/v1/evidence" with {"case_id": 42, "source_type": "screenshot", "payload": {...}}
    Then the response status is 201
    And the evidence is linked to case #42

  Scenario: Evidence is linked to a compliance requirement
    Given evidence #7 exists and compliance control "CC6.1" exists
    When they POST to link evidence #7 to control "CC6.1"
    Then a ComplianceEvidence record is created
    And the control coverage percentage increases

  Scenario: Analyst lists all evidence for a case
    Given case #42 has 3 evidence items
    When they GET "/api/v1/evidence?case_id=42"
    Then the response returns all 3 evidence records for case #42

  # ---------------------------------------------------------------------------
  # MITRE ATT&CK
  # ---------------------------------------------------------------------------

  Scenario: Admin views MITRE ATT&CK coverage report
    When they GET "/api/v1/mitre"
    Then the response lists MitreTechnique records with technique_id, tactic, and coverage_percentage

  Scenario: MITRE coverage is 0% for techniques with no mapped detection rules
    Given technique "T1059" has no detection rules mapped
    When they GET "/api/v1/mitre"
    Then "T1059" appears in the response with coverage_percentage=0

  Scenario: MITRE coverage increases when a detection rule is mapped
    Given technique "T1059" has 0% coverage
    When admin creates a detection rule linked to "T1059"
    Then "T1059" coverage_percentage increases above 0

  # ---------------------------------------------------------------------------
  # Admin compliance views
  # ---------------------------------------------------------------------------

  Scenario: Admin views the compliance dashboard
    When they navigate to "/admin/compliance"
    Then the page shows all activated compliance packs and their current status

  Scenario: Admin views evidence for admin review
    When they navigate to "/admin/evidence"
    Then the page shows evidence records that need review or approval

  Scenario: Admin views SOC guidance notes
    When they navigate to "/admin/internal-notes"
    Then the page lists SocGuidanceNote records visible to all analysts
