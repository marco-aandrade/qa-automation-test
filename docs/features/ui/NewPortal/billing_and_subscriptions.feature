Feature: Billing and subscriptions
  As a partner user
  I want to view my invoices and subscriptions
  So that I can track what I owe and what services are active

  Rule: Invoices

    Scenario: View invoice list
      Given I am signed in as a partner user
      When I open "/billing"
      Then I see invoices scoped to my own partner organization only

    Scenario: Cross-tenant invoice access is denied
      Given an invoice belongs to "Beta VAR"
      When an "Acme MSP" user requests that invoice directly by ID
      Then access is denied by RLS

  Rule: Subscriptions

    Scenario: View active subscriptions
      Given I am signed in as a partner user
      When I open "/subscriptions"
      Then I see subscriptions tied to my clients' active coverage

    Scenario: Subscription reflects an accepted quote
      Given a quote for "ThreatRespond" coverage was accepted
      Then a corresponding subscription record is created or updated
      And it is visible on "/subscriptions"

  Rule: Stripe sync (planned, not yet wired per project docs)

    Scenario: Stripe sync is not yet active
      Given Stripe integration is documented as "planned, not yet wired"
      When billing data is viewed
      Then it reflects Lovable Cloud (Supabase) table data only, not live Stripe state
      # This scenario documents current state so it can be updated once Stripe sync ships.
