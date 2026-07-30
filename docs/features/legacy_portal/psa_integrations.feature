@legacy_portal
Feature: PSA Integrations - ConnectWise, Autotask, Freshservice, Halo
  As a Partner Administrator
  I want to configure and manage PSA integrations on the Partner Portal
  So that tickets and company mappings are synchronized between Vijilan and my PSA platform

  Background:
    Given the user is logged in to the Partner Portal
    And the partner account has status "active" and stage "approved"
    And the user has the "partner_master" role

  # ---------------------------------------------------------------------------
  # CRM INTEGRATION STATUS VISIBILITY
  # ---------------------------------------------------------------------------

  @regression @integration @happy_flow
  Scenario: Approved partner sees PSA integration status icons in the partner list
    Given the partner is in stage "approved"
    And the partner has a ConnectWise integration configured
    When a Vijilan staff member views the partner list
    Then the partner row displays integration status icons for ConnectWise
    And the partner row displays integration status icons for Autotask
    And the partner row displays integration status icons for Freshservice

  @regression @integration @unhappy_flow
  Scenario Outline: Non-approved partner does not see PSA integration status icons
    Given the partner is in stage "<stage>"
    When a Vijilan staff member views the partner list
    Then the partner row does not display any PSA integration status icons
    Examples:
      | stage               |
      | trial               |
      | waiting_validation  |
      | msa_signature       |
      | denied              |
      | canceled            |

  # ---------------------------------------------------------------------------
  # TICKET EMAIL NOTIFICATION DEFAULT BY CRM TYPE
  # ---------------------------------------------------------------------------

  @regression @unit @happy_flow
  Scenario: New user created under a non-ConnectWise partner defaults ticket notifications to ON
    Given the partner CRM type is "autotask"
    When a new partner user is created
    Then the ticket email notification setting defaults to "enabled"

  @regression @unit @happy_flow
  Scenario: New user created under a ConnectWise partner defaults ticket notifications to OFF
    Given the partner CRM type is "connectwise"
    When a new partner user is created
    Then the ticket email notification setting defaults to "disabled"

  @regression @unit @edge_case
  Scenario: Ticket notification checkbox is only visible to partner users on the profile form
    Given the user is a partner user with a valid session partnerID and a permitted partner role
    When the user views the My Profile page
    Then the ticket email notification checkbox is visible

  @regression @unit @unhappy_flow
  Scenario: Ticket notification checkbox is not rendered for non-partner users
    Given the user does not have a partnerID in session
    When the user views the My Profile page
    Then the ticket email notification checkbox is not present on the form

  # ---------------------------------------------------------------------------
  # PSA CREDENTIAL STORAGE AND PARTNER ACCOUNT EDIT
  # ---------------------------------------------------------------------------

  @regression @integration @happy_flow
  Scenario: Partner master can access the partner account edit page to configure PSA credentials
    Given the user has the "partner_master" role
    When the user navigates to "partner/account/edit"
    Then the page loads successfully
    And the PSA integration configuration section is displayed

  @regression @integration @unhappy_flow
  Scenario Outline: Non-master partner roles cannot access the account edit page
    Given the user has the "<role>" role
    When the user navigates to "partner/account/edit"
    Then access is denied
    Examples:
      | role               |
      | partner_sales      |
      | partner_operations |
      | partner_trial      |
      | subscriber_analyst |

  @regression @unit @happy_flow
  Scenario: Partner selects a standard PSA from the CRM dropdown and saves
    Given the user is on the partner account edit page
    When the user selects "<crm>" from the CRM dropdown
    And the user saves the form
    Then the partner_crm value is stored as "<crm>"
    And the partner_crm_other field is stored as an empty string
    Examples:
      | crm          |
      | connectwise  |
      | autotask     |
      | freshservice |
      | halo         |

  @regression @unit @happy_flow
  Scenario: Partner selects "Other" CRM and provides a custom name
    Given the user is on the partner account edit page
    When the user selects "Other" from the CRM dropdown
    And the user enters "MyCustomPSA" in the Other CRM field
    And the user saves the form
    Then the partner_crm value is stored as "Other"
    And the partner_crm_other value is stored as "MyCustomPSA"

  @regression @unit @unhappy_flow
  Scenario: Partner selects "Other" CRM but leaves the custom name blank
    Given the user is on the partner account edit page
    When the user selects "Other" from the CRM dropdown
    And the user leaves the Other CRM field empty
    And the user submits the form
    Then a validation error "Other CRM field is required" is displayed
    And the form is not saved

  @regression @unit @edge_case
  Scenario: Switching from "Other" to a standard CRM clears the custom CRM name
    Given the partner has CRM set to "Other" with partner_crm_other "MyCustomPSA"
    When the user selects "connectwise" from the CRM dropdown
    And the user saves the form
    Then the partner_crm value is stored as "connectwise"
    And the partner_crm_other field is stored as an empty string

  @regression @unit @unhappy_flow
  Scenario: Demo partner cannot save PSA configuration changes
    Given the user has the "partner_demo" role
    When the user submits the partner account edit form
    Then a server-side error "You cannot perform this action in the demo environment!" is returned
    And no changes are persisted

  # ---------------------------------------------------------------------------
  # CONNECTWISE - CREDENTIAL VALIDATION
  # ---------------------------------------------------------------------------

  @regression @integration @happy_flow
  Scenario: Successfully retrieve ConnectWise credentials for a partner
    Given a valid "partnerId" is set in the request header
    When a GET request is made to "/integrators/connectwise"
    Then the response status is 200
    And the response body contains "site"
    And the response body contains "site_url"
    And the response body contains "my_company_id"
    And the response body contains "public_key"
    And the response body contains "private_key"

  @regression @integration @unhappy_flow
  Scenario: Cannot retrieve ConnectWise credentials when partnerId header is missing
    Given the "partnerId" header is not set
    When a GET request is made to "/integrators/connectwise"
    Then the response status is 400
    And the response body contains error "Parameter 'partnerId' not set"

  @regression @integration @unhappy_flow
  Scenario Outline: Cannot retrieve ConnectWise credentials when partnerId is invalid
    Given the "partnerId" header is set to a value of type "<type>"
    When a GET request is made to "/integrators/connectwise"
    Then the response status is 400
    And the response body contains error "Parameter 'partnerId' with incorrect value"
    Examples:
      | type    |
      | string  |
      | boolean |
      | float   |

  @regression @integration @unhappy_flow
  Scenario: Cannot retrieve ConnectWise credentials when partner has no credentials configured
    Given an existing partner has no ConnectWise credentials saved
    When a GET request is made to "/integrators/connectwise" with that partner's ID
    Then the response status is 404
    And the response body contains error "'partnerId' does not have credentials"

  @regression @integration @happy_flow
  Scenario: ConnectWise credential test connection succeeds with valid credentials
    Given the user is on the Credentials step of ConnectWise setup
    And the user has entered valid site, site_url, client_company_id, public_key, and private_key
    When the user clicks "Test Connection"
    Then the message "Done! Credential has been validated successfully!" is displayed

  @regression @integration @unhappy_flow
  Scenario Outline: ConnectWise credential test fails when a required field is invalid
    Given the user is on the Credentials step of ConnectWise setup
    And the user has entered invalid data for "<required_field>"
    When the user clicks "Test Connection"
    Then the "Invalid Credentials" error message is displayed
    Examples:
      | required_field    |
      | site              |
      | site_url          |
      | client_company_id |
      | publicKey         |
      | privateKey        |

  # ---------------------------------------------------------------------------
  # CONNECTWISE - BOARD AND STATUS MAPPING
  # ---------------------------------------------------------------------------

  @regression @integration @happy_flow
  Scenario: ConnectWise setup - Configure step accepts all required board status mappings
    Given the user is on the Configure step of ConnectWise setup
    And the user has selected values for all required fields
    When the user clicks "Next"
    Then the user is advanced to the Review step
    And all entered configuration values are listed for review

  @regression @integration @unhappy_flow
  Scenario Outline: ConnectWise setup - Configure step blocks progression when a status mapping is missing
    Given the user is on the Configure step of ConnectWise setup
    And the user has not selected a value for "<required_field>"
    When the user clicks "Next"
    Then a validation error for the missing "<required_field>" is displayed
    And the user remains on the Configure step
    Examples:
      | required_field       |
      | security_board       |
      | created_at_client    |
      | escalated_to_client  |
      | escalated_to_vijilan |
      | closed_in_client     |
      | closed_in_vijilan    |
      | default_note_type    |

  @regression @integration @happy_flow
  Scenario: ConnectWise service boards are retrieved and displayed for mapping
    Given the user is authenticated against ConnectWise with valid credentials
    When the system requests the list of service boards
    Then the response status is 200
    And a list of available service boards is returned for selection

  # ---------------------------------------------------------------------------
  # AUTOTASK - CREDENTIAL VALIDATION
  # ---------------------------------------------------------------------------

  @regression @integration @happy_flow
  Scenario: Successfully retrieve Autotask credentials for a partner
    Given a valid "partnerId" is set in the request header
    When a GET request is made to "/integrators/autotask"
    Then the response status is 200
    And the response body contains "url"
    And the response body contains "api_key"

  @regression @integration @unhappy_flow
  Scenario: Cannot retrieve Autotask credentials when partnerId header is missing
    Given the "partnerId" header is not set
    When a GET request is made to "/integrators/autotask"
    Then the response status is 400
    And the response body contains error "Parameter 'partnerId' not set"

  @regression @integration @unhappy_flow
  Scenario: Cannot retrieve Autotask credentials when partner has no credentials configured
    Given an existing partner has no Autotask credentials saved
    When a GET request is made to "/integrators/autotask" with that partner's ID
    Then the response status is 404
    And the response body contains error "'partnerId' does not have credentials"

  # ---------------------------------------------------------------------------
  # AUTOTASK - QUEUE AND STATUS MAPPING
  # ---------------------------------------------------------------------------

  @regression @integration @happy_flow
  Scenario: Successfully list Autotask queues with valid credentials
    Given the partner has valid Autotask credentials
    When a POST request is made to "/api/v1/integrators/autotask/queues" with the partner credentials in the payload
    Then the response status is 200
    And the response contains a list of objects each with "id" and "name"
    And inactive queues are excluded from the list

  @regression @integration @happy_flow
  Scenario: Successfully list Autotask ticket statuses with valid credentials
    Given the partner has valid Autotask credentials
    When a POST request is made to "/api/v1/integrators/autotask/statuses" with the partner credentials in the payload
    Then the response status is 200
    And the response contains a list of objects each with "id" and "name"

  @regression @integration @happy_flow
  Scenario: Autotask queue list returns empty when no active queues are found
    Given the Autotask ticket fields endpoint returns a queueID field with no active picklist values
    When a POST request is made to "/api/v1/integrators/autotask/queues"
    Then the response status is 200
    And the response data is an empty list

  @regression @integration @unhappy_flow
  Scenario: Autotask queue listing fails when zone resolution returns an error
    Given the Autotask zone information API returns HTTP 403
    When a POST request is made to "/api/v1/integrators/autotask/queues"
    Then the response status is 500
    And the response body contains "Internal error"

  @regression @integration @unhappy_flow
  Scenario: Autotask queue listing fails when credentials are invalid
    Given the Autotask ticket fields endpoint returns HTTP 401
    When a POST request is made to "/api/v1/integrators/autotask/queues" with invalid credentials
    Then the response status is 500

  @regression @integration @unhappy_flow
  Scenario: Autotask queues endpoint returns 422 when username is missing from payload
    When a POST request is made to "/api/v1/integrators/autotask/queues" without the "username" field in the payload
    Then the response status is 422
    And the response body contains validation errors for "username"

  @regression @integration @edge_case
  Scenario: Autotask zone URL with trailing slash is normalized before use
    Given the Autotask zone API returns a base URL with a trailing slash
    When a POST request is made to "/api/v1/integrators/autotask/queues"
    Then the ticket fields API is called at the correctly normalized endpoint URL

  # ---------------------------------------------------------------------------
  # AUTOTASK - WEBHOOK SETUP
  # ---------------------------------------------------------------------------

  @regression @integration @happy_flow
  Scenario: Autotask webhook setup creates ticket and note webhooks after credentials are stored
    Given a new Autotask integrator is stored for the partner
    And the Autotask credentials are valid
    When the integrator webhook setup job is processed
    Then a Ticket Webhook named "Vijilan Ticket Webhook" is created in Autotask
    And a Ticket Note Webhook named "Vijilan Ticket Note Webhook" is created in Autotask
    And both webhooks are subscribed to create, update, and delete events
    And the required ticket fields are registered on the ticket webhook
    And the integrator setup record is updated with the returned webhook IDs and GUIDs

  @regression @integration @unhappy_flow
  Scenario: Autotask webhook setup records error state when credentials are invalid
    Given a new Autotask integrator is stored for the partner
    And the Autotask credentials are invalid
    When the integrator webhook setup job is processed
    Then the integrator setup record is updated with status "error"
    And the setup record contains an error message and a failed_at timestamp

  @regression @integration @unhappy_flow
  Scenario: Autotask webhook setup records error when the Autotask webhook API returns a server error
    Given a new Autotask integrator is stored for the partner
    And the Autotask API returns HTTP 500 when creating the ticket webhook
    When the integrator webhook setup job is processed
    Then the integrator setup record stores the error details without the job rethrowing the exception

  # ---------------------------------------------------------------------------
  # FRESHSERVICE - CREDENTIAL VALIDATION
  # ---------------------------------------------------------------------------

  @regression @integration @happy_flow
  Scenario: Successfully retrieve Freshservice credentials for a partner
    Given a valid "partnerId" is set in the request header
    When a GET request is made to "/integrators/freshservice"
    Then the response status is 200
    And the response body contains "url"
    And the response body contains "api_key"

  @regression @integration @unhappy_flow
  Scenario: Cannot retrieve Freshservice credentials when partnerId header is missing
    Given the "partnerId" header is not set
    When a GET request is made to "/integrators/freshservice"
    Then the response status is 400
    And the response body contains error "Parameter 'partnerId' not set"

  @regression @integration @unhappy_flow
  Scenario Outline: Cannot retrieve Freshservice credentials when partnerId type is invalid
    Given the "partnerId" header is set to a value of type "<type>"
    When a GET request is made to "/integrators/freshservice"
    Then the response status is 400
    And the response body contains error "Parameter 'partnerId' with incorrect value"
    Examples:
      | type    |
      | string  |
      | boolean |
      | float   |

  @regression @integration @unhappy_flow
  Scenario: Cannot retrieve Freshservice credentials when partner has no credentials configured
    Given an existing partner has no Freshservice credentials saved
    When a GET request is made to "/integrators/freshservice" with that partner's ID
    Then the response status is 404
    And the response body contains error "'partnerId' does not have credentials"

  # ---------------------------------------------------------------------------
  # FRESHSERVICE - REQUESTERS, CATEGORIES, DEPARTMENTS
  # ---------------------------------------------------------------------------

  @regression @integration @happy_flow
  Scenario: Successfully list active Freshservice requesters
    Given the partner has valid Freshservice credentials
    When a POST request is made to "/api/v1/integrators/freshservice/requesters"
    Then the response status is 200
    And the response contains a list of objects each with "id" and "name"
    And each name is formatted as "FirstName (email@example.com)"
    And the list is sorted alphabetically by name
    And requesters without a primary_email are excluded
    And inactive requesters are excluded

  @regression @integration @happy_flow
  Scenario: Freshservice requesters aggregates results across multiple pages
    Given the Freshservice API returns 100 requesters on page 1 and 50 on page 2
    When a POST request is made to "/api/v1/integrators/freshservice/requesters"
    Then the response status is 200
    And the response contains 150 requesters in total

  @regression @integration @happy_flow
  Scenario: Freshservice requesters returns raw API objects when full flag is set
    When a POST request is made to "/api/v1/integrators/freshservice/requesters" with "full" set to true
    Then the response status is 200
    And the response data contains the raw requester objects from all pages without formatting

  @regression @integration @unhappy_flow
  Scenario: Freshservice requesters returns 500 when the API token is unauthorized
    Given the Freshservice API returns HTTP 401
    When a POST request is made to "/api/v1/integrators/freshservice/requesters"
    Then the response status is 500

  @regression @integration @unhappy_flow
  Scenario: Freshservice requesters returns 422 when token is missing from payload
    When a POST request is made to "/api/v1/integrators/freshservice/requesters" without the "token" field
    Then the response status is 422
    And the response body contains validation errors for "token"

  @regression @integration @happy_flow
  Scenario: Successfully list Freshservice ticket categories
    Given the partner has valid Freshservice credentials
    When a POST request is made to "/api/v1/integrators/freshservice/categories"
    Then the response status is 200
    And the response contains a list of objects each with "id" and "name"
    And the list is sorted alphabetically by name

  @regression @integration @happy_flow
  Scenario: Freshservice categories returns an empty list when no category field is configured
    Given the Freshservice ticket form fields do not include a "category" field
    When a POST request is made to "/api/v1/integrators/freshservice/categories"
    Then the response status is 200
    And the response data is an empty list

  @regression @integration @happy_flow
  Scenario: Successfully list Freshservice departments with pagination
    Given the Freshservice API returns 100 departments on page 1 and 30 on page 2
    When a POST request is made to "/api/v1/integrators/freshservice/departments"
    Then the response status is 200
    And the response contains 130 departments in total

  @regression @integration @edge_case
  Scenario: Freshservice URL containing a path is normalized to scheme and host only
    Given the partner provides a Freshservice URL with a path component
    When a POST request is made to "/api/v1/integrators/freshservice/requesters"
    Then the Freshservice API is called using only the scheme and host of the provided URL

  # ---------------------------------------------------------------------------
  # HALO PSA - CREDENTIAL VALIDATION
  # ---------------------------------------------------------------------------

  @regression @integration @happy_flow
  Scenario: Successfully retrieve Halo PSA credentials for a partner
    Given a valid "partnerId" is set in the request header
    When a GET request is made to "/integrators/halo"
    Then the response status is 200
    And the response body contains "url"
    And the response body contains "api_key"

  @regression @integration @unhappy_flow
  Scenario: Cannot retrieve Halo credentials when partnerId header is missing
    Given the "partnerId" header is not set
    When a GET request is made to "/integrators/halo"
    Then the response status is 400
    And the response body contains error "Parameter 'partnerId' not set"

  @regression @integration @unhappy_flow
  Scenario Outline: Cannot retrieve Halo credentials when partnerId type is invalid
    Given the "partnerId" header is set to a value of type "<type>"
    When a GET request is made to "/integrators/halo"
    Then the response status is 400
    And the response body contains error "Parameter 'partnerId' with incorrect value"
    Examples:
      | type    |
      | string  |
      | boolean |
      | float   |

  # ---------------------------------------------------------------------------
  # HALO PSA - CLIENTS, TICKET SYNC
  # ---------------------------------------------------------------------------

  @regression @integration @happy_flow
  Scenario: Successfully list Halo PSA clients with valid credentials
    Given the partner has valid Halo PSA credentials including tenant_id, client_id, client_secret, and base_url
    When a POST request is made to "/api/v1/integrators/halo/clients"
    Then the response status is 200
    And the response contains a list of objects each with "id" and "name"

  @regression @integration @happy_flow
  Scenario: Halo clients returns raw API response when full flag is set
    When a POST request is made to "/api/v1/integrators/halo/clients" with "full" set to true
    Then the response status is 200
    And the response body contains the raw Halo API response with nested client objects

  @regression @integration @happy_flow
  Scenario: Halo clients accepts pagination parameters and forwards them to the Halo API
    When a POST request is made to "/api/v1/integrators/halo/clients" with pagination params page_no 2 and page_size 50
    Then the response status is 200
    And the Halo API is called with the provided pagination parameters

  @regression @integration @happy_flow
  Scenario: Halo clients returns empty list when the account has no clients
    Given the Halo PSA clients endpoint returns an empty clients array
    When a POST request is made to "/api/v1/integrators/halo/clients"
    Then the response status is 200
    And the response data is an empty list

  @regression @integration @unhappy_flow
  Scenario: Halo clients returns 500 when authentication against Halo fails
    Given the Halo token endpoint returns HTTP 401
    When a POST request is made to "/api/v1/integrators/halo/clients"
    Then the response status is 500
    And the response body contains "Internal error"

  @regression @integration @unhappy_flow
  Scenario: Halo clients returns 500 when the Halo clients API endpoint returns a server error
    Given the Halo PSA clients endpoint returns HTTP 500
    When a POST request is made to "/api/v1/integrators/halo/clients"
    Then the response status is 500

  @regression @integration @unhappy_flow
  Scenario: Halo clients returns 422 when partner_id is missing
    When a POST request is made to "/api/v1/integrators/halo/clients" without "partner_id"
    Then the response status is 422
    And the response body contains validation errors for "partner_id"

  @regression @integration @unhappy_flow
  Scenario: Halo clients returns 422 when required payload fields are incomplete
    When a POST request is made to "/api/v1/integrators/halo/clients" with an incomplete payload containing only tenant_id
    Then the response status is 422
    And the response body contains "Invalid payload for halo"

  @regression @integration @happy_flow
  Scenario: Ticket created in Halo PSA is synced to Vijilan
    Given a ticket exists in Halo PSA with a title, description, and priority
    When the Halo webhook consumption process is triggered
    Then a corresponding ticket with matching data is created in the Vijilan platform

  @regression @integration @happy_flow
  Scenario: Ticket created in Vijilan Partner Portal is synced to Halo PSA
    Given a ticket exists in the Vijilan Partner Portal with a title, description, and priority
    When the Vijilan integrator sync process runs
    Then a corresponding ticket with matching data is created in Halo PSA

  @regression @integration @unhappy_flow
  Scenario Outline: Ticket sync from Halo to Vijilan fails gracefully on integration error
    Given a ticket exists in Halo PSA
    And there is an integration error with "<system>"
    When the Halo webhook consumption process is triggered
    Then the process completes with an error state
    And an error log entry is generated referencing "<system>"
    Examples:
      | system      |
      | VijilanJobs |
      | SQS         |
      | HaloWebhook |
      | Revamp      |

  @regression @integration @unhappy_flow
  Scenario Outline: Ticket sync from Vijilan to Halo fails gracefully on integration error
    Given a ticket exists in the Vijilan Partner Portal
    And there is an integration error with "<system>"
    When the Vijilan integrator sync process runs
    Then the process completes with an error state
    And an error log entry is generated referencing "<system>"
    Examples:
      | system      |
      | VijilanJobs |
      | SQS         |
      | HaloWebhook |
      | Revamp      |

  # ---------------------------------------------------------------------------
  # CROSS-PSA - CREDENTIAL VALIDATION ENDPOINT
  # ---------------------------------------------------------------------------

  @regression @integration @happy_flow
  Scenario: Credential validation endpoint returns valid=true for correct Halo credentials
    Given the user sends valid Halo credentials including tenant_id, client_id, client_secret, and base_url
    When a POST request is made to "/api/v1/integrators/settings/validate-credentials"
    Then the response status is 200
    And the response body contains "valid" equal to true

  @regression @integration @happy_flow
  Scenario: Credential validation endpoint returns valid=true for correct Autotask credentials
    Given the user sends valid Autotask credentials including username and password in the payload
    When a POST request is made to "/api/v1/integrators/settings/validate-credentials"
    Then the response status is 200
    And the response body contains "valid" equal to true

  @regression @integration @happy_flow
  Scenario: Credential validation endpoint returns valid=true for correct Freshservice credentials
    Given the user sends valid Freshservice credentials including a token and url in the payload
    When a POST request is made to "/api/v1/integrators/settings/validate-credentials"
    Then the response status is 200
    And the response body contains "valid" equal to true

  @regression @integration @unhappy_flow
  Scenario: Credential validation returns valid=false when Halo client_secret is incorrect
    Given the user sends Halo credentials with an incorrect client_secret
    When a POST request is made to "/api/v1/integrators/settings/validate-credentials"
    Then the response status is 200
    And the response body contains "valid" equal to false

  @regression @integration @unhappy_flow
  Scenario: Credential validation returns valid=false when Autotask username does not exist
    Given the user sends Autotask credentials with a username that does not exist in Autotask
    When a POST request is made to "/api/v1/integrators/settings/validate-credentials"
    Then the response status is 200
    And the response body contains "valid" equal to false

  @regression @integration @unhappy_flow
  Scenario: Credential validation returns valid=false when Freshservice token is revoked
    Given the user sends Freshservice credentials with a token that has been revoked
    When a POST request is made to "/api/v1/integrators/settings/validate-credentials"
    Then the response status is 200
    And the response body contains "valid" equal to false

  @regression @unit @unhappy_flow
  Scenario: Credential validation returns 422 when integrator_type is missing
    When a POST request is made to "/api/v1/integrators/settings/validate-credentials" without the "integrator_type" field
    Then the response status is 422
    And the response body contains validation errors for "integrator_type"

  @regression @unit @unhappy_flow
  Scenario: Credential validation returns 422 when integrator_type is unsupported
    When a POST request is made to "/api/v1/integrators/settings/validate-credentials" with integrator_type set to "unsupported_type"
    Then the response status is 422
    And the response body contains validation errors for "integrator_type"

  @regression @unit @unhappy_flow
  Scenario: Credential validation returns 422 when Halo base_url is not a valid URL
    When a POST request is made to "/api/v1/integrators/settings/validate-credentials" with base_url set to "not-a-url"
    Then the response status is 422
    And the response body contains validation errors for "base_url"

  @regression @unit @unhappy_flow
  Scenario: Credential validation returns 422 when the payload field is not an object
    When a POST request is made to "/api/v1/integrators/settings/validate-credentials" with "payload" set to a non-object value
    Then the response status is 422
    And the response body contains validation errors for "payload"

  @regression @unit @unhappy_flow
  Scenario: Credential validation returns 401 for unauthenticated requests
    Given the request does not include a valid Bearer token
    When a POST request is made to "/api/v1/integrators/settings/validate-credentials"
    Then the response status is 401

  # ---------------------------------------------------------------------------
  # CROSS-PSA - PARTNER ACCOUNT EDIT - BILLING AND TECHNICAL CONTACTS
  # ---------------------------------------------------------------------------

  @regression @unit @unhappy_flow
  Scenario: Partner account edit form requires billing contact
    Given the user is on the partner account edit page
    When the user submits the form with the billing contact field empty
    Then a validation error "Billing Contact field is required" is displayed
    And the form is not saved

  @regression @unit @unhappy_flow
  Scenario: Partner account edit form requires technical contact
    Given the user is on the partner account edit page
    When the user submits the form with the technical contact field empty
    Then a validation error "Technical Contact field is required" is displayed
    And the form is not saved

  # ---------------------------------------------------------------------------
  # PSA SETUP NAVIGATION - SHARED FLOWS
  # ---------------------------------------------------------------------------

  @regression @unit @happy_flow
  Scenario Outline: User can navigate back to the previous step in PSA setup
    Given the user is on the "<page>" step of the "<psa>" integration setup
    When the user clicks the "Back" button
    Then the user is taken to the previous step
    Examples:
      | psa          | page        |
      | connectwise  | Credentials |
      | connectwise  | Configure   |
      | connectwise  | Review      |
      | autotask     | Credentials |
      | autotask     | Configure   |
      | freshservice | Credentials |
      | freshservice | Configure   |
      | halo         | Credentials |
      | halo         | Configure   |

  @regression @unit @happy_flow
  Scenario Outline: User can cancel the PSA setup from any step and return to the Integrators home page
    Given the user is on the "<page>" step of the "<psa>" integration setup
    When the user clicks the cancel button
    Then the user is redirected to the Integrators home page
    Examples:
      | psa          | page        |
      | connectwise  | Get Started |
      | connectwise  | Credentials |
      | connectwise  | Configure   |
      | connectwise  | Review      |
      | autotask     | Get Started |
      | freshservice | Get Started |
      | halo         | Get Started |

  @regression @unit @happy_flow
  Scenario Outline: Completing the Review step finalizes PSA setup and returns to the home page
    Given the user is on the "Review" step of the "<psa>" integration setup
    And all setup steps have been completed with valid data
    When the user clicks "Finish"
    Then the user is redirected to the Integrators home page
    And the PSA integration status for "<psa>" is shown as active
    Examples:
      | psa          |
      | connectwise  |
      | autotask     |
      | freshservice |
      | halo         |
