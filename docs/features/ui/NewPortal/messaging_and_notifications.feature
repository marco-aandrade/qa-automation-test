Feature: Unified messaging, notifications, and preferences
  As a user of the platform
  I want relevant email/SMS notifications with control over my preferences
  So that I stay informed without being spammed, and every send is auditable

  Rule: Email notifications (Resend)

    Scenario Outline: Templated email is sent for a lifecycle event
      Given a "<event>" occurs
      Then a "<template>" email is sent via Resend
      And an entry is recorded in message_log with a dedupe key and provider message ID

      Examples:
        | event                       | template         |
        | new partner user welcomed    | welcome          |
        | quote sent to a client        | quote_sent       |
        | contract signed                | contract_signed  |
        | invoice becomes due             | invoice_due      |

    Scenario: Duplicate send is deduped
      Given a "quote_sent" email was already sent for a given quote with a specific dedupe key
      When the same event fires again with the same dedupe key
      Then no duplicate email is sent
      And message_log reflects only the original send

  Rule: SMS notifications (Twilio)

    Scenario: SMS is sent only to opted-in numbers
      Given a partner user has sms_opt_in = true and a valid E.164 phone number
      When an SMS-eligible event occurs
      Then an SMS is sent via Twilio
      And logged in message_log

    Scenario: SMS is not sent to non-opted-in numbers
      Given a partner user has sms_opt_in = false
      When an SMS-eligible event occurs
      Then no SMS is sent to that user

    Scenario: Invalid phone number is rejected before send
      Given a phone number does not conform to E.164 format
      When an SMS send is attempted
      Then it is rejected before reaching Twilio
      And no message_log entry with a provider ID is created

  Rule: Inbound Twilio webhook (STOP/START)

    Scenario: Inbound STOP unsubscribes the user
      Given a user previously opted in to SMS
      When Twilio posts an inbound "STOP" message with a valid HMAC signature
      Then sms_opt_in is set to false for that phone number
      And no further SMS are sent to it

    Scenario: Inbound START re-subscribes the user
      Given a user previously opted out via STOP
      When Twilio posts an inbound "START" message with a valid HMAC signature
      Then sms_opt_in is set to true for that phone number

    @security
    Scenario: Inbound webhook with an invalid signature is rejected
      Given a request is posted to "/api/public/twilio.inbound"
      And its X-Twilio-Signature does not match the expected HMAC for the payload/URL
      Then the request is rejected
      And no opt-in/opt-out state is changed
      # Confirms fail-closed HMAC verification per security_findings.md (area 6, "looks safe").

  Rule: Notification preferences

    Scenario: User updates notification preferences
      Given I am signed in
      When I update my notification_preferences in "/settings" via NotificationPreferencesCard
      Then future notifications respect my updated channel/category preferences

    Scenario: Marketing opt-in is independent from transactional notifications
      Given marketing_opt_in is false for a user
      When a transactional event occurs (e.g. invoice_due)
      Then the transactional email is still sent
      But no marketing email is sent to that user
