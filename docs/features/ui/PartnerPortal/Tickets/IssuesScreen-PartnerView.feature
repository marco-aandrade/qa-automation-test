Feature: [Partner Portal] Issues display information
  As a partner
  I want to see my listed Issues
  So that I can see detailed information about Issues

Background:
  Given User has an valid 'account' on Vijilan
  And User is logged as 'Partner' view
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

#03 Issue History
  Scenario Outline: Issue history after notes actions as Partner View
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

#05 Issue History
  Scenario: Issue summary after convert Alert to Incident
    Given User has opened a 'Alert' on list
    When User clicks on 'Convert to Incident' button on respective 'Issue'
    Then The 'Issue' page is updated with the action
    And The 'Alert' type was chaged to 'Incident'
    And The 'Alert' on Header was chaged to 'Incident'
    And The 'Issue' remains opened

#06 Issue History
  Scenario Outline: Issue History after notes actions directly on Issues page as Partner View
    Given User has clicked on '+' button on a '<issue_type>' on list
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
  Scenario: Issue note after convert Alert to Incident
    Given User has opened a 'Alert' on list
    When User clicks on 'Convert to Incident' button on respective 'Issue'
    Then 'Issue' page is updated with the action
    And 'Alert' type was chaged to 'Incident'
    And 'Alert' on Header was chaged to 'Incident'
    And 'Issue' remains opened
    And A 'public note' is automatically attached to issue with the message 'On <TIMESTAMP>, the user <USER> converted the Alert <ISSUE_ID> into an Incident.'

# Issue Type Filter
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
        
  Scenario Outline: Issue filter types with other fields as Partner View
    Given User opened 'Issues' on Operations dropdown list
    And User selects '<issue_type>' filter checkbox
    And User input '<other_filter>' field
    When User clicks on 'Search' button
    Then Only 'filtered' related issues must be listed
    Example:
        | issue_type | other_filter |
        | Alert      | open date    |
        | Alert      | search       |
        | Alert      | subscriber   |
        | Alert      | status       |
        | Alert      | severity     |
        | Incident   | open date    |
        | Incident   | search       |
        | Incident   | subscriber   |
        | Incident   | status       |
        | Incident   | severity     |
        | Request    | open date    |
        | Request    | search       |
        | Request    | subscriber   |
        | Request    | status       |
        | Request    | severity     |

  Scenario Outline: Issue filter types with Status field as Partner View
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
    
  Scenario Outline: Issue filter types with Severity field as Partner View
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

  Scenario Outline: Issue filter types with Assigned To field as Partner View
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

# Assignee Filter 
  Scenario Outline: [Partner] Assigned To filter
    Given User opened 'Issues' on Operations dropdown list
    When User clicks on 'Assigned To' field
    Then A list of 'Assignees' related to the account is listed

  Scenario Outline: Issue filter types with Assigned To field as Partner View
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

  Scenario Outline: [Partner] Compound use of Issue filter with Assigned To
    Given User opened 'Issues' on Operations dropdown list
    And User selects a 'Assigned To' value on filter checkbox
    And User inputs a value on '<issue_filter>'
    When User clicks on 'Search' button
    Then Only 'filtered' related issues must be listed
    And The 'Assigned To' selected must be the same assignee on 'Issue'
    Example:
        | issue_filter  |
        | openDate      |
        | Search        |
        | Status        |
        | Severity      |        
        | Type          |

# Create issue
  Scenario: New Issues created as partner and listing columns
    Given User is on 'issues' page 
    When User creates a new 'issue'
    Then The new 'issue' is displayed on listing 
    And 'ID' field column must have the newly generated ID
    And 'Team' field column must have the value selected on 'Team' field during creation
    And 'Status' field column must 'new'
    And 'Subscriber' field column must have the value selected on 'subscriber' field during creation
    And 'Subject' field column must have the value input on 'Type a Subject' field during creation
    And 'Assigned To' field column must be 'UN' (unnassigned) 
    And 'Open Date' field column must be 'Current Timestamp'

# assignee
  Scenario: Update assignee on Ticket by Vijilan 
    Given User is on 'issues' page  
    When A 'Vijilan' user updates the 'Assignee' of an 'issue'
    Then The 'Assigned to' field on 'issue' must be updated to the selected 'Assignee' name
    And The 'Assign' field column must be updated with the 'Assignee' name initials           

# Resolution
  Scenario Outline: [Partner] Opening a closed Issue with resolution classification
    Given User is logged in as 'Partner' view 
    And User is on 'Issues' page
    When User opens an '<issue_type>' Issue with 'closed' status
    Then There is a 'resolution' field with the following '<resolution>' value on header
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