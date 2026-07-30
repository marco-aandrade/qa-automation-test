Feature: DUC Library - CRUD and History

Background:
    Given User is logged in as 'Vijilan' view
    And User is on 'DUC Library' page

# Query Validation
    Scenario: [Create] Group criteria validations on Queries
        Given User is on 'crate detection' screen 
        And User has input all 'required' fields
        And User has selected a 'group_creteria'
        And User has input 'group_criteria' on Detection Query
        And User has input 'group_criteria' on Raw Query
        And User has selected the 'Query Validation' checkbox 
        When User clicks on 'Save' Button 
        Then The 'queries' are successfully validated
        And 'Detection' is successfully created 

    Scenario: [Create] Group criteria missing Detection Query
        Given User is on 'crate detection' screen 
        And User has input all 'required' fields
        And User has selected a 'group_creteria'
        And User has input 'group_criteria' on Raw Query
        And User has selected the 'Query Validation' checkbox 
        But User has not input 'group_criteria' on Detection Query        
        When User clicks on 'Save' Button 
        Then The 'Detection Query' display error on missing 'group criteria'
        And The 'Detection Query' input field is highlighted in red  

    Scenario: [Create] Group criteria missing Raw Log Query
        Given User is on 'crate detection' screen 
        And User has input all 'required' fields
        And User has selected a 'group_creteria'
        And User has input 'group_criteria' on Detection Query
        And User has selected the 'Query Validation' checkbox 
        But User has not input 'group_criteria' on Raw Query        
        When User clicks on 'Save' Button 
        Then The 'Raw Query' display error on missing 'group criteria'
        And The 'Raw Query' input field is highlighted in red     

    Scenario: [Create] Group criteria missing on BOth queries
        Given User is on 'crate detection' screen 
        And User has input all 'required' fields
        And User has selected a 'group_creteria'
        And User has not input 'group_criteria' on Detection Query
        And User has selected the 'Query Validation' checkbox 
        But User has not input 'group_criteria' on Raw Query        
        When User clicks on 'Save' Button 
        Then The 'Detection Query' display error on missing 'group criteria'
        And The 'Detection Query' input field is highlighted in red         
        And The 'Raw Query' display error on missing 'group criteria'
        And The 'Raw Query' input field is highlighted in red         

    Scenario: [Edit] Group criteria validations on Queries
        Given User is on 'EDIT detection' screen 
        And User has selected a new 'group_creteria'
        And User has input 'group_criteria' on Detection Query
        And User has input 'group_criteria' on Raw Query
        And User has selected the 'Query Validation' checkbox 
        When User clicks on 'Save' Button 
        Then The 'queries' are successfully validated
        And 'Detection' is successfully created 

    Scenario: [Edit] Group criteria missing Detection Query
        Given User is on 'EDIT detection' screen 
        And User has selected a new 'group_creteria'
        And User has input the new 'group_criteria' on Raw Query
        And User has selected the 'Query Validation' checkbox 
        But User has not input the new 'group_criteria' on Detection Query         
        When User clicks on 'Save' Button 
        Then The 'Detection Query' display error on missing 'group criteria'
        And The 'Detection Query' input field is highlighted in red  

    Scenario: [Edit] Group criteria missing Raw Log Query
        Given User is on 'EDIT detection' screen 
        And User has selected a new 'group_creteria'
        And User has input the new 'group_criteria' on Detection Query
        And User has selected the 'Query Validation' checkbox 
        But User has not input the new 'group_criteria' on Raw Query        
        When User clicks on 'Save' Button 
        Then The 'Raw Query' display error on missing 'group criteria'
        And The 'Raw Query' input field is highlighted in red 

    Scenario: [Edit] Group criteria missing on BOth queries
        Given User is on 'EDIT detection' screen 
        And User has selected a new 'group_creteria'
        And User has not input 'group_criteria' on Detection Query
        And User has selected the 'Query Validation' checkbox 
        But User has not input 'group_criteria' on Raw Query        
        When User clicks on 'Save' Button 
        Then The 'Detection Query' display error on missing 'group criteria'
        And The 'Detection Query' input field is highlighted in red         
        And The 'Raw Query' display error on missing 'group criteria'
        And The 'Raw Query' input field is highlighted in red

# Query Validation Checkbox not selected
    Scenario: [Create] Detection Validation Checkbox not selected
        Given User is on 'Create detection' screen 
        And User has input all 'required' fields
        And User has selected a 'group_creteria'
        And User has input 'group_criteria' on Detection Query
        And User has input 'group_criteria' on Raw Query
        But User has de-selected the 'Query Validation' checkbox 
        When User clicks on 'Save' Button 
        Then The 'queries' are not validated
        And 'Detection' is successfully created  

    Scenario: [Edit] Detection Validation Checkbox not selected
       Given User is on 'EDIT detection' screen 
        And User has selected a new 'group_creteria'
        And User has input 'group_criteria' on Detection Query
        And User has input 'group_criteria' on Raw Query
        But User has de-selected the 'QueryValidation' checkbox 
        When User clicks on 'Save' Button 
        Then The 'queries' are successfully validated
        And 'Detection' is successfully created             
