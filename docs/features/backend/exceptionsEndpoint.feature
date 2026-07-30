Feature: /exceptions endpoints on Revamp API
## Swagger DOC:
# https://836ec4e5-a80d-445d-877e-9227862c498f.us-4.checkpoint.security/113/4/29/172/odo%23/api/documentation

Background:
    Given User is authenticated to execute requests

# GET /exceptions
    Scenario: Consult list of exceptions from partner
        Given User input a valid 'detection_id[]'
        And User input a valid 'duc_id[]'
        And User input a valid 'company_id[]'
        When 'GET' method is executed for '/exceptions' endpoint
        Then Success '200' is returned
        And All available exceptions for partner is returned

    Scenario: Consult exceptions from partner with not valid Company
        Given User input valid 'detection_id[]'
        And User input a valid 'duc_id[]'
        But User input a not valid '<company_id>'
        When 'GET' method is executed for '/exceptions' endpoint
        Then Error '400' is returned
        And Message with the not valid 'company_id' is returned 
        Examples:
            | company_id  |
            | not array   |            
            | date        |   
            | string      |

    Scenario: Consult exceptions using company_id from another partner
        Given User input valid 'detection_id[]'
        And User input a valid 'duc_id[]'
        But User input a 'company_id[]' from another 'partner'
        When 'GET' method is executed for '/exceptions' endpoint
        Then Error '400' is returned
        And Message with not access to 'company_id' is returned         

    Scenario: Consult exceptions from partner with not valid DUC Id
        Given User input a valid 'detection_id[]'
        And User input a valid 'company_id[]'
        But User input not valid '<duc_id>'
        When 'GET' method is executed for '/exceptions' endpoint
        Then Error '400' is returned
        And Message with the not valid 'duc_id[]' is returned 
        Examples:
            | duc_id    |
            | not array   |            
            | date        |   
            | string      |

    Scenario: Consult exceptions using duc_id from another partner
        Given User input valid 'detection_id[]'
        And User input a valid 'company_id[]'
        But User input a 'duc_id[]' from another 'partner'
        When 'GET' method is executed for '/exceptions' endpoint
        Then Error '400' is returned
        And Message with not access to 'duc_id[]' is returned                 

    Scenario: Consult exceptions from partner with not valid Detections
        Given User input a valid 'duc_id[]'
        And User input a valid 'company_id[]'
        But User input not valid '<detection_id>'
        When 'GET' method is executed for '/exceptions' endpoint
        Then Error '400' is returned
        And Message with the not valid 'detection_id[]' is returned 
        Examples:
            | detection_id |
            | not array    |            
            | date         |   
            | string       |    

    Scenario: Consult exceptions using detection_id from another partner 
        Given User input valid 'duc_id[]'
        And User input a valid 'company_id[]'
        But User input a 'detection_id[]' from another 'partner'
        When 'GET' method is executed for '/exceptions' endpoint
        Then Error '400' is returned
        And Message with not access to 'detection_id[]' is returned                                


# POST /exceptions      
    Scenario: Create exceptions
        Given User insert a valid 'request_body'
        When 'POST' method is executed for '/exceptions' endpoint
        Then Success '200' is returned
        And The 'exceptions' on 'request_body' was created

    Scenario: Empty request body when creating exceptions
        Given User insert an empty 'request_body'
        When 'POST' method is executed for '/exceptions' endpoint
        Then Error '400' is returned
        And Message with the missing body is returned

    Scenario Outline: Request body without fields when creating exceptions
        Given User insert a valid 'request_body'
        But User insert a 'request_body' with missing '<request_body_field>'
        When 'POST' method is executed for '/exceptions' endpoint
        Then Error '400' is returned
        And Message with the missing field on 'request_body' is returned 
        Examples:
            | request_body_field |
            | detection_id       |            
            | company_id         |
            | period             |
            | exception_json     |
            | exception_sql      |
            | note               |

    Scenario Outline: Request body with wrong values on fields when creating exceptions
        Given User insert a valid 'request_body'
        But User insert a '<value_type>' on '<request_body_field>' of 'request_body'
        When 'POST' method is executed for '/exceptions' endpoint
        Then Error '400' is returned
        And Message with the wrong value on field on 'request_body' is returned 
        Examples:
            | request_body_field | value_type |
            | detection_id       | string     |
            | detection_id       | date       |
            | company_id         | string     |
            | company_id         | date       |
            | period             | integer    |
            | exception_json     | integer    |
            | exception_json     | date       |
            | exception_sql      | integer    |
            | exception_sql      | date       |
            | note               | integer    |
            | note               | date       |


# /exceptions/filters
    Scenario: Retrieve list of exceptions filters
        Given User has created 'exceptions'
        When 'GET' method is executed for '/exceptions/filters' endpoint
        Then Success '200' is returned
        And The hyperlink for download the '{credentialId}' data is returned


