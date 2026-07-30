Feature: Client, device, network, user, and application inventory
  As a partner user
  I want to manage my end-clients' inventory
  So that I can track what I'm protecting and report on it

  Rule: Clients

    Scenario: List and view a client
      Given I am signed in as a partner user for "Acme MSP"
      When I open "/clients" and select a client
      Then I see that client's detail page at "/clients/$id"
      And I only see clients belonging to "Acme MSP" (RLS-scoped)

    Scenario: Cross-tenant client access is denied
      Given a client record belongs to "Beta VAR"
      When an "Acme MSP" user navigates directly to that client's "/clients/$id" URL
      Then the request is denied or returns not-found (RLS-scoped)

  Rule: Devices (endpoints)

    Scenario: Add a new endpoint
      Given I am on "/devices" for my partner
      When I add a new endpoint with a hostname and OS
      Then it appears in the device inventory list

    Scenario: Bulk import devices via CSV
      Given I am on "/devices"
      When I upload a CSV file via the import-devices dialog
      Then each valid row creates or updates a device record
      And malformed rows are reported without failing the entire import

    Scenario: Bulk export devices to CSV
      Given my partner has existing device records
      When I export devices to CSV
      Then the exported file contains only my partner's devices

    Scenario Outline: CSV import validation
      Given I upload a CSV row with hostname "<hostname>" and OS "<os>"
      Then the row is "<result>"

      Examples:
        | hostname     | os       | result   |
        |               | Windows  | rejected |
        | web-01        |          | rejected |
        | web-01        | Windows  | accepted |

  Rule: Networks, users, applications

    Scenario: View networks inventory
      Given I am signed in as a partner user
      When I open "/networks"
      Then I see network records scoped to my partner's clients

    Scenario: View applications inventory
      Given I am signed in as a partner user
      When I open "/applications"
      Then I see application records scoped to my partner's clients

  Rule: Audit log

    Scenario: Inventory changes are recorded in the audit log
      Given I add, edit, or delete a client/device/network/application record
      Then a corresponding entry appears in "/audit-log"
      And it records the acting user, timestamp, and action

    Scenario: Audit log is append-only
      Given an audit log entry exists
      When any user (including admins) attempts to modify or delete it directly
      Then the operation is denied
