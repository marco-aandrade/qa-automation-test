Feature: [Partner Portal] Issues display information - Vijilan View
  As a Vijilan user
  I want to see my listed Issues
  So that I can see detailed information about Issues

Background:
  Given User has an valid 'account' on Vijilan
  And User is logged as 'Vijilan' view
  And User has 'Issues' created on 'account'
  And User opened 'Issues' on Operations dropdown list

#01 Issue type on card
  Scenario Outline: Issue type listing on card information
    Given User opened 'Issues' on Operations dropdown list
    And User have '<issue_type>' on list
    When User clicks on the "Issue ID" button on respective 'Issue'
    Then The 'Issue' page is opened on a new tab
    And The 'Type' field has the '<issue_type>' registered
    Example:
        | issue_type |
        | Alert      |
        | Incident   |
        | Request    |

#02 Issue History
  Scenario Outline: Issue history after notes actions as Vijilan View
    Given User has opened a '<issue_type>' on list
    And User writes a Description on action input box
    When User clicks on '<submit_action>' button on respective 'Issue'
    Then The 'Issue' page is updated with the action
    And The 'update' was registered on issue
    And The 'Issue'  remains opened
    Example:
        | issue_type | submit_action |
        | Alert      | add note      |
        | Alert      | send by email |
        | Alert      | reply to soc  |
        | Incident   | add note      |
        | Incident   | send by email |
        | Incident   | reply to soc  |        
        | Request    | add note      |
        | Request    | send by email |
        | Request    | reply to soc  |
 

#04 Issue History
  Scenario Outline: Issue history after submit as closed actions 
    Given User has opened a '<issue_type>' on list
    And User writes a Description on action input box
    When User clicks on 'Submit as Closed' button on respective 'Issue'
    Then The 'Issue' page is updated with the action
    And The 'update' was registered on issue
    And The 'Issue' status changed to 'Closed'
    Example:
        | issue_type |
        | Alert      |
        | Incident   |
        | Request    |       
 
#05 Issue History CW-6394
  Scenario: Issue history with type column
    Given User has opened a '<issue_type>' on list
    When User clicks on 'history' button
    Then The 'history' modal is opened 
    And The Timestamp for each operation is displayed  
    And The 'Type' column must not be empty
    Examples: Issue type
      | issue_type |
      | Alert      |
      | Incident   |
      | Request    |    

  Scenario: Issue summary after convert Alert to Incident
    Given User has opened a 'Alert' on list
    When User clicks on 'Convert to Incident' button on respective 'Issue'
    Then The 'Issue' page is updated with the action
    And The 'Alert' type was chaged to 'Incident'
    And The 'Alert' on Header was chaged to 'Incident'
    And The 'Issue' remains opened

  Scenario: Issue history after convert Alert to Incident
    Given User has opened a 'Alert' on list
    And User has 'Convert to Incident' the respective 'Issue'
    When User clicks on 'history' button
    Then The 'history' modal is opened 
    And The previous registered 'Type' was 'Alert'
    And The new registered 'Type' is 'Incident'
    And The Timestamp for each operation is displayed  

#07 Issue History
  Scenario Outline: Issue History after notes actions directly on Issues page as Vijilan View
    Given User is logged as 'Vijilan' view
    And User has clicked on '+' button on a '<issue_type>' on list
    And User has clicked on 'take action' button
    And User writes a Description on action input box
    When User clicks on '<submit_action>' button on respective 'Issue'
    Then The 'Issue' page is updated with the action
    And The 'update' was registered on issue
    And The 'Issue'  remains opened
    Example:
        | issue_type | submit_action       |
        | Alert      | add note            |
        | Alert      | reply to subscriber |
        | Alert      | reply to soc        |
        | Incident   | add note            |
        | Incident   | reply to subscriber |
        | Incident   | reply to soc        |        
        | Request    | add note            |
        | Request    | reply to subscriber |
        | Request    | reply to soc        |           

#08 Issue Note
  Scenario: Issue after convert Alert to Incident
    Given User is logged as 'Vijilan' view
    And User has opened a 'Alert' on list
    When User clicks on 'Convert to Incident' button on respective 'Issue'
    Then 'Issue' page is updated with the action
    And 'Alert' type was chaged to 'Incident'
    And 'Alert' on Header was chaged to 'Incident'
    And 'Issue' remains opened
    And A 'public note' is automatically attached to issue with the message 'On <TIMESTAMP>, the user <USER> converted the Alert <ISSUE_ID> into an Incident.'

