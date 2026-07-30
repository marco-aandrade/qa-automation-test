@legacy_portal
Feature: Ticketing and Issue Lifecycle
  As a Vijilan SOC operator or partner user
  I want to manage the full lifecycle of tickets and issues
  So that security events are tracked, escalated, resolved, and classified correctly

  Background:
    Given the Partner Portal is accessible
    And a partner account with status "active" and stage "approved" exists
    And the partner has at least one subscriber with active subscriptions

  # ===========================================================================
  # TICKET CREATION
  # ===========================================================================

  @regression @happy_flow
  Scenario: SOC operator creates a new ticket with all required fields
    Given a Vijilan SOC user is logged in to the Legacy Portal
    And the user navigates to the Issues section
    When the user clicks the "+ Ticket" button
    And the user fills in all required fields including Subscriber, Team, Escalate, Severity, Subject, and Description
    And the user clicks "Save Ticket"
    Then the ticket is created successfully
    And a "Ticket opened" confirmation popup is displayed
    And the new ticket appears in the issue listing
    And the ticket status is set to "New"

  @regression @unhappy_flow
  Scenario Outline: Ticket creation is blocked when a required field is missing
    Given a Vijilan SOC user is logged in to the Legacy Portal
    And the user navigates to the Issues section
    And the user clicks the "+ Ticket" button
    And the user fills in all required fields except "<missing_field>"
    When the user clicks "Save Ticket"
    Then the ticket is not created
    And a validation error is displayed indicating "<missing_field>" is required
    Examples:
      | missing_field |
      | Subscriber    |
      | Team          |
      | Escalate      |
      | Severity      |
      | Subject       |
      | Description   |

  @regression @unhappy_flow
  Scenario: Ticket creation is blocked when an unsupported file attachment format is used
    Given a Vijilan SOC user is logged in to the Legacy Portal
    And the user navigates to the Issues section
    And the user clicks the "+ Ticket" button
    And the user fills in all required fields
    And the user attaches a file with extension ".mp4"
    When the user clicks "Save Ticket"
    Then the ticket is not created
    And an error message is shown stating the file format is not supported
    And the supported formats listed include "pdf, doc, docx, csv, xls, xlsx, txt, ppt, pptx, gif, jpeg, jpg, png, zip, gz"

  @regression @happy_flow
  Scenario: New ticket created by partner shows correct default column values in listing
    Given a partner user with role "partner_master" is logged in to the Legacy Portal
    And the user navigates to the Issues section
    When the user creates a new ticket
    Then the ticket appears in the listing with:
      | column      | expected_value          |
      | Status      | New                     |
      | Assign      | UN (unassigned)         |
      | Open Date   | current timestamp       |
      | Updated     | current timestamp       |

  @regression @happy_flow
  Scenario: Ticket email notification defaults to OFF for ConnectWise partners
    Given an active partner with CRM type "ConnectWise" exists
    When a new user is created for that partner
    Then the ticket email notification setting defaults to "disabled"

  @regression @happy_flow
  Scenario: Ticket email notification defaults to ON for non-ConnectWise partners
    Given an active partner with CRM type "Autotask" exists
    When a new user is created for that partner
    Then the ticket email notification setting defaults to "enabled"

  @regression @happy_flow
  Scenario: Partner user can configure ticket email notification toggle on their profile
    Given a partner user with role "partner_master" is logged in
    When the user navigates to "My Profile"
    Then the ticket email notification checkbox is visible and configurable

  @regression @unhappy_flow
  Scenario: Non-partner user cannot see ticket email notification toggle
    Given a user without a partner role is logged in
    When the user navigates to "My Profile"
    Then the ticket email notification checkbox is not rendered on the profile form

  # ===========================================================================
  # TICKET STATUS TRANSITIONS
  # ===========================================================================

  @regression @happy_flow
  Scenario Outline: Ticket transitions from New to Open after SOC action
    Given a ticket with type "<issue_type>" and status "New" exists
    And a Vijilan SOC user is logged in
    When the SOC user adds a note to the ticket
    Then the ticket status transitions to "Open"
    And the note is recorded in the issue history
    Examples:
      | issue_type |
      | Alert      |
      | Incident   |
      | Request    |

  @regression @happy_flow
  Scenario Outline: Ticket is closed via the Close action with a note
    Given a ticket with type "<issue_type>" and status "Open" exists
    And a Vijilan SOC user is logged in
    When the SOC user clicks "Actions Close"
    And the user selects a team from the dropdown
    And the user enters a note
    And the user clicks "Save and close"
    Then the ticket status changes to "Closed"
    And the note is recorded in the issue history
    Examples:
      | issue_type |
      | Alert      |
      | Incident   |
      | Request    |

  @regression @happy_flow
  Scenario Outline: Partner submits a ticket as Closed directly
    Given a ticket with type "<issue_type>" and status "Open" exists
    And a partner user is logged in
    When the partner writes a description in the action input box
    And clicks "Submit as Closed"
    Then the ticket status changes to "Closed"
    And the action is recorded in the issue history
    Examples:
      | issue_type |
      | Alert      |
      | Incident   |
      | Request    |

  @regression @happy_flow
  Scenario Outline: Closing an Alert or Incident requires selecting a resolution classification
    Given a ticket with type "<issue_type>" and status "Open" exists
    And a Vijilan SOC user is logged in
    When the user clicks the "Close" button
    Then a modal is displayed with a resolution classification dropdown
    And the dropdown contains the options "Malicious, Benign, False Positive, Not Applicable, Unknown"
    Examples:
      | issue_type |
      | Alert      |
      | Incident   |

  @regression @happy_flow
  Scenario Outline: Resolution classification is saved when closing a ticket
    Given a ticket with type "<issue_type>" and status "Open" exists
    When the SOC user closes the ticket selecting resolution "<resolution>"
    And the user confirms the close action
    Then the ticket status is "Closed"
    And the ticket resolution field displays "<resolution>"
    Examples:
      | issue_type | resolution     |
      | Alert      | Malicious      |
      | Alert      | Benign         |
      | Alert      | False Positive |
      | Alert      | Not Applicable |
      | Alert      | Unknown        |
      | Incident   | Malicious      |
      | Incident   | Benign         |
      | Incident   | False Positive |
      | Incident   | Not Applicable |
      | Incident   | Unknown        |

  @regression @happy_flow
  Scenario Outline: Partner views resolution classification on a closed ticket
    Given a partner user is logged in to the Legacy Portal
    And a closed ticket with type "<issue_type>" and resolution "<resolution>" exists
    When the partner opens the ticket
    Then the resolution field is displayed in the ticket header showing "<resolution>"
    Examples:
      | issue_type | resolution     |
      | Alert      | Malicious      |
      | Alert      | Benign         |
      | Alert      | False Positive |
      | Alert      | Not Applicable |
      | Alert      | Unknown        |
      | Incident   | Malicious      |
      | Incident   | Benign         |
      | Incident   | False Positive |
      | Incident   | Not Applicable |
      | Incident   | Unknown        |

  # ===========================================================================
  # ESCALATION
  # ===========================================================================

  @regression @happy_flow
  Scenario Outline: SOC user escalates a ticket to a different team
    Given a ticket with type "<issue_type>" and status "Open" exists
    And a Vijilan SOC user is logged in
    When the SOC user clicks "Actions Escalate"
    And the user selects a team from the dropdown
    And the user enters all required note fields
    And the user clicks "Save and escalate"
    Then the ticket Team field is updated to the selected team
    And the escalation note is recorded in the issue history
    Examples:
      | issue_type |
      | Alert      |
      | Incident   |
      | Request    |

  @regression @happy_flow
  Scenario Outline: SOC user takes over a ticket by updating the assigned team
    Given a ticket with type "<issue_type>" and status "Open" exists
    And a Vijilan SOC user is logged in
    When the SOC user clicks "Actions Take Over"
    And the user selects a team from the dropdown
    And the user clicks "Save and take over"
    Then the ticket Team field is updated to the selected team
    Examples:
      | issue_type |
      | Alert      |
      | Incident   |
      | Request    |

  # ===========================================================================
  # ASSIGNEE MANAGEMENT
  # ===========================================================================

  @regression @happy_flow
  Scenario Outline: SOC user assigns a ticket to a specific analyst
    Given a ticket with type "<issue_type>" exists in status "New" or "Open"
    And a Vijilan SOC user is logged in
    When the user clicks "Assign To" on the ticket
    And selects an assignee from the dropdown
    And clicks "Save and assign to"
    Then the ticket Assigned To field is updated with the selected assignee name
    And the Assign column in the listing shows the assignee initials
    Examples:
      | issue_type |
      | Alert      |
      | Incident   |
      | Request    |

  @regression @happy_flow
  Scenario: New ticket shows as unassigned in listing
    Given a new ticket has just been created
    Then the Assign column in the listing shows "UN" indicating unassigned

  # ===========================================================================
  # SOC NOTES
  # ===========================================================================

  @regression @happy_flow
  Scenario: SOC operator adds a SOC note to an open ticket
    Given a Vijilan SOC user is logged in
    And a ticket is open
    When the user clicks "SOC Notes + Add"
    And fills in all required note fields
    And clicks "Save Note"
    Then the SOC note is added to the ticket
    And the note is visible in the SOC Notes section of the ticket

  @regression @happy_flow
  Scenario: SOC operator edits an existing SOC note
    Given a Vijilan SOC user is logged in
    And a ticket with an existing SOC note is open
    When the user clicks "SOC Notes Edit"
    And updates a field in the note
    And clicks "Update Note"
    Then the SOC note is updated with the new content

  @regression @happy_flow
  Scenario: SOC operator removes a SOC note from a ticket
    Given a Vijilan SOC user is logged in
    And a ticket with an existing SOC note is open
    When the user clicks "SOC Notes Remove"
    And confirms the removal by clicking "Remove Note"
    Then the SOC note is removed from the ticket
    And the note no longer appears in the SOC Notes section

  # ===========================================================================
  # SOC TEMPLATES AND ACTIONS
  # ===========================================================================

  @regression @happy_flow
  Scenario Outline: SOC user adds an action note to a ticket
    Given a Vijilan SOC user is logged in
    And a ticket with type "<issue_type>" is open
    When the user clicks "Actions Note"
    And fills in all required note fields
    And clicks "Save Note"
    Then the action note is added to the ticket history
    Examples:
      | issue_type |
      | Alert      |
      | Incident   |
      | Request    |

  @regression @happy_flow
  Scenario Outline: SOC user sends a note by email to selected recipients
    Given a Vijilan SOC user is logged in
    And a ticket with type "<issue_type>" is open
    When the user clicks "Actions Note"
    And fills in all required note fields
    And activates the "Send Email" toggle
    And selects a valid email recipient
    And clicks "Save Note"
    Then the action note is added to the ticket history
    And an email is sent to the selected recipient
    And the email includes a hyperlink to the ticket
    Examples:
      | issue_type |
      | Alert      |
      | Incident   |
      | Request    |

  @regression @happy_flow
  Scenario Outline: Send email toggle reveals email recipient input
    Given a Vijilan SOC user is logged in
    And a ticket with type "<issue_type>" is open
    And the user clicks "Actions Note"
    When the user clicks the "Send Email" toggle
    Then the "select emails" input box becomes visible
    Examples:
      | issue_type |
      | Alert      |
      | Incident   |
      | Request    |

  @regression @edge_case
  Scenario Outline: Email is not sent to a recipient who has opted out of notifications
    Given a Vijilan SOC user is logged in
    And a ticket with type "<issue_type>" is open
    When the user adds an action note with "Send Email" enabled
    And selects an email that belongs to a contact with notifications disabled
    And clicks "Save Note"
    Then the note is added to the ticket history
    And no email is delivered to the opted-out recipient
    Examples:
      | issue_type |
      | Alert      |
      | Incident   |
      | Request    |

  # ===========================================================================
  # ALERT TO INCIDENT CONVERSION
  # ===========================================================================

  @regression @happy_flow
  Scenario: Vijilan SOC converts an Alert to an Incident
    Given a Vijilan SOC user is logged in
    And an Alert ticket is open
    When the user clicks "Convert to Incident"
    Then the ticket type changes from "Alert" to "Incident"
    And the ticket header label changes to "Incident"
    And the ticket remains open
    And a public note is automatically attached with the message containing the timestamp, username, and original Alert ID

  @regression @happy_flow
  Scenario: Issue history records the type change after Alert to Incident conversion
    Given a Vijilan SOC user has converted an Alert to an Incident
    When the user opens the ticket history
    Then the history shows a previous entry with type "Alert"
    And a new entry with type "Incident"
    And each entry has a timestamp

  @regression @happy_flow
  Scenario: Partner user sees type change in ticket after Alert converted to Incident by SOC
    Given a partner user is logged in
    And a previously Alert ticket has been converted to Incident by SOC
    When the partner opens the ticket
    Then the ticket type displays as "Incident"
    And the header label displays as "Incident"
    And the ticket remains open

  # ===========================================================================
  # ROLE-BASED ACCESS TO TICKETING
  # ===========================================================================

  @regression @happy_flow
  Scenario Outline: Partner role users can view their tickets in the Issues section
    Given a user with role "<partner_role>" is logged in
    And the partner has existing tickets
    When the user navigates to the Issues section
    Then the issue listing is displayed
    Examples:
      | partner_role        |
      | partner_master      |
      | partner_operations  |
      | partner_sales       |

  @regression @unhappy_flow
  Scenario: Demo partner cannot create or modify tickets
    Given a user with role "partner_demo" is logged in
    And the user navigates to the Issues section
    When the user attempts to save a ticket form
    Then a server-side error message is shown: "You cannot perform this action in the demo environment!"
    And no ticket is created

  @regression @unhappy_flow
  Scenario: Trial partner cannot create more than one subscription-linked ticket context
    Given a partner with stage "trial" is logged in
    And the partner already has one active QA subscription
    When the partner attempts to create a second subscription
    Then the action is blocked with the message "Trial limited to QA subscriptions only"

  @regression @unhappy_flow
  Scenario: Partner in non-approved stage cannot create subscriptions required for ticketing
    Given a partner with stage "waiting_validation" is logged in
    When the partner attempts to create a subscription
    Then the action is blocked with the message "Account must be active to create subscriptions"

  # ===========================================================================
  # TICKET LISTING AND FILTERS
  # ===========================================================================

  @regression @happy_flow
  Scenario Outline: Issue listing filters by type
    Given the user is on the Issues page
    When the user selects the "<issue_type>" filter checkbox
    And clicks "Search"
    Then only "<issue_type>" tickets are shown in the listing
    Examples:
      | issue_type |
      | Alert      |
      | Incident   |
      | Request    |

  @regression @happy_flow
  Scenario Outline: Issue listing filters by status
    Given the user is on the Issues page
    When the user selects issue type "<issue_type>" and status "<issue_status>" filters
    And clicks "Search"
    Then only tickets matching both filters are shown
    Examples:
      | issue_type | issue_status |
      | Alert      | New          |
      | Alert      | Open         |
      | Alert      | Closed       |
      | Alert      | Canceled     |
      | Incident   | New          |
      | Incident   | Open         |
      | Incident   | Closed       |
      | Incident   | Canceled     |
      | Request    | New          |
      | Request    | Open         |
      | Request    | Closed       |
      | Request    | Canceled     |

  @regression @happy_flow
  Scenario Outline: Issue listing filters by severity
    Given the user is on the Issues page
    When the user selects issue type "<issue_type>" and severity "<severity>" filters
    And clicks "Search"
    Then only tickets matching both filters are shown
    Examples:
      | issue_type | severity |
      | Alert      | Low      |
      | Alert      | Medium   |
      | Alert      | High     |
      | Incident   | Low      |
      | Incident   | Medium   |
      | Incident   | High     |
      | Request    | Low      |
      | Request    | Medium   |
      | Request    | High     |

  @regression @happy_flow
  Scenario Outline: Vijilan view filters issues by team
    Given a Vijilan SOC user is logged in
    And the user is on the Issues page
    When the user selects issue type "<issue_type>" and team "<team>" filters
    And clicks "Search"
    Then only tickets assigned to team "<team>" of type "<issue_type>" are shown
    Examples:
      | issue_type | team           |
      | Alert      | SOC            |
      | Alert      | IRT            |
      | Alert      | Support        |
      | Incident   | SOC            |
      | Incident   | Infrastructure |
      | Request    | Partner        |
      | Request    | NOC            |

  @regression @happy_flow
  Scenario Outline: Vijilan view filters issues by scope
    Given a Vijilan SOC user is logged in
    And the user is on the Issues page
    When the user selects issue type "<issue_type>" and scope "<scope>"
    And clicks "Search"
    Then only tickets with scope "<scope>" and type "<issue_type>" are shown
    Examples:
      | issue_type | scope      |
      | Alert      | Vijilan    |
      | Alert      | Partner    |
      | Alert      | Subscriber |
      | Incident   | Vijilan    |
      | Incident   | Subscriber |
      | Request    | Partner    |

  @regression @happy_flow
  Scenario Outline: Issues can be filtered by assignee
    Given the user is on the Issues page
    When the user selects an assignee in the "Assigned To" filter
    And selects issue type "<issue_type>"
    And clicks "Search"
    Then only tickets assigned to the selected analyst of type "<issue_type>" are shown
    Examples:
      | issue_type |
      | Alert      |
      | Incident   |
      | Request    |

  @regression @happy_flow
  Scenario: Issues listing can be exported to CSV
    Given the user is on the Issues page
    When the user clicks the "Export" button
    And saves the CSV file from the download popup
    Then the CSV file contains all tickets currently displayed on the page

  # ===========================================================================
  # SUBSCRIPTION GATING FOR TICKET CREATION
  # ===========================================================================

  @regression @edge_case
  Scenario: Approved partner can create unlimited tickets across active subscriptions
    Given a partner with stage "approved" and multiple active subscriptions is logged in
    When the partner creates multiple tickets across different subscribers
    Then all tickets are created without restriction

  @regression @edge_case
  Scenario: Subscriber access dropdown for new user only shows active subscriptions
    Given a Vijilan admin is creating a new user for a partner
    When the user opens the subscriber access control dropdown
    Then only subscriptions in stages "new, qa, onboarding, ongoing, cancel_request, review, change_request" are listed
    And expired or canceled subscriptions are not shown

  # ===========================================================================
  # TICKET HISTORY AND AUDIT TRAIL
  # ===========================================================================

  @regression @happy_flow
  Scenario Outline: Ticket history records type for all note actions
    Given a ticket with type "<issue_type>" exists
    And the user performs action "<action>"
    When the user opens the ticket history modal
    Then each history entry shows a non-empty Type column
    And each history entry has a timestamp
    Examples:
      | issue_type | action       |
      | Alert      | add note     |
      | Alert      | close        |
      | Incident   | add note     |
      | Incident   | escalate     |
      | Request    | add note     |
      | Request    | close        |

  @regression @happy_flow
  Scenario Outline: Ticket history records notes added directly from the issue listing page
    Given a Vijilan SOC user is logged in
    And a ticket with type "<issue_type>" is visible in the issue listing
    When the user clicks the "+" button on the ticket row
    And clicks "Take Action"
    And enters a description
    And clicks "<submit_action>"
    Then the action is recorded in the ticket history
    And the ticket remains open
    Examples:
      | issue_type | submit_action       |
      | Alert      | add note            |
      | Alert      | reply to subscriber |
      | Alert      | reply to soc        |
      | Incident   | add note            |
      | Incident   | reply to subscriber |
      | Incident   | reply to soc        |
      | Request    | add note            |
      | Request    | reply to subscriber |
      | Request    | reply to soc        |

  # ===========================================================================
  # PORTAL SYNC (LEGACY + REVAMP)
  # ===========================================================================

  @integration @happy_flow
  Scenario: Ticket closed in Legacy Portal reflects as Closed in Revamp Portal
    Given a ticket exists in the Legacy Portal with status "Open"
    When a SOC user closes the ticket in the Legacy Portal
    And the user navigates to the Tickets section in the Revamp Portal
    And filters by status "Closed"
    Then the ticket is listed as "Closed" in the Revamp Portal

  @integration @happy_flow
  Scenario: Ticket status change in Revamp Portal reflects in Legacy Portal
    Given a ticket exists in the Revamp Portal
    When the ticket status is changed to "Open" in the Revamp Portal
    And the user opens the Issues section in the Legacy Portal
    And filters by status "Open"
    Then the ticket appears as "Open" in the Legacy Portal

  @integration @happy_flow
  Scenario: Ticket created in Legacy Portal appears in Revamp Portal with same data
    Given a SOC user creates a ticket in the Legacy Portal with a specific Subject and Description
    When the user navigates to the Tickets section in the Revamp Portal
    Then the ticket is listed in the Revamp Portal
    And the Subject and Description match the values entered in the Legacy Portal

  # ===========================================================================
  # PARTNER CANCELLATION IMPACT ON TICKETS
  # ===========================================================================

  @regression @unhappy_flow
  Scenario: Partner with active subscriptions cannot be canceled
    Given a partner has one or more active subscriptions with tickets
    When a Vijilan admin attempts to cancel the partner
    Then the cancel action is blocked
    And the cancellation form displays a warning about active subscriptions

  @regression @happy_flow
  Scenario: Partner cancellation requires a meaningful reason for audit trail
    Given a Vijilan admin is on the partner cancellation form
    When the admin enters a cancellation reason with fewer than 5 characters
    Then the form displays the error "The reason to cancellation must be longer than 5 characters"
    And the cancellation is not processed

  @regression @happy_flow
  Scenario: Canceling a partner locks all associated user accounts
    Given a partner with active users and no active subscriptions exists
    When a Vijilan admin cancels the partner providing a reason of at least 5 characters
    Then the partner stage is set to "canceled"
    And all partner users receive the "partner_denied" role
    And the cancellation reason and stage change are recorded in the partner history
