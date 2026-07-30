Feature: Contracts, agreements, and e-signature (DocuSign)
  As a partner user
  I want to generate, send, and track contracts
  So that partner and client agreements are executed and stored

  Rule: Contract lifecycle

    Scenario Outline: Contract status transitions
      Given a contract exists with status "<from_status>"
      When I "<action>"
      Then its status becomes "<to_status>"

      Examples:
        | from_status       | action                       | to_status         |
        | draft             | generate document            | pending_signature |
        | pending_signature  | mark sent to DocuSign        | pending_signature |
        | pending_signature  | receive DocuSign completion webhook | signed     |
        | draft             | void                         | void              |

    Scenario: Generate a branded agreement document
      Given I am on "/contracts" for partner "Acme MSP"
      When I open the generate-document dialog and choose the Master Services Agreement template
      Then a document is generated from src/lib/contracts/sources templates with Acme MSP's branding
      And it is stored as a pending contract record

  Rule: DocuSign integration

    Scenario: DocuSign Connect callback marks a contract signed
      Given a contract was sent for signature via DocuSign
      When DocuSign's Connect webhook posts a completion event with a valid HMAC signature
      Then the contract's status is updated to "signed"
      And the signed document is stored in signed-documents storage

    @security
    Scenario: DocuSign Connect webhook rejects an invalid signature
      Given a request is posted to the DocuSign Connect endpoint
      And its signature does not match the expected HMAC
      Then the webhook handler rejects the request
      And no contract status is changed
      # Confirms the fail-closed behavior noted in security_findings.md (area 6, "looks safe").

    Scenario: DocuSign OAuth connect flow
      Given I am signed in as an admin configuring DocuSign integration
      When I complete the "/api/docusign/connect" OAuth authorization
      Then Vijilan's DocuSign integration credentials are stored server-side only
      And they are never exposed to the browser bundle

  Rule: NDA gating

    Scenario: Partner must accept mutual NDA before viewing sensitive templates
      Given a partner has not yet accepted the Mutual NDA
      When they attempt to view a gated contract template
      Then they are shown the NDA acceptance gate first

  Rule: Signed document storage and retrieval

    Scenario: Partner downloads their own signed document
      Given a contract for "Acme MSP" is signed and stored
      When an "Acme MSP" user requests the signed document
      Then the document is returned

    Scenario: Partner cannot download another partner's signed document
      Given a signed document belongs to "Acme MSP"
      When a user from "Beta VAR" requests that document's URL/ID directly
      Then access is denied by RLS / server-side ownership check
