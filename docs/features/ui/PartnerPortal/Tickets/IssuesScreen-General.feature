Feature: [Issues] Issues  CRUD
  As a partner
  I want to see my listed Issues
  So that I can see detailed information about Issues

Background: Pre-requisites for Issues
  Given User has an valid 'account' on Vijilan
  And User is logged as 'Partner' view
  And User has 'Issues' created on 'account'
  And User opened 'Issues' on Operations dropdown list
  
  Scenario: Create new issue forms
    Given User opened 'Issues' on Operations dropdown list
    When User clicks on the "+ Ticket" button
    Then The 'Create a ticket' forms is opened within the screen

  Scenario: [HappyFlow] Create new issue
    Given User opened 'Issues' on Operations dropdown list
    And User clicks on the "+ Ticket" button
    And User insert valid values on all "fields"
    When User clicks on "Save Ticket" button
    Then  'Ticket opened' popup regarding new created ticket is displayed
    And The newly created 'ticket' must be listed 
    And 'Ticket' status is 'New'

  Scenario Outline: Create ticket with missing fields
    Given User opened 'Issues' on Operations dropdown list
    And User clicks on the "+ Ticket" button
    And User insert valid values on all "fields"
    But User does not insert value on "<issue_field>"
    When User clikcs on "Save Ticket" button
    Then The new 'ticket' is not created
    And The missing input field pop up must be displayed 
      | issue_field |
      | Subscriber  |
      | Team        |
      | Escalate    |
      | Severity    |
      | Subject     |
      | Description |

  Scenario: Create new issue with wrong attachment format
    Given User opened 'Issues' on Operations dropdown list
    And User clicks on the "+ Ticket" button
    And User insert valid values on all "fields"
    But User attach a wrong format "file"
    When User clikcs on "Save Ticket" button
    Then The new 'ticket' is not created
    And The invalid uploaded 'attachment' is displayed\
    And The message 'Invalid extension for file "2025_08_28 15_27_15.mp4". Only "pdf, doc, docx, csv, xls, xlsx, txt, ppt, pptx, gif, jpeg, jpg, png, zip, gz" files are supported' is shown

  Scenario: Export feature
    Given User opened 'Issues' on Operations dropdown list
    And User clicks on the "export" button
    And The 'Download' pop up is opened 
    And User saves the '.csv' file 
    When User opens the '.csv.' file 
    Then All issues from current page must be present on file

# SOC NOtes
  Scenario: Issue Add SOC Note
    Given User has an 'Issue' opened
    And User clicks on 'Soc Notes + Add'
    And User insert all valid fields 
    When User clikcs on 'Save Note' button
    Then The 'SOC NOte' is added to issue

  Scenario: Issue Edit SOC Note
    Given User has an 'Issue' opened
    And User clicks on 'Soc Notes Edit'
    And User updates some field
    When User clicks on 'Update Note' button
    Then The 'SOC NOte' information is updated

  Scenario: Issue Remove SOC Note
    Given User has an 'Issue' opened
    And User clicks on 'Soc Notes Remove'
    When User clicks on 'Remove Note' button
    Then The 'SOC NOte' is removed from issue       
    
# SOC Actions
  Scenario: Issue Actions - Note Button
    Given User has an 'Issue' opened
    And User clicks on 'Actions Note'
    And User insert all valid fields 
    When User clicks on 'Save Note' button
    Then The 'Action NOte' is added to issue      

  Scenario: Issue Actions - Take Over Button
    Given User has an 'Issue' opened
    And User clicks on 'Actions Take Over'
    And User selects a team from list
    When User clicks on 'Save and take over' button
    Then The 'Team' field is updated with the selected team from list

  Scenario: Issue Actions - Escalate Button
    Given User has an 'Issue' opened
    And User clicks on 'Actions Escalate'
    And User selects an team from list
    And User insert all valid fields on Note 
    When User clicks on 'Save and escalate' button
    Then The 'Team' field is updated with the selected team from list  
    And The new 'Note' was added to issue

  Scenario: Issue Actions - Close Button
    Given User has an 'Issue' opened
    And User clicks on 'Actions Close'
    And User selects a team from list
    And User insert a note
    When User clicks on 'Save and close' button
    Then The issue status changed to 'closed'
    And The new 'Note' was added to issue

# Issue Actions - Issues  Note by email
  Scenario Outline: Issue Actions - Send by email toggle
    Given User has an '<issue_type>' opened
    And User clicks on 'Actions Note'
    When User clicks on 'Send Email' toggle button
    Then The 'select emails' input box is shown
    Examples:
      | issue_type |
      | Incident   |
      | Alert      |
      | Request    |

  Scenario Outline: Issue Actions - Send by email
    Given User has an '<issue_type>' opened
    And User clicks on 'Actions Note'
    And User insert all valid fields
    And User activates the 'Send email' toggle 
    And User selects an valid 'email'
    When User clicks on 'Save Note' button
    Then The 'Action NOte' is added to issue
    And The note 'email' is sent to the selected emails
    And The 'email' must have the 'issue' hyperlink
    Examples:
      | issue_type |
      | Incident   |
      | Alert      |
      | Request    |

  Scenario Outline: Issue Actions - Send by email but receiver not a contact
    Given User has an '<issue_type>' opened
    And User clicks on 'Actions Note'
    And User insert all valid fields
    And User activates the 'Send email' toggle 
    And User selects an valid 'email' that does not receive notification
    When User clicks on 'Save Note' button
    Then The 'Action NOte' is added to issue
    And The note 'email' is sent to the selected emails
    But The 'email' that not receive notification must no receive any emails
    Examples:
      | issue_type |
      | Incident   |
      | Alert      |
      | Request    |    