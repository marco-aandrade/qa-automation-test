Feature: Operations > Dashboard - Opened and New Issues

Background: Pre-requisites for Dashboard feature
    Given User is logged in as 'Vijilan' user 
    And User in on 'Operation > Dashboard' page 

    Scenario Outline: Issue count by graphics on dashboard
        Given The issue count for '<issue_filter>'
        And User open the 'Issues' page 
        When User filters by '<issue_filter>'
        Then The issue count must match
        Examples: Filter values
        | issue_filter   |
        | team = soc     |
        | team = irt     | 
        | team = support |
        | type = alerts  |
        | status = open  |

    Scenario: Number of issues per hour count
        Given The issue count for 'hour'
        When User execute the 'query' on 'aurora'
        And User reopens 'Operation > Dashboard'
        Then The count return on 'query' must match the issue count
        And The 'heatmap' graphic must be from past '7 days' not including today
        And There must be 168 squares count on heatmap

    Scenario: Issue count by subject
        Given The issue count by 'subject'
        And User open the 'Issues' page 
        When User filters on Search box by 'subject_name'
        Then The issue count must match

    Scenario: Issue count by subscriber
        Given The issue count by 'subscriber'
        And User open the 'Issues' page 
        When User filters on Search box by 'subscriber_name'
        Then The issue count must match

    Scenario: Open incident table sync 
        Given The issues listed on 'Open Incidents'
        And User open the 'Issues' page 
        When User filters on Search box by 'open' status
        And User filters by 'incident' type
        Then The issues must match on dashboard      

    Scenario: Connection error with Aurora
        Given There is an error with Aurora 'queries'
        When User reloads page
        Then There should be a error message to user

    Scenario: Dashboard metrics count
        Given User has 'issues' on account
        When User reopens 'Operations > Dashboard'
        Then The 'heatmap' graphic must be from past '7 days' not including today
        And The 'Open Incident' graph must be from last '24 hours'
        And The 'Top 10 Issues' must be from last '24 hours'
        And The 'Top 10 Subscribers' must be from last '24 hours'
        
    Scenario: Open Incidentes table view 
        Given User has 'issues' on account
        When User reopens 'Operations > Dashboard'
        And User scrolls to 'Open Incidents' table
        Then The table must have the 'ID' column 
        And The table must have the 'SUbject' column
        And The table must have the 'Company' column
        And  The table must have the 'Created' column
        And  The table must have the 'Team' column
        And  The table must have the 'Last Update' column