# GET /exceptions/{detectionId}/fields
    Scenario: Consult field list of a specific detection by ID associated to exception
        Given User input a valid '{detectionId}'
        When 'GET' method is executed for '/exceptions/{detectionId}/fields' endpoint
        Then Success '200' is returned
        And Dataset with fields of specific '{detectionId}' is returned

    Scenario: Consult field list of a specific detection from other user
        Given User input a '{detectionId}' from another 'partner'
        When 'GET' method is executed for '/exceptions/{detectionId}/fields' endpoint
        Then Error '400' is returned
        And Message with the not possible to access 'detectionId' is returned

    Scenario: detectionId not found when Consult field list of a specific detection
        Given User input a not valid '<detectionId>'
        When 'GET' method is executed for '/exceptions/{detectionId}/fields' endpoint
        Then Error '400' is returned
        And Message with the not valid endpoint is returned
        Examples:
            | exceptionId   |
            | string        |            
            | date          | 


# GET /exceptions/validate
    Scenario: Validate the exception
        Given User input a valid 'detection_id' on parameters
        And User input a valid 'company_id' on parameters
        And User input a valid 'exception_encode' MongoDB Query on parameters
        When 'GET' method is executed for '/exceptions/validate' endpoint
        Then Success '200' is returned
        And Dataset validating the 'exception' is returned

    Scenario: Not valid detection_id when validating the exceptions
        Given User input a not valid '<detection_id>' on parameters
        And User input a valid 'company_id' on parameters
        And User input a valid 'exception_encode' MongoDB Query on parameters
        When 'GET' method is executed for '/exceptions/validate' endpoint
        Then Error '400' is returned
        And Message with the not valid 'detection_id' is returned
        Examples:
            | detectionId |
            | string      |            
            | date        |   

    Scenario: Validate the exception but detectionId from other partner
        Given User input a valid 'company_id' on parameters
        And User input a valid 'exception_encode' MongoDB Query on parameters
        And User input a valid 'detectionId' from other 'partner'
        When 'GET' method is executed for '/exceptions/validate' endpoint
        Then Error '400' is returned
        And Message with the not possible to access 'detection_id' is returned

    Scenario: Not valid company_id when validating exceptions
        Given User input a not valid '<company_id>' on parameters
        And User input a valid 'detection_id' on parameters
        And User input a valid 'exception_encode' MongoDB Query on parameters
        When 'GET' method is executed for '/exceptions/validate' endpoint
        Then Error '400' is returned
        And Message with the not valid 'company_id' is returned
        Examples:
            | company_id |
            | string     |            
            | date       |  

    Scenario: Validate the exception but exception_encode from other partner
        Given User input a valid 'detectionId' on parameters
        And User input a valid 'company_id' on parameters
        And User input a valid 'exception_encode' from other 'partner'
        When 'GET' method is executed for '/exceptions/validate' endpoint
        Then Error '400' is returned
        And Message with the not possible to access 'exception_encode' is returned        

    Scenario: Not valid exception_encode when validating exceptions
        Given User input a not valid '<exception_encode>' on parameters
        And User input a valid 'detection_id' on parameters
        And User input a valid 'company_id' on parameters
        When 'GET' method is executed for '/exceptions/validate' endpoint
        Then Error '400' is returned
        And Message with the not valid 'exception_encode' is returned
        Examples:
            | exception_encode |
            | string           |            
            | date             |
            | integer          |  

    Scenario: MongoDB connection error when validating exceptions
        Given User input a valid 'detection_id' on parameters
        And User input a valid 'company_id' on parameters
        And User input a valid 'exception_encode' MongoDB Query on parameters
        But There's a connection error with MongoDB endpoint
        When 'GET' method is executed for '/exceptions/validate' endpoint
        Then Error '500' is returned
        And Message with 'server connection error with MongoDB' is displayed

    Scenario: MySQL connection error when validating exceptions
        Given User input a valid 'detection_id' on parameters
        And User input a valid 'company_id' on parameters
        And User input a valid 'exception_encode' MongoDB Query on parameters
        But There's a connection error with MySQL RDS endpoint
        When 'GET' method is executed for '/exceptions/validate' endpoint
        Then Error '500' is returned
        And Message with 'server connection error with MySQL' is displayed        