# Issue Filter
  Scenario Outline: Issue filter after dividing Incident and Request Checkbox
    Given User opened 'Issues' on Operations dropdown list
    And User selects '<issue_type>' filter checkbox
    When User clicks on 'Search' button
    Then Only '<issue_type>' issues must be listed
    Example:
        | issue_type |
        | Alert      |
        | Incident   |
        | Request    |

  Scenario Outline: Issue filter compound filter with multiple types
    Given User opened 'Issues' on Operations dropdown list
    And User selects '<issue_type_combination>' filter checkbox
    When User clicks on 'Search' button
    Then Only '<issue_type_combination>' issues must be listed
    Example:
        | issue_type_combination |
        | Alert and Incident     |
        | Alert and Request      |
        | Incident and Request   |
        | All three types        |

  Scenario Outline: Issue filter types with other fields as Vijilan View
    Given User opened 'Issues' on Operations dropdown list
    And User selects '<issue_type>' filter checkbox
    And User input '<other_filter>' field
    When User clicks on 'Search' button
    Then Only 'filtered' related issues must be listed
    Example:
        | issue_type | other_filter      |
        | Alert      | open date         |
        | Alert      | last update date  |
        | Alert      | search            |
        | Alert      | subscriber        |
        | Alert      | status            |
        | Alert      | assigned to       |
        | Alert      | siem rule         |
        | Alert      | siem detection    |
        | Alert      | scope             |
        | Alert      | activity          |
        | Alert      | team              |
        | Incident   | open date         |
        | Incident   | last update date  |
        | Incident   | search            |
        | Incident   | subscriber        |
        | Incident   | status            |
        | Incident   | assigned to       |
        | Incident   | siem rule         |
        | Incident   | siem detection    |
        | Incident   | scope             |
        | Incident   | activity          |
        | Incident   | team              |
        | Request    | open date         |
        | Request    | last update date  |
        | Request    | search            |
        | Request    | subscriber        |
        | Request    | status            |
        | Request    | assigned to       |
        | Request    | siem rule         |
        | Request    | siem detection    |
        | Request    | scope             |
        | Request    | activity          |
        | Request    | team              |              

  Scenario Outline: Issue filter types with Status field as Vijilan View
    Given User opened 'Issues' on Operations dropdown list
    And User selects '<issue_type>' filter checkbox
    And User selects '<issue_status>' filter checkbox
    When User clicks on 'Search' button
    Then Only 'filtered' related issues must be listed
    Example:
        | issue_type | issue_status |
        | Alert      | New          |
        | Alert      | Open         |
        | Alert      | Closed       |
        | Alert      | Canceled     |
        | Incident   | New          |
        | Incident   | Open         |
        | Incident   | Closed       |
        | Incident   | Canceled     |
        | Request    | New          |
        | Request    | Open         |
        | Request    | Closed       |
        | Request    | Canceled     |        

  Scenario Outline: Issue filter types with Severity field as Vijilan View
    Given User opened 'Issues' on Operations dropdown list
    And User selects '<issue_type>' filter checkbox
    And User selects '<severity>' filter checkbox
    When User clicks on 'Search' button
    Then Only 'filtered' related issues must be listed
    Example:
        | issue_type | severity |
        | Alert      | Low      |
        | Alert      | Medium   |
        | Alert      | High     |
        | Incident   | Low      |
        | Incident   | Medium   |
        | Incident   | High     |
        | Request    | Low      |
        | Request    | Medium   |
        | Request    | High     |  

  Scenario Outline: Issue filter types with team field as Vijilan View
    Given User opened 'Issues' on Operations dropdown list
    And User selects '<issue_type>' filter checkbox
    And User selects '<team>' filter checkbox
    When User clicks on 'Search' button
    Then Only 'filtered' related issues must be listed
    Example:
        | issue_type | team           |
        | Alert      | Infrastructure |
        | Alert      | IRT            |
        | Alert      | Labs           |
        | Alert      | SOC            |
        | Alert      | Support        |
        | Alert      | Partner        |
        | Alert      | NOC            |
        | Alert      | Subscriber     |
        | Alert      | High           |                        
        | Incident   | Infrastructure |
        | Incident   | IRT            |
        | Incident   | Labs           |
        | Incident   | SOC            |
        | Incident   | Support        |
        | Incident   | Partner        |
        | Incident   | NOC            |
        | Incident   | Subscriber     |
        | Incident   | High           |
        | Request    | Infrastructure |
        | Request    | IRT            |
        | Request    | Labs           |
        | Request    | SOC            |
        | Request    | Support        |
        | Request    | Partner        |
        | Request    | NOC            |
        | Request    | Subscriber     |
        | Request    | High           |   

  Scenario Outline: Issue filter types with Scope field as Vijilan View
    Given User opened 'Issues' on Operations dropdown list
    And User selects '<issue_type>' filter checkbox
    And User selects '<scope>' filter checkbox
    When User clicks on 'Search' button
    Then Only 'filtered' related issues must be listed
    Example:
        | issue_type | scope      |
        | Alert      | Vijilan    |
        | Alert      | Partner    |
        | Alert      | Subscriber |
        | Incident   | Vijilan    |
        | Incident   | Partner    |
        | Incident   | Subscriber |
        | Request    | Vijilan    |
        | Request    | Partner    |
        | Request    | Subscriber |

  Scenario Outline: Issue filter types with Activity field as Vijilan View
    Given User opened 'Issues' on Operations dropdown list
    And User selects '<issue_type>' filter checkbox
    And User selects '<scope>' filter checkbox
    When User clicks on 'Search' button
    Then Only 'filtered' related issues must be listed
    Example:
        | issue_type | activity      |
        | Alert      | Request       |
        | Alert      | Investigation |
        | Alert      | Remediation   |
        | Alert      | Triage        |
        | Incident   | Request       |
        | Incident   | Investigation |
        | Incident   | Remediation   |
        | Incident   | Triage        |        
        | Request    | Request       |
        | Request    | Investigation |
        | Request    | Remediation   |
        | Request    | Triage        |        

  Scenario Outline: Issue filter types with Assigned To field as Vijilan View
    Given User opened 'Issues' on Operations dropdown list
    And User selects '<issue_type>' filter checkbox
    And User selects a 'Assigned To' value on filter checkbox
    When User clicks on 'Search' button
    Then Only 'filtered' related issues must be listed
    And The 'Assigned To' selected must be the same assignee on 'Issue'    
    Example:
        | issue_type |
        | Alert      |
        | Incident   |
        | Request    |
