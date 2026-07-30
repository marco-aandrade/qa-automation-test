Feature: Partner onboarding, approval, and team management
  As a partner organization and Vijilan staff
  I want a controlled onboarding and team-invitation flow
  So that only vetted partners and their invited teammates gain access

  Rule: Partner application approval workflow

    Scenario: New partner is pending approval
      Given a new partner organization has just signed up
      Then its status is "pending"
      And its users see the "PendingApprovalBanner" throughout the app

    Scenario: Vijilan staff approves a pending partner
      Given I am signed in as Vijilan staff with admin access
      And a partner organization "Acme MSP" is pending
      When I approve "Acme MSP" in "/admin/partners"
      Then "Acme MSP"'s status becomes "active"
      And its users no longer see the pending-approval banner
      And the approval action is recorded in the audit log

    Scenario: Non-admin cannot approve partners
      Given I am signed in as a regular partner user (not Vijilan staff)
      When I attempt to call the partner-approval server function directly
      Then the request is rejected as forbidden
      And the partner's status is unchanged

    Scenario: Vijilan staff rejects a pending partner
      Given a partner organization "Shady VAR" is pending
      When I reject "Shady VAR" in "/admin/partners"
      Then "Shady VAR"'s status becomes "rejected"
      And its users can no longer sign in to the partner console

  Rule: Onboarding tasks and wizard

    Scenario: New partner sees an onboarding wizard
      Given I am a newly approved partner user
      When I first sign in
      Then the "OnboardingWizard" is displayed
      And it tracks completion of onboarding tasks defined in onboarding-tasks.ts

  Rule: Team invites are tokenized and single-use

    Scenario: Owner invites a teammate
      Given I am signed in as a partner owner
      When I invite "newhire@partnerco.com" with role "engineer"
      Then a tokenized invite link is generated at "/invite/$token"
      And an invite email is sent via Resend

    Scenario: Invitee accepts using a matching signed-in email
      Given I received an invite link for "newhire@partnerco.com"
      And I am signed in as "newhire@partnerco.com"
      When I open "/invite/$token"
      Then I am added to the partner organization with the invited role
      And the invite token is marked consumed

    Scenario: Invitee's signed-in email does not match the invited email
      Given I received an invite link for "newhire@partnerco.com"
      But I am signed in as "someoneelse@partnerco.com"
      When I open "/invite/$token"
      Then the invite is rejected
      And I am not added to the partner organization

    Scenario: Invite token is reused after acceptance
      Given an invite token has already been accepted once
      When it is opened again
      Then it is rejected as already used

    Scenario: Invite token has expired
      Given an invite token was issued beyond its validity window
      When it is opened
      Then it is rejected as expired
      And the user is offered a way to request a new invite

  Rule: Legal acceptance gates access

    Scenario: First-time user must accept legal terms
      Given I am signed in but have not yet accepted the current Terms/Privacy/Cookies versions
      When I attempt to use the app
      Then I am presented with the legal-acceptance gate
      And I cannot proceed until I accept

    Scenario: Legal terms are versioned
      Given I previously accepted an older version of the Terms
      And a newer version has since been published
      When I sign in
      Then I am prompted to accept the updated Terms before proceeding
