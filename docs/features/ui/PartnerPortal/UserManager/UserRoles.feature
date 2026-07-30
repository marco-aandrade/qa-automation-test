Feature: User Roles

Background: Pre-requisites to User ROles
    Given User has access to an 'Partner' account
    And User has access to an 'Vijilan' account
    And user is on 'User Manager' page

    Scenario: Create new Contact User role
        Given User clicks on '+ Portal User' button 
        And User input valid information on 'required_fields'
        And User selects 'Contact' on 'Role(s)' required field
        When User clicks on 'save' button 
        Then User is redirected to 'success' page
        And All input information must be correctly displayed

    Scenario: Edit communication plan listing
        Given User is on 'Communication Plan' page 
        When User selects a 'Subscriber'
        Then The 'Edit a communication plan' page is loaded

    Scenario: Add contact user to communication plan
        Given User is on 'Edit a communication plan' page 
        And User input a 'Contact' user email on 'email notification' field
        And User input a 'Contact' user email on 'emergency' field
        And User input a 'Subscriber' user alongside the 'Contact' user
        When User clicks on 'SAve' button 
        Then User is redirected to 'Communication plan configured' success page
        And The 'Contact' user must be listed on 'email notification'
        And The 'Contact' user must be listed on 'emergency'
        And The 'Subscriber' user must be listed on 'email notification'
        And The 'Subscriber' user must be listed on 'emergency'

    Scenario: Remove contact user to communication 
        Given User is on 'Edit a communication plan' page 
        And User removes the 'Contact' user email from 'email notification' field
        And User removes the 'Contact' user email on 'emergency' field
        When User clicks on 'SAve' button 
        Then User is redirected to 'Communication plan configured' success page
        And The 'Contact' user must be removed from 'email notification'
        And The 'Contact' user must be removed from 'emergency'

    Scenario: Email notifications for contact user
        Given There is a 'Contact' user created on account 
        And THe 'Contact' user is enabled to receive notifications on 'communication plan'
        When A 'Notification' email is sent to account 
        Then The 'Contact' user must receive the email

    Scenario: Stop Email notifications for removed contact user
        Given There is a 'Contact' user created on account 
        And THe 'Contact' user is enabled to receive notifications on 'communication plan'
        But The 'Contact' iser os 'removed' from 'communication plan'
        When A 'Notification' email is sent to account 
        Then The 'Contact' user must not receive the email
    
    Scenario: Contact user trying to become a partner
        Given There is a 'Contact' user created on account 
        And User goes through the 'Become a Partner' process 
        And User creates a 'Password'
        When 'Contact' User tries to login 
        Then User is successfully logged in 
        But An error page is shown to user 
        And There are not any header option to access 
        And There should be a 'MyProfile' on header options
        And There should be a 'Logout' on header options

    Scenario: Contact user with password not possible to log in 
        Given There is a 'Contact' user created on account
        And The 'Master' user creates a 'Password' for the 'Contact' user email
        When 'Contact' User tries to login 
        Then User is successfully logged in 
        But An error page is shown to user 
        And There are not any header option to access 
        And There should be a 'MyProfile' on header options
        And There should be a 'Logout' on header options    

    Scenario: Login Contact user with other Roles 
        Given There is a 'Contact' user created on account
        And The 'Master' user creates a 'Password' for the 'Contact' user email
        But the 'Contact' user is also '<user_role>'
        When 'Contact' User tries to login 
        Then User is successfully logged in 
        And Respective roles header pages must be available
        Examples: User roles
            | user_role  |
            | Master     | 
            | Operations |
            | Sales      |
            | Billing    |
