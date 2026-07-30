# Assets Filters
# 1) After applying the filter, it must only list assets that are related to it

# 2) After company filters, only Company related assets should be displayed

# 3) After family filters, only Companies with specific Family related assets should be displayed

Feature: Exceptions Section - Filters
  As a Partner(User)
  I want to filter my Assets on Assets page
  So I can get only the desired Assets listed

Background:
    Given User is logged on Portal 
    And User is on Assets page
    And User has the Filters opened

  @HappyFlow @Regression
  Scenario: Apply filters without values (default)
    Given Don't select any input
    When User clicks on "Apply" button
    Then All Assets should be listed

  @HappyFlow @Regression
  Scenario: Reset Filters
    Given Input a "string" on "Search" input box
    And User selects a "Company" on dropdown list
    And User selects a "Type" on dropdown list
    And User selects a "Vendor" on dropdown list
    And User selects a "Family" on dropdown list
    And User selects a "Status" on dropdown list
    And User selects a "Created date" on dropdown list
    And User selects a "Updated date" on dropdown list
    When User clicks on "Reset" button
    Then All Filter input fields are cleared
    And All Assets should be listed    

  @HappyFlow @Regression
  Scenario: Newest on Top button filter
    Given Don't select any input
    When User clicks on "Newest on Top" button
    Then All Assets should be listed 
    And The results must be ordered by "Created at" descending (newest to oldest)

  @HappyFlow @Regression
  Scenario: Oldest on Top button filter
    Given Don't select any input
    When User clicks on "Newest on Top" button
    Then All Assets should be listed 
    And The results must be ordered by "Created at" ascending (oldest to newest)    

  @Company @Regression
  Scenario: Filtering Assets by Company
    Given User selects a "<company>" from dropdown list 
        | company      | 
        | End Customer | 
        | Vijilan-DEV  |
        | Vijilan-PROD  |
    When User clicks on "Apply" button
    Then Only the "Assets" related to the "<company>" are listed
    And The selected "<company>" should have persisted on "Company" filter input

  @Company
  Scenario: Filtering Assets by Multiple Companies
    Given User selects more than 1 "Companies" from dropdown list 
    When User clicks on "Apply" button
    Then Only the "Assets" related to the "Companies" are listed
    And The selected "Companies" should have persisted on "Company" filter input

  @Company
  Scenario: Filtering Assets by Multiple Fields with Company
    Given User selects a "<company>" from dropdown list 
        | company      | 
        | End Customer | 
        | Vijilan-DEV  |
        | Vijilan-PROD  |
    And User selects a "<filter>" value from dropdown list 
        | filter   |
        | Type     |
        | Vendor   |
        | Family   |
        | Status   |
    When User clicks on "Apply" button
    Then Only the "Assets" related to the "<company>" are listed
    And Only the "Assets" related to the "<vendor>" are listed
    And The selected "<company>" should have persisted on "Company" filter input
    And The selected "<filter>" should have persisted on "Filter" input

  @Status @Regression
  Scenario: Filtering Assets by Status
    Given User selects a "<status>" from dropdown list 
        | status              | 
        | Activated           | 
        | Awaiting Activation |
        | Awaiting Removal    |
        | Discovered          |
        | New                 |
        | Not Found           |
        | Removed             |
        | Unmanaged           |
    When User clicks on "Apply" button
    Then Only the "Assets" related to the "<status>" are listed
    And The selected "<status>" should have persisted on "Status" filter input   

  @Status
  Scenario: Filtering Assets by Multiple Status
    Given User selects more than 1 "Status" from dropdown list 
    When User clicks on "Apply" button
    Then Only the "Assets" related to the "Status" are listed
    And The selected "Status" should have persisted on "Status" filter input

  @Status
  Scenario: Filtering Assets by Multiple Fields with Status
    Given User selects a "<status>" from dropdown list 
        | status              | 
        | Activated           | 
        | Awaiting Activation |
        | Awaiting Removal    |
        | Discovered          |
        | New                 |
        | Not Found           |
        | Removed             |
        | Unmanaged           |
    And User selects a "<filter>" value from dropdown list 
        | filter  |
        | Type    |
        | Vendor  |
        | Family  |
        | Company |
    When User clicks on "Apply" button
    Then Only the "Assets" related to the "<status>" are listed
    And Only the "Assets" related to the "<filter>" are listed
    And The selected "<status>" should have persisted on "Status" filter input
    And The selected "<filter>" should have persisted on "Filter" input

  @Type @Regression
  Scenario: Filtering Assets by Type
    Given User selects a "<type>" from dropdown list 
        | type               | 
        | Agent              | 
        | Cloud Services     |
        | Network Appliance  |
        | Security Appliance |
        | User               |
        | Workstation        |
    When User clicks on "Apply" button
    Then Only the "Assets" related to the "<type>" are listed
    And The selected "<type>" should have persisted on "Type" filter input   

  @Type
  Scenario: Filtering Assets by Multiple Types
    Given User selects more than 1 "Types" from dropdown list 
    When User clicks on "Apply" button
    Then Only the "Assets" related to the "Type" are listed
    And The selected "Types" should have persisted on "Type" filter input

  @Type
  Scenario: Filtering Assets by Multiple Fields with Type
    Given User selects a "<type>" from dropdown list 
        | type               | 
        | Agent              | 
        | Cloud Services     |
        | Network Appliance  |
        | Security Appliance |
        | User               |
        | Workstation        |
    And User selects a "<filter>" value from dropdown list 
        | filter  |
        | Status    |
        | Vendor  |
        | Family  |
        | Company |
    When User clicks on "Apply" button
    Then Only the "Assets" related to the "<status>" are listed
    And Only the "Assets" related to the "<filter>" are listed
    And The selected "<status>" should have persisted on "Type" filter input
    And The selected "<filter>" should have persisted on "Filter" input

  @Vendor @Regressions
  Scenario: Filtering Assets by Vendor
    Given User selects a "<vendor>" from dropdown list 
        | vendor      | 
        | Amazon      | 
        | Cisco       |
        | Crowdstrike |
        | Fortinet    |
        | Huawei      |
        | Linux       |
        | Microsoft   |
    When User clicks on "Apply" button
    Then Only the "Assets" related to the "<vendor>" are listed
    And The selected "<vendor>" should have persisted on "Vendor" filter input   

  @Vendor
  Scenario: Filtering Assets by Multiple Vendors
    Given User selects more than 1 "Vendors" from dropdown list 
    When User clicks on "Apply" button
    Then Only the "Assets" related to the "Vendor" are listed
    And The selected "Vendors" should have persisted on "Vendors" filter input

  @Vendor
  Scenario: Filtering Assets by Multiple Fields with Vendor
    Given User selects a "<vendor>" from dropdown list 
        | vendor      | 
        | Amazon      | 
        | Cisco       |
        | Crowdstrike |
        | Fortinet    |
        | Huawei      |
        | Linux       |
        | Microsoft   |
    And User selects a "<filter>" value from dropdown list 
        | filter  |
        | Status  |
        | Vendor  |
        | Family  |
        | Company |
    When User clicks on "Apply" button
    Then Only the "Assets" related to the "<vendor>" are listed
    And Only the "Assets" related to the "<filter>" are listed
    And The selected "<vendor>" should have persisted on "Vendor" filter input
    And The selected "<filter>" should have persisted on "Filter" input

  @Family @Regression 
  Scenario: Filtering Assets by Family
    Given User selects a "<family>" from dropdown list 
        | family           | 
        | Carbon Black EDR | 
        | Cisco  Duo       |
        | Cisco ISE        |
        | Cisco Umbrella   |
        | Generic          |
        | Firewall         |
        | Office365        |
    When User clicks on "Apply" button
    Then Only the "Assets" related to the "<family>" are listed
    And The selected "<family>" should have persisted on "Family" filter input   

  @Family
  Scenario: Filtering Assets by Multiple Family
    Given User selects more than 1 "Family" from dropdown list 
    When User clicks on "Apply" button
    Then Only the "Assets" related to the "Family" are listed
    And The selected "Family" should have persisted on "Family" filter input

  @Family
  Scenario: Filtering Assets by Multiple Fields with Family
    Given User selects a "<family>" from dropdown list 
        | family      | 
        | Amazon      | 
        | Cisco       |
        | Crowdstrike |
        | Fortinet    |
        | Huawei      |
        | Linux       |
        | Microsoft   |
    And User selects a "<filter>" value from dropdown list 
        | filter  |
        | Status  |
        | Type    |
        | Family  |
        | Company |
    When User clicks on "Apply" button
    Then Only the "Assets" related to the "<family>" are listed
    And Only the "Assets" related to the "<filter>" are listed
    And The selected "<family>" should have persisted on "Family" filter input
    And The selected "<filter>" should have persisted on "Filter" input    


    @Company @Interface
  Scenario: Company selection checkbox
    Given User selects more than 1 input from "Company" dropdown list  
    When User closes the "Company" dropdownlist
    But User re-opens the "Company" dropdownlist
    Then The respective "Company" box must be checked

  Scenario: Clearing all inputs from Company field
    Given User selects many "Company" on dropdown list
    When User clicks on "X" button on "Company" field
    Then All inputs must be removed
  
    @Type @Interface
  Scenario: Type selection checkbox
    Given User selects more than 1 input from "Type" dropdown list  
    When User closes the "Type" dropdownlist
    But User re-opens the "Type" dropdownlist
    Then The respective "Type" box must be checked

  Scenario: Clearing all inputs from Type field
    Given User selects many "Type" on dropdown list
    When User clicks on "X" button on "Type" field
    Then All inputs must be removed

    @Vendor @Interface
  Scenario: Vendor selection checkbox
    Given User selects more than 1 input from "Vendor" dropdown list  
    When User closes the "Vendor" dropdownlist
    But User re-opens the "Vendor" dropdownlist
    Then The respective "Vendor" box must be checked

  Scenario: Clearing all inputs from Vendor field
    Given User selects many "Vendor" on dropdown list
    When User clicks on "X" button on "Vendor" field
    Then All inputs must be removed    

    @Family @Interface
  Scenario: Vendor selection checkbox
    Given User selects more than 1 input from "Family" dropdown list  
    When User closes the "Family" dropdownlist
    But User re-opens the "Family" dropdownlist
    Then The respective "Family" box must be checked

  Scenario: Clearing all inputs from Family field
    Given User selects many "Family" on dropdown list
    When User clicks on "X" button on "Family" field
    Then All inputs must be removed    

    @Status @Interface
  Scenario: Vendor selection checkbox
    Given User selects more than 1 input from "Status" dropdown list  
    When User closes the "Status" dropdownlist
    But User re-opens the "Status" dropdownlist
    Then The respective "Status" box must be checked

  Scenario: Clearing all inputs from Status field
    Given User selects many "Status" on dropdown list
    When User clicks on "X" button on "Status" field
    Then All inputs must be removed       