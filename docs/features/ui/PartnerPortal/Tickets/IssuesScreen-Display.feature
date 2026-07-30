Feature: [Issues] Screen display options
  As a partner
  I want to see my listed Issues
  So that I can see detailed information about Issues

Background: Pre-requisites for Issues display
  Given User has an valid 'account' on Vijilan
  And User is logged as 'Partner' view
  And User has 'Alerts' created on 'account'
  And User has 'Incidents' created on 'account'
  And User has 'Requests' created on 'account'
  
  Scenario: Open issue
    Given User selects an '<issue_item>' on list
    When User clicks on the "issue ID" hiperlink
    Then The respective 'issue' is opened in a new page
    Examples: Issue type screens
      | issue_item |
      | Alerts     |
      | Incident   |
      | Request    |

  Scenario Outline: Issue screen buttons
    Given User has an 'Issue' opened
    When User clicks on '<button>'
    Then The respective '<button>' pop up is opened
    Example:
      | button            |
      | Communication Plan  |
      | Policy              |
      | Soc Notes + Add     |
      | SOC Notes Edit      |
      | SOC Notes Remove    |
      | Actions Note        |
      | Actions Take Over   |
      | Actions assigned To |
      | Actions Escalate    |
      | Actions Close       |
      | Interaction History |
  
# Interaction Timeline
  Scenario: POssibility to Edit note on Issue with Vijilan Scope
    Given User has the following 'issue' opened:
      | issue_type | status |
      | alert      | open   |
      | alert      | new    |
      | incident   | open   |
      | incident   | new    |
      | request    | open   |
      | request    | new    |
    And Issue scope is 'Vijilan'
    When User scroll to 'Interaction Timeline'
    Then There must be an 'edit' button on notes 
    
  Scenario: Not possible to Edit note on canceled or closed Issue
    Given User has the following 'issue' opened:
      | issue_type | status   |
      | alert      | canceled |
      | alert      | closed   |      
      | incident   | canceled |
      | incident   | closed   |
      | request    | canceled |
      | request    | closed   |
    And Issue scope is 'Vijilan'
    When User scroll to 'Interaction Timeline'
    Then It must no be possible to 'edit' notes 

  Scenario: Not possible to Edit note when Issue scope is not Vijilan
    Given User has the following 'issue' opened:
      | issue_type | status   |
      | alert      | open     |
      | alert      | new      |
      | alert      | canceled |
      | alert      | closed   |      
      | incident   | open     |
      | incident   | new      |
      | incident   | canceled |
      | incident   | closed   |
      | request    | open     |
      | request    | new      |
      | request    | canceled |
      | request    | closed   |
    But Issue scope is other than 'Vijilan'
    When User scroll to 'Interaction Timeline'
    Then It must no be possible to 'edit' notes 

# Escalate Feature
  Scenario Outline: Escalate issue default value on Team dropdownlist according to Communication Plan
    Given Account is set Communication plan to a '<team_type>'
    And User has opened an '<issue_type>'
    When User clicks on 'Escalate'
    Then The 'Team' default option must be '<default_team>'
    Examples:
      | team_type   | issue_type  | default_team  | 
      | Partner     | alert       | Partner       |
      | Partner     | incident    | Partner       |
      | Partner     | request     | Partner       |
      | Subscriber  | alert       | Subscriber    |
      | Subscriber  | incident    | Subscriber    |
      | Subscriber  | request     | Subscriber    |

  Scenario Outline: Escalate issue default value on Team dropdownlist when none is defined on Communication Plan
    Given Account does not have set Communication plan
    And User has opened an '<issue_type>'
    When User clicks on 'Escalate'
    Then The 'Team' default option must be 'Partner'
    Examples:
      | issue_type  |
      | alert       |
      | incident    |
      | request     |
