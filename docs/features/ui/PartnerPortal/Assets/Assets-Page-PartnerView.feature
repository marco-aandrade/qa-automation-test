Feature: [PartnerView] Assets page and list
  As a Partner(User)
  I want to navigate through Assets page
  So I can create a new Asset

Background:
  Given User logged in as 'Partner' view
  And Account has registered 'Assets' 
  
  Scenario: Select Option on Assets Action
    Given User is on 'Assets' page
    And User Clicks on 'Select an option' dropdown list
    When User select the '<asset_action>' Asset Action
    Then User is redirected to a new window for '<asset_action>'
    Example:
      | asset_action  |
      | Add           |
      | Discover      |
      | Export        |
      | Import        |

  Scenario: Select Option on Bulk Action
    Given User is on 'Assets' page
    And User Clicks on 'Select an option' dropdown list
    When User select the 'Select All' Bulk action
    Then All assets has the "checkbox" selected
    
  Scenario: DeSelect Option on Bulk Action
    Given User  assets with the "checkbox" selected 
    And User Clicks on 'Select an option' dropdown list
    When User select the 'Deselect All' Bulk action
    Then All assets has the "checkbox" must be cleared

  Scenario: Bulk Activate Option on Bulk Action
    Given User 'same type' assets with the "checkbox" selected 
    And User Clicks on 'Select an option' dropdown list
    When User select the 'Bulk Activate' Bulk action
    Then User is redirected to 'status change' page

  Scenario: Bulk Location Option on Bulk Action
    Given User 'same type' assets with the "checkbox" selected 
    And User Clicks on 'Select an option' dropdown list
    When User select the 'Bulk Location ' Bulk action
    Then User is redirected to 'Location change' page    

  Scenario: Bulk Remove Option on Bulk Action
    Given User 'same type' assets with the "checkbox" selected 
    And User Clicks on 'Select an option' dropdown list
    When User select the 'Bulk Remove ' Bulk action
    Then User is redirected to 'Remove Asset' page        

  Scenario: Asset buttons
    Given User is on 'Assets' page
    When User clicks on '<asset_button>' button
    Then User is redirected to a new window for '<asset_button>'
    Example:
      | asset_button  |
      | edit          |
      | check events  |
      | remove        |
      | Import        |  
      | View          |

  Scenario: Edit Asset buttons
    Given User is on 'Assets' page
    And User clicks on 'Edit' button
    And User update the '<edit_fields>' with a new value 
    When User clicks on 'Save' button
    Then User is redirected to 'Assets' page 
    And The respective 'Asset field' has the updated value
    Example:
      | edit_fields             |
      | Location                |
      | Asset vendor and family |
      | Expected data volume    |
      | Edition                 |  
      | Info Source             |
      | IP Address              |
      | Hostname                |
      | Note                    |

  Scenario: Remove Asset buttons
    Given User is on 'Assets' page
    And User clicks on 'Remove' button
    When User clicks on 'Confirm' button
    Then User is redirected to 'Assets' page 
    And The removed 'Asset' is not listed

  Scenario: Check Events Asset buttons
    Given User is on 'Assets' page
    When User clicks on 'Check Events' button
    Then User is redirected to 'Check Events' page 
    And 'events' related to the asset are listed

  Scenario: Refresh Events buttons
    Given User is on 'Assets' page
    And User clicks on 'Check Events' button
    When User clicks on 'Refresh' button
    Then The 'end' value is updated to 'current timestamp'
    Then The 'start' value is updated to 1h before 'current timestamp'
    And 'events' related to the asset are listed
