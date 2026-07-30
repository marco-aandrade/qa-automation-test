Feature:  CRUD endpoint for Microsoft Defender and O365 Unification

Background: 
    Given User is logged in Partner Portal
    And User is an active 'Partner' with payment setup
    And User is on 'Credentials' page
    And User has a 'Company' associated to the account 
    And User has a 'Subscription' into the account 
    And User has a 'Office 365 & Microsoft Defender' product

#01 Create
    Scenario Outline: Create Microsoft Services credentials
        Given User is on 'Credentials Create' page 
        And User selects a 'Company' from list
        And User selects '<microsoft_service>' product
        And User inserts a valid 'Credential Title'
        And User inserts a valid 'Tenant Id'
        And User inserts a valid 'Application Id'
        And User inserts a valid 'Secret Key'
        And User inserts a valid 'Expiration Date'
        And User inserts a valid 'Note'
        When User clicks on 'Save' button
        Then The '<microsoft_service>' was successfully created 
        And '<microsoft_service>' is listed on 'Credentials' page 
        Example:    
            | microsoft_service  |
            | Microsoft Defender |
            | Microsoft 365      |
            | M365 and Defender  |
#02 Create
    Scenario Outline: Create Microsoft services credentials when account already have one
        Given User is on 'Credentials Create' page
        And User already has '<microsoft_service>' credentials 
        And User insert valid data on all 'Credentials' create fields 
        But User insert a 'application_id' credential data related to '<microsoft_service>'
        When User clicks on 'Save' button
        Then The '<microsoft_service>' was successfully created 
        And '<microsoft_service>' is listed on 'Credentials' page 
        Example: 
            | microsoft_service  |
            | Microsoft Defender |
            | Microsoft 365      |
            | M365 and Defender  |    
#03 Create
    Scenario Outline: Validate Microsoft services  credentials
        Given User is on 'Credentials Create' page
        And User has '<microsoft_service>' credentials 
        When User clicks on 'Validate' button
        Then The '<microsoft_service>' was successfully validated
            | microsoft_service  |
            | Microsoft Defender |
            | Microsoft 365      |
            | M365 and Defender  |      
#04 Read
    Scenario: View Microsoft Services credentials
        Given User has 'Office 365 & Microsoft Defender' credentials for 'Microsoft Defender'
        And User has 'Office 365 & Microsoft Defender' credentials for 'Microsoft 365'
        When User clicks on 'View' button 
        Then The 'Microsoft Defender' credentials information is shown
        And  The 'Microsoft 365' credentials information is shown
        And The respective 'Credentials' must have different Secret Keys
#05 Read
    Scenario: Credentials listing when creating credentials 
        Given User is on 'Create Credentials' page
        And User selects a 'Company'
        When User clicks on 'Products'
        Then The '<microsoft_product>' is listed
            | microsoft_product  |
            | Microsoft Defender |
            | Microsoft 365      |
            | M365 and Defender  |    
#06 Delete
    Scenario: Delete Microsoft Services Credentials 
        Given User has credentials for '<microsoft_product>'
        When User delete the '<microsoft_product>'
        Then Credential deleted is not displayed on list 
            | microsoft_product  |
            | Microsoft Defender |
            | Microsoft 365      |
#07 Delete
    Scenario: Delete one of Microsoft Services Credentials when user have Both
        Given User has credentials for 'M365 and Defender'
        When User delete the '<microsoft_product>'
        Then Credential deleted is not displayed on list
        And The 'M365 and Defender' credential is changed to '<microsoft_remain>'
            | microsoft_product  | microsoft_remain   |
            | Microsoft Defender | Microsoft 365      |
            | Microsoft 365      | Microsoft Defender |            
#08 Read
    Scenario: View microsoft Credentials after delete one of them    
            | old_credential     | credential_to_delete | new_credential     |
            | unified            | microsoft_365        | microsoft_defender |
            | unified            | microsoft_defender   | microsoft_365      |
            | microsoft_defender | microsoft_defender   | null               |
            | microsoft_defender | microsoft_365        | microsoft_defender |
            | microsoft_365      | microsoft_365        | null               |
            | microsoft_365      | microsoft_defender   | microsoft_365      |
#09 Update
    Scenario Outline: Update Microsoft Services credential expiration date

    
#10 Other / Regression