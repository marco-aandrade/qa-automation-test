Feature: Export To-Do List
  As a Vijilan user
  I want to export the items in Todo List
  So that I can see detailed information in a spreadsheet
  
  Background: Vijilan User is logged in Partner Portal
    Given User is logged on Partner Portal as 'Vijilan View'
    And User is on Partner Portal homepage

    Scenario: Export To-Do List
        Given I am on Todo List page
        When I click on export button
        Then The .xlsx file should be downloaded
    
    Scenario: Exported To-do list fields
        Given I downloaded the to-do list .xlsx file
        When I open the to-do list .xlsx file
        Then The file should contain the following fields:
          | Field Name       |
          |------------------|
          | Activity         |
          | Partner          |
          | Subscriber       |
          | Completed        |
          | Created          |
          | Last update      |
          | Author last note |
          | Last note        |

    Scenario Outline: Export To-Do List with status filter
        Given I am on Todo List page
        And I apply the '<status>' filter in the to-do list
        When I click on export button
        Then The .xlsx file should be downloaded   
        And Only items with status '<status>' should be included in the exported file
        Example: To-do list status
            | status     |
            | pending    |
            | completed  |
            | both       |  

    Scenario: Export To-Do List with subscriber filter
        Given I am on Todo List page
        And I apply the subscriber filter in the to-do list
        When I click on export button
        Then The .xlsx file should be downloaded   
        And Only items from the respective subscriber should be included in the exported file    

    Scenario: Export To-Do List with activity filter
        Given I am on Todo List page
        And I apply the activity filter in the to-do list
        When I click on export button
        Then The .xlsx file should be downloaded   
        And Only items from the respective activity should be included in the exported file                     
