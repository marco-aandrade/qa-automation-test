Feature: Vijilan Prospect Portal - Pricing Page

    Scenario Outline: Registration email sent to prospect
        Given I am at the 'vijilan.com' portal
        And I select the one of the prospect types
        When I click on Continue button
        And I input an integer on the Employee count
        And I click on Show Me Pricing button
        And I input a valid email on the Email field
        And I click on Unlock Access button
        Then The 'Success! Your pricing simulator is now unlocked.' message is returned to user
        And An 'Vijilan Prospect Portal' email is received

    Scenario Outline: [CW-6889] Unexpected values for Employee Count
        Given I am at the 'vijilan.com' portal
        And I select the one of the prospect types
        When I click on Continue button
        And I input '<value>' on the Employee count
        And I click on Show Me Pricing button
        Then The Employee count must be highlighted in red
        And A message with expected employee count format must be displayed
        Examples:
            | value      |
            | -10        |
            | +10        |
            | string     |
            | 2026/12/12 |

    Scenario Outline: [CW-6889] Unexpected values for email registration
        Given I am at the 'vijilan.com' portal
        And I select the one of the prospect types
        When I click on Continue button
        And I input an integer on the Employee count
        And I click on Show Me Pricing button
        And I input a '<value>' on the Email field
        Then The Employee count must be highlighted in red
        And A message with expected email format must be displayed
        Examples:
            | value         |
            | @domain       |
            | @domain.com   |
            | email@domain  |
            | email@        |
            | string        |     
            | 123           |
            | 2026/12/12    |

    Scenario: [CW-6886] Saved quote sent to email
        Given I am logged in vijilan prospect portal
        And I am in Pricing page
        And I have input any service quantity
        And I clicked the Save Quote button 
        When I input an email at the Client Email field
        And I click on Save button
        Then The 'Quote Saved' success message is displayed
        And The quote has been sent to the respective email

    Scenario: Export Quote PDF
        Given I am logged in vijilan prospect portal
        And I am in Pricing page
        And I have input any service quantity
        When I click on the Export PDF button 
        Then The Quote PDF is downloaded successfully
        And The quote services are the same as input
        And The quote prices are the same as pricing page

    Scenario: Annual discount appliance
        Given I am logged in vijilan prospect portal
        And I am in Pricing page
        And I have input any service quantity
        When I click on Annual Prepayment button 
        Then The Annual Discount must be addded into Quote Summary    

    Scenario: Bundle Discount appliance
        Given I am logged in vijilan prospect portal
        And I am in Pricing page
        And I have input the TRX Endpoint service quantity
        When I click on TRX Visibility button in quantity
        Then The Bundle Discount must be addded into Quote Summary            

    Scenario Outline: Unexpected values for Client Email in Save Quote feature
        Given I am logged in vijilan prospect portal
        And I am in Pricing page
        And I have input any service quantity
        And I clicked the Save Quote button 
        When I input an '<value>' at the Client Email field
        And I click on Save button
        Then An not valid input error message for Client Field is displayed
        Examples:
            | value         |
            | @domain       |
            | @domain.com   |
            | email@domain  |
            | email@        |
            | string        |     
            | 123           |
            | 2026/12/12    |

    Scenario Outline:  [CW-6887] Quick actions Buttons redirect
        Given I am logged in vijilan prospect portal
        And I am in Pricing page
        When I click on '<pricing_buttons>'
        Then I am redirected to '<pricing_redirect>' page
        Examples:
            | pricing_buttons    | pricing_redirect |
            | View All resources | Resources page   |
            | Launch POC         | POC page         |
            | Download Resources | Resources page   |
            | Contact SUpport    | Contacts Page    |

    Scenario Outline: [CW-6888] User profile information in header
        Given I am logged in vijilan prospect portal
        When I click on '<prospect_page>' button
        Then I am redirected to '<prospect_page>' page
        And The user name and information must be displayed on header
        And The Prospect status is displayed on header 
        And The Partner Updates button is displayed on header
        Examples:
            | prospect_page |
            | Why Vijilan   |      
            | Vijilan Logo  |