# DELETE /exceptions/{exceptionId}
    Scenario: Delete specific exceptions ID
        Given User input a valid '{exceptionId}'
        When 'DELETE' method is executed for '/exceptions/{exceptionId}' endpoint
        Then Success '200' is returned
        And The specific '{exceptionId}' is deleted

    Scenario: Delete exceptionId from other user
        Given User input a '{exceptionId}' from another 'partner'
        When 'DELETE' method is executed for '/exceptions/{exceptionId}' endpoint
        Then Error '400' is returned
        And Message with the not possible to access 'exceptionId' is returned

    Scenario: exceptionId not found when delete specific exceptions ID
        Given User input a not valid '<exceptionId>'
        When 'DELETE' method is executed for '/exceptions/{exceptionId}' endpoint
        Then Error '400' is returned
        And Message with the not valid endpoint is returned
        Examples:
            | exceptionId   |
            | string        |            
            | date          | 


# PATCH /exceptions/{exceptionId}    
    Scenario: Update exceptions
        Given User insert a valid '{exceptionId}'
        And User insert a valid 'exception_json'
        And User insert a valid 'exception_sql'
        When 'PATCH' method is executed for '/exceptions/{exceptionId} ' endpoint
        Then Success '200' is returned
        And The 'exceptions' information was updated

    Scenario: Empty exception_sql parameter when updating exceptions
        Given User insert a valid '{exceptionId}'
        And User insert a valid 'exception_json'
        But  User leaves 'exception_sql' empty
        When 'PATCH' method is executed for '/exceptions/{exceptionId} ' endpoint
        Then Error '400' is returned
        And Message with the missing 'exception_sql' is returned

    Scenario Outline: Updating exceptions but exception_sql parameter wrong value
        Given User insert a valid '{exceptionId}'
        And User insert a valid 'exception_json'
        But User insert a not valid '<exception_sql>'
        When 'PATCH' method is executed for '/exceptions/{exceptionId} ' endpoint
        Then Error '400' is returned
        And Message with the wrong value on field on 'exception_sql' is returned 
        Examples:
            | exception_sql  |
            | integer        |
            | date           |
            | string not sql |

    Scenario: Empty exception_json parameter when updating exceptions
        Given User insert a valid '{exceptionId}'
        And User insert a valid 'exception_sql'
        But  User leaves 'exception_json' empty
        When 'PATCH' method is executed for '/exceptions/{exceptionId} ' endpoint
        Then Error '400' is returned
        And Message with the missing 'exception_json' is returned

    Scenario Outline: Updating exceptions but exception_sql parameter wrong value
        Given User insert a valid '{exceptionId}'
        And User insert a valid 'exception_sql'
        But User insert a not valid '<exception_json>'
        When 'PATCH' method is executed for '/exceptions/{exceptionId} ' endpoint
        Then Error '400' is returned
        And Message with the wrong value on field on 'exception_json' is returned 
        Examples:
            | exception_json  |
            | integer         |
            | date            |
            | string not json |

    Scenario: Update exceptions but not valid exceptionId
        Given User insert a valid 'exception_json'
        And User insert a valid 'exception_sql'
        But User insert a not valid '<exceptionId>'
        When 'PATCH' method is executed for '/exceptions/{exceptionId} ' endpoint
        Then Error '400' is returned
        And Message with the not valid endpoint is returned

    Scenario: Update exceptionId from other user
        Given User insert a valid 'exception_json'
        And User insert a valid 'exception_sql'
        But User input a '{exceptionId}' from another 'partner'
        When 'PATCH' method is executed for '/exceptions/{exceptionId}' endpoint
        Then Error '400' is returned
        And Message with the not possible to access 'exceptionId' is returned

    Scenario Outline: Updating exceptions but exception_sql parameter wrong value
        Given User insert a valid '{exceptionId}'
        And User insert a valid 'exception_json'
        But User insert a not valid '<exception_sql>'
        When 'PATCH' method is executed for '/exceptions/{exceptionId} ' endpoint
        Then Error '400' is returned
        And Message with the wrong value on field on 'exception_sql' is returned 
        Examples:
            | exception_sql  |
            | integer        |
            | date           |
            | string not sql |
                        

