Feature: Tickets (Vijilan-SIEM Portal Bridge)
  As a SOC analyst with a Vijilan Portal identity
  I need to manage customer tickets through Praxis
  So that I can handle incidents within my authorized tenant scope

  Background:
    Given the user is authenticated with a valid Portal JWT
    And the user has role "vijilan_analyst" (tier: vijilan)

  # ---------------------------------------------------------------------------
  # Listing & filtering
  # ---------------------------------------------------------------------------

  Scenario: Analyst lists tickets with default pagination
    When they GET "/api/v1/portal/tickets"
    Then the response status is 200
    And the response envelope is {"status": "Success", "data": {"data": [...], "meta": {"total", "page", "per_page", "pages"}}}
    And the "data" array contains ticket objects

  Scenario: Analyst filters tickets by status
    When they GET "/api/v1/portal/tickets?status=open"
    Then only tickets with status "open" are returned

  Scenario: Analyst searches tickets by keyword
    When they GET "/api/v1/portal/tickets?search=brute+force"
    Then only tickets whose title or description contain "brute force" are returned

  Scenario: Pagination returns correct page slice
    Given there are 120 tickets in scope
    When they GET "/api/v1/portal/tickets?page=2&per_page=50"
    Then exactly 50 tickets are returned starting from offset 50

  # ---------------------------------------------------------------------------
  # Ticket detail
  # ---------------------------------------------------------------------------

  Scenario: Analyst views a single ticket
    Given ticket #789 exists and is in scope
    When they GET "/api/v1/portal/tickets/789"
    Then the response status is 200
    And the ticket object includes title, severity, status, assigned_to, and timestamps

  Scenario: Viewing an out-of-scope ticket returns 404
    Given ticket #999 belongs to a different partner
    When the partner-tier user GETs "/api/v1/portal/tickets/999"
    Then the response status is 404

  # ---------------------------------------------------------------------------
  # Ticket actions
  # ---------------------------------------------------------------------------

  Scenario: Assign a ticket to an analyst
    Given ticket #789 is unassigned
    When they PATCH "/api/v1/portal/tickets/789/assign" with body {"assignee_id": 12}
    Then the response status is 200
    And ticket #789 is now assigned to user 12

  Scenario: Bookmark a ticket (optimistic toggle)
    Given ticket #789 is not bookmarked by the current user
    When they PATCH "/api/v1/portal/tickets/789/bookmark"
    Then the response status is 200
    And the ticket's bookmark state is toggled to true
    And the UI reflects the change immediately without waiting for a reload

  Scenario: Remove bookmark from a bookmarked ticket
    Given ticket #789 is already bookmarked by the current user
    When they PATCH "/api/v1/portal/tickets/789/bookmark"
    Then the response status is 200
    And the bookmark state is toggled to false

  Scenario: Convert ticket to incident
    Given ticket #789 is in status "open"
    When they PATCH "/api/v1/portal/tickets/789/convert-to-incident"
    Then the response status is 200
    And an incident is created in the Portal linked to ticket #789

  Scenario: Start investigation on a ticket
    Given ticket #789 is assigned to the current analyst
    When they PATCH "/api/v1/portal/tickets/789/start-investigation"
    Then the response status is 200
    And the ticket status changes to "investigating"

  Scenario: Reopen a resolved ticket
    Given ticket #789 is in status "resolved"
    When they PATCH "/api/v1/portal/tickets/789/reopen"
    Then the response status is 200
    And the ticket status returns to "open"

  Scenario: Escalate a ticket
    Given ticket #789 is in status "open"
    When they PATCH "/api/v1/portal/tickets/789/escalate" with escalation details
    Then the response status is 200
    And the ticket is marked as escalated

  Scenario: Close a ticket with a resolution note
    When they PATCH "/api/v1/portal/tickets/789/resolution" with body {"resolution": "Confirmed false positive — whitelisted IP"}
    Then the response status is 200
    And the ticket status changes to "resolved"

  # ---------------------------------------------------------------------------
  # Notes
  # ---------------------------------------------------------------------------

  Scenario: Analyst adds a note to a ticket
    When they POST to "/api/v1/portal/tickets/789/notes" with body {"content": "Checked logs, no lateral movement found"}
    Then the response status is 201
    And the note appears in the ticket's note list

  Scenario: Analyst lists notes on a ticket
    When they GET "/api/v1/portal/tickets/789/notes"
    Then the response status is 200
    And the list contains all notes for ticket #789

  Scenario: Analyst retrieves a specific note
    Given note #5 exists on ticket #789
    When they GET "/api/v1/portal/tickets/789/notes/5"
    Then the response status is 200
    And the note content is returned

  # ---------------------------------------------------------------------------
  # Detections attached to a ticket
  # ---------------------------------------------------------------------------

  Scenario: Analyst views detections linked to a ticket
    When they GET "/api/v1/portal/tickets/789/detections"
    Then the response status is 200
    And the list contains detection objects with pattern_hash and severity

  Scenario: Analyst retrieves a specific detection by pattern hash
    Given detection pattern "abc123" is linked to ticket #789
    When they GET "/api/v1/portal/tickets/789/detections/abc123"
    Then the response status is 200

  # ---------------------------------------------------------------------------
  # Attachments
  # ---------------------------------------------------------------------------

  Scenario: Analyst uploads an attachment to a ticket
    When they POST to "/api/v1/portal/tickets/789/attachments" with a file upload
    Then the response status is 201
    And the attachment is retrievable via GET "/api/v1/portal/tickets/789/attachments/{id}"

  Scenario: Analyst lists attachments on a ticket
    When they GET "/api/v1/portal/tickets/789/attachments"
    Then the response returns a list of attachment metadata

  # ---------------------------------------------------------------------------
  # Tenant scope enforcement for tickets
  # ---------------------------------------------------------------------------

  Scenario: Partner-tier user sees only their partner's tickets
    Given the user has role "partner_admin" scoped to partner_id 42
    When they GET "/api/v1/portal/tickets"
    Then all returned tickets have partner_id 42
    And no tickets from partner_id 99 appear

  Scenario: Customer-tier user cannot view tickets for other companies
    Given the user has role "customer_analyst" scoped to company_id 7
    When they attempt to GET ticket #200 which belongs to company_id 8
    Then the response status is 404
