Feature: Become a Partner - MSA Agreement
  As a 'Partner' on Trial
  I want to login on 'Partner Portal' 
  So that I can access the available modules

Background: 
  Given User has successfully created a 'new account'
  And User has setup a new 'Password'
  And User has approved the 'MSA agreement'
  And User is on 'Trial Status'

  #01 Header
  Scenario: Blocked views on Header options
    Given User is on 'Home' page
    When User checks on 'Header' options
    Then 'Report' option is on 'grey'
    But User clicks on 'Report'
    Then User is redirected to 'Trial Limitation Payment' page

  #02 Header
  Scenario Outline: Available views on Header options
    Given User is on 'Home' page
    When User checks on '<header_views>' options
    Then The '<header_views>' is 'white' color to indicate available
    And The '<available_views>' 
    Example: 
      | header_views |
      | Analytics    |
      | Library      |
      | Sales        |
      | Operations   |
      | Support      |
      | Profile      |

#03 Operations
  Scenario Outline: Blocked views on Operations list
    Given User is on 'Home' page
    When User clicks on 'Operations' dropdown list on header
    Then The 'Operations' options are opened
    And The 'Threat Sensor' option is not displayed
    And The '<blocked_views>' is 'gray' color to indicate blocked
    Example: 
      | blocked_views     |
      | Comm Plan         |
      | Exceptions        |
      | Issues            |
      | Locations Manager |
      | Cribl             | 

#04 Operations
  Scenario Outline: Blocked views on Operations list redirect to Payment Page
    Given User is on 'Home' page
    And User has the 'Operations' dropdown list opened
    When User clicks on '<blocked_views>'
    Then User is redirected to 'Trial Limitation Payment' page
    Example: 
      | blocked_views     |
      | Comm Plan         |
      | Exceptions        |
      | Issues            |
      | Locations Manager |
      | Cribl             |       

#05 Operations
  Scenario Outline: Available views on Operations list
    Given User is on 'Home' page
    When User clicks on 'Operations' dropdown list on header
    Then The 'Operations' options are opened 
    And The '<available_views>' is 'white' color to indicate available
    Example: 
      | available_views |
      | Assets          |
      | Credentials     |
      | Search Events   |
      | To-do List      |

#06 Operations
  Scenario Outline: Available views on Operations list redirect to Respective Page
    Given User is on 'Home' page
    And User has the 'Operations' dropdown list opened
    When User clicks on '<available_views>'
    Then User is redirected to '<available_views>' page
    Example: 
      | available_views |
      | Assets          |
      | Credentials     |
      | Search Events   |
      | To-do List      |      

#07 Profile
  Scenario Outline: Blocked Views on Profile dropdown list (No PSA)
    Given User is on 'Home' page
    And User has the 'ProfileName' dropdown list opened
    When User clicks on 'Integration' dropdown list on header
    Then The '<blocked_views>' is 'gray' color to indicate blocked
    Example: 
      | blocked_views  |
      | Autotask       |
      | Zendesk        |
      | Freshservice   |
      | Connectwise    |     
      | White Labeling |

#08 Profile      
  Scenario Outline: Blocked Views on Profile dropdown list (No PSA) redirect to Payment Page
    Given User is on 'Home' page
    And User has the 'ProfileName' dropdown list opened
    And User has the 'Integration' dropdown list opened
    When User clicks on '<blocked_views>'
    Then User is redirected to 'Trial Limitation Payment' page
    Example: 
      | blocked_views  |
      | Autotask       |
      | Zendesk        |
      | Freshservice   |
      | Connectwise    |     
      | White Labeling |         

#09 Profile
  Scenario Outline: Available views on Profile list
    Given User is on 'Home' page
    When User clicks on 'Profile' dropdown list on header
    Then The 'Profile' options are opened
    And The '<available_views>' is 'white' color to indicate available
    Example: 
      | available_views  |
      | Billing          |
      | Demo Account     |
      | My Profile       |
      | Partner Account  |
      | Referral Program |
      | Users Manager    |

#10 Profile
  Scenario Outline: Available views on Profile list redirect to Respective Page
    Given User is on 'Home' page
    And User has the 'Profile' dropdown list opened
    When User clicks on '<available_views>'
    Then User is redirected to '<available_views>' page
    Example: 
      | available_views  |
      | Billing          |
      | Demo Account     |
      | My Profile       |
      | Partner Account  |
      | Referral Program |
      | Users Manager    | 

#11 Profile
  Scenario Outline: Available views on Profile list redirect to Respective Page
    Given User is on 'Home' page
    And User has the 'Profile' dropdown list opened
    When User clicks on '<available_views>'
    Then User is redirected to '<available_views>' page
    Example: 
      | available_views  |
      | Billing          |
      | Demo Account     |
      | My Profile       |
      | Partner Account  |
      | Referral Program |
      | Users Manager    |     

#12 Other
  Scenario: All Operation options after subscription (Active)
    Given User is now on 'Active' status
    And User is on 'Home' page
    When User clicks on 'Operations' dropdown list on header
    And All 'Operation' options must be available

#13 Other
  Scenario: All Profile options after subscription (Active)
    Given User is now on 'Active' status
    And User is on 'Home' page
    When User clicks on 'Profile' dropdown list on header
    And All 'Profile' options must be available    
    And All 'PSA' options must be available    

#14 Other
  Scenario: Not access after Denial by Vijilan
    Given User is now on 'Not Qualified' status
    And User is on 'Login' page
    And User insert valid 'Username'
    And User insert respective 'Password'
    And User insert the correct 'Captcha'
    When User clicks on 'Login' button 
    Then The Login must be blocked
    And A 'Not QUalified' message must be displayed to user 

#15 Views
    Scenario Outline: Trial Limitation page text 
      Given User is on Portal 'Sales' Page
      And User already have a 'Subscription'
      When User clicks on '<blocked_views>' option
        | blocked_views     |
        | Comm Plan         |
        | Exceptions        |
        | Issues            |
        | Locations Manager |
        | Cribl             |
        | Autotask          |
        | Zendesk           |
        | Freshservice      |
        | Connectwise       |     
        | White Labeling    |  
      Then User is redirected to 'Trial Account Limitation' Page
      And Header text message is 'Trial Account Limitation'
      And The content on a yellow warning box is 'This feature is not available in trial accounts. Please upgrade your subscription to access this functionality.'
      And The content 1st line message is 'Trial Account Limitation' with warning sign
      And The content 2nd line message is 'This feature is not available on trial accounts. To access all features, please setup your payment method below'
      And The content 3rd line message is 'Your credit card will not be charged during the trial period. You have 30 days to cancel the service without incurring any fees.'
      And The header text on payment box is 'PLease, configure a payment method!'
      And The text on payment box is 'Your credit card will not be charged during the trial period. You have 30 days to cancel the service without incurring any fees.'
      And The text on button is 'Configure payment method now ->'