# Create
  Scenario: New Issues created as partner and listing columns
    Given User is on 'issues' page 
    When User creates a new 'issue'
    Then The new 'issue' is displayed on listing 
    And 'ID' field column must have the newly generated ID
    And 'Status' field column must 'new'
    And 'Subscriber' field column must have the value selected on 'subscriber' field during creation
    And 'Subject' field column must have the value input on 'Type a Subject' field during creation
    And 'Openened' field column must be 'Current Timestamp'
    And 'Updated' field column must be 'Current Timestamp'
    And 'Team' field column must have the value selected on 'Team' field during creation    
    And 'Assign' field column must be 'UN' (unnassigned) 

  Scenario Outline: Update assignee on Ticket
    Given User is on 'issues' page
    And User opens an '<issue_type>' 
    And User clicks on "Assigne To" button 
    And User selects an 'assignee' from dropdown list 
    When User clicks on 'Save and assigne to'
    Then The 'Assigned to' field must be updated to the selected 'Assignee' name
    And The 'Assign' field column must be updated with the 'Assignee' name initials
    Examples:
      | issue_type  |
      | Alert       |
      | Incident    |
      | Request     |

# Closing Issue 
  Scenario Outline: Closing Issue resolution classification on modal
    Given User is on 'issues' page 
    And User opens an '<issue_type>' Issue 
    When User clicks on 'Close' button
    Then A modal with 'resolution classification' dropdown list is shown with the 'Malicious, Benign, False Positive, Not Applicable, Unknown' option values
    Examples:
      | issue_type  | 
      | Alert       |
      | Incident    |

  Scenario: Select Closing Issue resolution classification on modal
    Given User opens an '<issue_type>' Issue 
    And User clicks on 'Close' button
    When User selects a '<resolution>' from dropdown list
    And User clicks on 'Confirm' button
    Then The issue status is changed to 'closed'
    And The resolution is update from unknown to '<resolution>'
    Examples:
      | issue_type  | resolution      |
      | Alert       | Malicious       |
      | Alert       | Benign          |
      | Alert       | False Positive  | 
      | Alert       | Not Applicable  |
      | Alert       | Unknown         |
      | Incident    | Malicious       |
      | Incident    | Benign          |
      | Incident    | False Positive  | 
      | Incident    | Not Applicable  |
      | Incident    | Unknown         |

# Create new ticket 
# Export ticket
# Pagination buttons
# + Description button
# Open issue new window
# Take Action button

# Issue Page
# Page buttons
## Detections
## Events
## Notes
## Related Incidents and Alerts