# GET /exceptions/{detectionId}/related
    Scenario: Consult list of related exceptions from specific detection by ID
        Given User input a valid '{detectionId}'
        And User input a valid 'company_id' on parameters
        When 'GET' method is executed for '/exceptions/{detectionId}/related' endpoint
        Then Success '200' is returned
        And Dataset with fields of specific '{detectionId}' is returned

    Scenario:  Consult list of related exceptions from specific detection by ID, from other user
        Given User input a '{detectionId}' from another 'partner'
        And User input a valid 'company_id' on parameters
        When 'GET' method is executed for '/exceptions/{detectionId}/related' endpoint
        Then Error '400' is returned
        And Message with the not possible to access 'detectionId' is returned

    Scenario: Consult list of related exceptions from specific detection by ID, filtering by company_id from other user
        Given User input a valid '{detectionId}'
        And User input a valid 'company_id' from another 'partner' on parameters
        When 'GET' method is executed for '/exceptions/{detectionId}/related' endpoint
        Then Error '400' is returned
        And Message with the not possible to access 'company_id' is returned        

    Scenario: Not valid detection_id when Consult list of related exceptions from detection_id
        Given User input a valid 'company_id' on parameters
        But User input a not valid '<detectionId>'
        When 'GET' method is executed for '/exceptions/{detectionId}/related' endpoint
        Then Error '400' is returned
        And Message with the not valid endpoint is returned
        Examples:
            | detectionId |
            | string      |            
            | date        |   

    Scenario: Not valid company_id when Consult list of related exceptions from detection_id
        Given User input a valid '{detectionId}'
        But User input a not valid '<company_id>' on parameters
        When 'GET' method is executed for '/exceptions/{detectionId}/related' endpoint
        Then Error '400' is returned
        And Message with the wrong value on field on 'company_id' is returned 
        Examples:
            | company_id |
            | string     |            
            | date       |            


# GET /exceptions/export
    Scenario: Export List of exceptions from partner
        Given User input a valid 'detection_id[]'
        And User input a valid 'duc_id[]'
        And User input a valid 'company_id[]'
        When 'GET' method is executed for '/exceptions/export' endpoint
        Then Success '200' is returned
        And Message with the exported exceptions is returned

    Scenario: Export exceptions from partner with not valid company_id
        Given User input a valid 'detection_id[]'
        And User input a valid 'duc_id[]'
        But User input a not valid '<company_id>'
        When 'GET' method is executed for '/exceptions/export' endpoint
        Then Error '400' is returned
        And Message with the not valid 'company_id[]' is returned 
        Examples:
            | company_id |
            | string     |            
            | date       |   
            | not array  |

    Scenario: Export exceptions using company_id from another partner
        Given User input valid 'detection_id[]'
        And User input a valid 'duc_id[]'
        But User input a 'company_id[]' from another 'partner'
        When 'GET' method is executed for '/exceptions/export' endpoint
        Then Error '400' is returned
        And Message with not access to 'company_id' is returned    

    Scenario: Export exceptions from partner with not valid DUC Id
        Given User input a valid 'detection_id[]'
        And User input a valid 'company_id[]'
        But User input not valid '<duc_id>'
        When 'GET' method is executed for '/exceptions/export' endpoint
        Then Error '400' is returned
        And Message with the not valid 'duc_id[]' is returned 
        Examples:
            | duc_id    |
            | not array |            
            | date      |   
            | string    |

    Scenario: Export exceptions using duc_id from another partner
        Given User input valid 'detection_id[]'
        And User input a valid 'company_id[]'
        But User input a 'duc_id[]' from another 'partner'
        When 'GET' method is executed for '/exceptions/export' endpoint
        Then Error '400' is returned
        And Message with not access to 'duc_id[]' is returned                 

    Scenario: Export exceptions from partner with not valid Detections
        Given User input a valid 'duc_id[]'
        And User input a valid 'company_id[]'
        But User input not valid '<detection_id>'
        When 'GET' method is executed for '/exceptions/export' endpoint
        Then Error '400' is returned
        And Message with the not valid 'detection_id[]' is returned 
        Examples:
            | detection_id |
            | not array    |            
            | date         |   
            | string       |    

    Scenario: Export exceptions using detection_id from another partner 
        Given User input valid 'duc_id[]'
        And User input a valid 'company_id[]'
        But User input a 'detection_id[]' from another 'partner'
        When 'GET' method is executed for '/exceptions' endpoint
        Then Error '400' is returned
        And Message with not access to 'detection_id[]' is returned                

# /exceptions/{exception_id}
    Scenario: Consult summary from Specific exceptions
        Given User input a valid '{exception_id}'
        When 'GET' method is executed for '/exceptions/summary' endpoint
        Then Success '200' is returned
        And Dataset with '{exception_id}' summary is returned

    Scenario: Consult summary from exceptions of another partner
        Given User input a '{exception_id}' from another 'partner'
        When 'GET' method is executed for '/exceptions/summary' endpoint
        Then Error '400' is returned
        And Message with the not possible to access 'exception_id' is returned

    Scenario: exception_id not found when Consult summary from Specific exceptions
        Given User input a not valid '<exception_id>'
        When 'GET' method is executed for '/exceptions/summary' endpoint
        Then Error '400' is returned
        And Message with the not valid endpoint is returned
        Examples:
            | exception_id  |
            | string        |            
            | date          |  





          
# /exceptions/fields
    Scenario: Retrieve list of exceptions fields
        Given User has created 'exceptions'
        When 'GET' method is executed for '/exceptions/fields' endpoint
        Then Success '200' is returned
        And The hyperlink for download the '{credentialId}' data is returned          