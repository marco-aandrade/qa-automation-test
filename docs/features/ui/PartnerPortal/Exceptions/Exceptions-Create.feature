Feature:  Create Exceptions on Partner Portal

Background: Pre-requisites to execute exceptions
    Given User has a valid 'Vijilan' account
    And User has a valid 'Partner' account
    And Accounts has active 'Subscriptions'
    And Accounts has created 'Issues'

# Exceptions page
    Scenario: [Happy Flow] Create new exception
        Given User in on 'Create new exception' page 
        And User Input a valid 'Condition'
        And User input a valide 'Time INterval' 
        When User clicks on 'Save' button 
        Then The new 'Exception' is successfully created 
        And The new 'Exception' is listed on page

    Scenario: Validate Exception
        Given User selects a '<exception-level>' on 'create new exception' forms
        And User in on 'Create new exception' page 
        And User input a valid condition 'string'
        When User clicks on 'Validate' exception
        Then The exception 'query' is successfully validated 
        Examples: Level display of Exception
            | exception-level |
            | Subscription    |
            | Partner         |      

    Scenario: Fail to Validate Exception
        Given User selects a '<exception-level>' on 'create new exception' forms
        And User in on 'Create new exception' page 
        And User input a not valid condition 'string'
        When User clicks on 'Validate' exception
        Then The validation of exception 'query' returns error
        Examples: Level display of Exception
            | exception-level |
            | Subscription    |
            | Partner         |                              

@CW-6391
    Scenario: [Subscription] No spaces when preview/create new exception
        Given User selects a 'Subscription' on 'create new exception' forms
        And User in on 'Create new exception' page 
        And User input a condition 'string' with extra 'spaces' at the end
        When User clicks on 'preview'
        Then The query 'string' is displayed 
        And The 'string' must not have the extra 'spaces' at the end

@CW-6391
    Scenario: [Partner] No spaces when preview/create new exception
        Given User selects a 'Partner' on 'create new exception' forms
        And User in on 'Create new exception' page 
        And User input a condition 'string' with extra 'spaces' at the end
        When User clicks on 'preview'
        Then The query 'string' is displayed 
        And The 'string' must not have the extra 'spaces' at the end        

# Issues with Exceptions
@CW-6391
    Scenario: [Issue] No spaces when preview/create new exception
        Given User opens an 'Alert' ticket 
        And User in on 'Create new exception' page within the 'Alert' issue
        And User input a condition 'string' with extra 'spaces' at the end
        When User clicks on 'preview'
        Then The query 'string' is displayed 
        And The 'string' must not have the extra 'spaces' at the end

    Scenario: [Issue] Validate Exception
        Given User opens an 'Alert' ticket 
        And User in on 'Create new exception' page within the 'Alert' issue
        And User input a valid condition 'string'
        When User clicks on 'Validate' exception
        Then The exception 'query' is successfully validated       

    Scenario: [Issue] Fail to Validate Exception
        Given User opens an 'Alert' ticket 
        And User in on 'Create new exception' page within the 'Alert' issue
        And User input a not valid condition 'string'
        When User clicks on 'Validate' exception
        Then The validation of exception 'query' returns error

