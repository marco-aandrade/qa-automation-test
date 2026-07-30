Feature: [Partner Portal] To-do List process displayed information
  As a partner
  I want to see my asset To-do list process
  So that I can see my to-do list process

Background:
  Given User has an valid 'account' on Vijilan
  
  Scenario: Source and IP listed for user on To-do list process
    Given User is logged in 'Vijilan' view
    And User opened 'To-do List' on Operations dropdown list
    When User clicks on the "Go" button on a 'asset'
    Then The 'To-do List' page for the 'asset' is opened on a new tab
    And The 'IP Address' field has user 'IP' detected by 'device_id'
    And The 'Hostname' field on 'Activity' has the 'activity_id' value

  Scenario: Todo-list process as Partner View user
    Given User is logged in 'Partner' view
    And User opened 'To-do List' on Operations dropdown list
    When User clicks on the "Go" button on a 'asset'
    Then The 'To-do List' page for the 'asset' is opened on a new tab
    And The 'IP Address' field has user 'IP' detected by 'device_id'
    And The 'Hostname' field on 'Activity' has the 'activity_id' value

  Scenario: device IP not found
    Given User is logged in 'Vijilan' view
    And User opened 'To-do List' on Operations dropdown list
    And The device 'IP' was not identified for the 'asset'
    When User clicks on the "Go" button on a 'asset'
    Then The 'To-do List' page for the 'asset' is opened on a new tab
    And The 'IP Address' field has 'no IP found' data
    And The 'Hostname' field has the value defined by 'activity_id'

  Scenario: Device Source not found
    Given User is logged in 'Vijilan' view
    And User opened 'To-do List' on Operations dropdown list
    And The device 'Source' was not identified for the 'asset'
    When User clicks on the "Go" button on a 'asset'
    Then The 'To-do List' page for the 'asset' is opened on a new tab
    And The 'IP Address' field has user 'IP' detected by 'device_id'
    And The 'Hostname' field on 'Activity' has the 'no Hostname found' value
