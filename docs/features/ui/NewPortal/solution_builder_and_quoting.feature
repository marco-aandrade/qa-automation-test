Feature: Solution Builder and Quoting
  As a partner user
  I want to configure Vijilan services and generate quotes
  So that I can price and sell to my clients

  Rule: Solution Builder configuration

    Scenario: Configure a coverage stack in Solution Builder
      Given I am signed in as a partner user
      When I open "/solutions" and select ThreatRespond, ThreatDefend, and ThreatAssess
      And I set device/endpoint counts for the coverage stack
      Then the pricing math updates live based on quotes-data.ts pricing rules
      And I see partner brand logos rendered for the selected coverage

    Scenario: Enterprise Solution Builder variant
      Given I am signed in as a partner user with an enterprise-tier client
      When I open "/solutions/enterprise"
      Then I see enterprise-specific coverage and pricing options

  Rule: Saving a Solution Builder cart as a quote

    Scenario: Save-quote dialog persists a cart as a real quote
      Given I have configured a coverage stack in Solution Builder
      When I open the save-quote dialog and select a client and valid-until date
      Then a new quote record is created with status "draft"
      And it contains line items matching the configured coverage stack

  Rule: Quote lifecycle

    Scenario Outline: Quote status transitions
      Given a quote exists with status "<from_status>"
      When I "<action>" the quote
      Then its status becomes "<to_status>"

      Examples:
        | from_status | action        | to_status |
        | draft       | send          | sent      |
        | sent        | client accepts | accepted |
        | draft       | delete        | deleted   |

    Scenario: Only the owning partner can edit their quote
      Given a quote belongs to partner "Acme MSP"
      When a user from a different partner "Beta VAR" attempts to edit it
      Then the request is denied by RLS

  Rule: Hosted public quote link

    Scenario: Client views a hosted quote without signing in
      Given a quote has status "sent" and a generated hosted_slug (random UUID)
      When an unauthenticated client opens "/c/$slug"
      Then they see the quote's line items, branding, and total
      And they do NOT see internal cost or margin data

    Scenario: Hosted quote for a non-public status is not viewable
      Given a quote has status "draft" (not yet sent)
      When someone opens "/c/$slug" for that quote's hosted_slug
      Then the public page returns not-found or not-viewable
      # isPubliclyViewable(status) gates this; draft/void/deleted should not resolve publicly.

    Scenario: Hosted quote slug is not practically guessable
      Given hosted_slug values are full random UUIDs (128 bits of entropy)
      When an attacker attempts to enumerate or brute-force slugs
      Then the search space makes this computationally infeasible
      # This is a positive/confirming scenario per security_findings.md §8.

    Scenario: PDF and DOCX export of a hosted quote
      Given a quote has status "sent" or "accepted"
      When a client requests "/api/public/quotes/$slug.pdf" or ".docx"
      Then a server-rendered document is returned matching the quote's public projection
      And cost/margin fields are excluded from the generated document

  Rule: Public quote signing

    @security @known-gap
    Scenario: Signer identity on public quote acceptance is not verified
      Given a quote is hosted at "/c/$slug" and awaiting signature
      When a request hits "/api/public/quotes/$slug.sign" with an arbitrary name and email
      Then the quote is marked signed with that unverified name/email
      # Per security_findings.md #6: the acceptance link itself is the real access control, but
      # the recorded signer identity is not cross-checked against the quote's intended recipient.
      # Flag if this flow is expected to carry legal weight independent of the DocuSign flow.
