Feature: DUC Library - CRUD and History

Background:
    Given User is logged in as 'Vijilan' view
    And User is on 'DUC Library' page
    
# Commit message
    Scenario: Creation comment
        Given User clicks on create 'detection' button
        And User fill in all 'required' fields 
        And User inserts a required 'comment'
        When User clicks on 'history' button 
        Then The creation 'timestamp' must be listed
        And The creation 'comment' must be listed

    Scenario: Removal comment
        Given User clicks on remove 'detection' button
        And User inserts a required 'comment'
        When User clicks on 'history' button 
        Then The detection 'status' changed to removed
        And The removal 'timestamp' must be listed
        And The removal 'comment' must be listed    

    Scenario: Edit comment
        Given User clicks on edit 'detection' button
        And User updates a 'required' field
        And User inserts a required 'comment'
        When User clicks on 'history' button 
        Then The update 'timestamp' must be listed
        And The update 'comment' must be listed    

    Scenario: Remove all Detections from DUC    
        Given User remove all 'detections' from DUC
        And User inserts a required 'comment' on each
        When User clicks on 'history' button within the DUC
        Then The detection 'status' changed to removed 
        And The removal 'timestamp' of all detections must be listed
        And The removal 'comment' of all detections must be listed   