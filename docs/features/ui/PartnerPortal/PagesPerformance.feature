Feature: Partner Portal - Pages performance

    Scenario Outline: [Vijilan View] Vijilan Header
        Given User is logged on Partner Portal as 'Vijilan View'
        And User clicks on Vijilan dropdown on header 
        When User clicks on '<page>'
        Then The respective '<page>' is loaded
        And The loading time must be under 5 seconds
        Examples: Vijilan pages
            | page                  |
            | announcements         |
            | partners              |
            | partnership           |
            | ASCII                 |
            | Cloud Hawk Security   |
            | Quire                 |
            | SMB Tech Fest         |
            | Vendella              |
            | referral program      |
            | subscriptions         |    

    Scenario Outline: [Vijilan View]  Headers
        Given User is logged on Partner Portal as 'Vijilan View'
        When User clicks on '<page>'
        Then The respective '<page>' is loaded
        And The loading time must be under 5 seconds
        Examples: Header pages
            | page      |
            | Library   |
            | Report    |
            | Home Page |

    Scenario Outline: [Vijilan View] Operations
        Given User is logged on Partner Portal as 'Vijilan View'
        And User clicks on Operations dropdown on header 
        When User clicks on '<page>'
        Then The respective '<page>' is loaded
        And The loading time must be under 5 seconds
        Examples: Vijilan pages
            | page          |
            | Dashboard     |
            | Issues        |
            | Process       |
            | Search Events |
            | Assets        |
            | Todo List     |
            | Credentials   |
            | Cribls        |
            | Threat Sensor |

    Scenario Outline: [Vijilan View] Operations > SIEM
        Given User is logged on Partner Portal as 'Vijilan View'
        And User clicks on Operations dropdown on header
        And User clicks on SIEM dropdown 
        When User clicks on '<page>'
        Then The respective '<page>' is loaded
        And The loading time must be under 5 seconds
        Examples: Operation > SIEM pages
            | page              |
            | Asset Item        |
            | Asset Technology  |
            | Attributes        |
            | Authorized Domain |
            | Cloud Connectors  |
            | DUC Library       |
            | DUC Templates     |
            | Exceptions        |
            | Lookup            |
            | Notifier          |
            | Parsers           |

    Scenario Outline: [Vijilan View] Profile Menu
        Given User is logged on Partner Portal as 'Vijilan View'
        And User clicks on Profile Menu dropdown on header
        When User clicks on '<page>'
        Then The respective '<page>' is loaded
        And The loading time must be under 5 seconds
        Examples: Profile pages
            | page          |
            | My Profile    |            
            | MSP Users     |
            | Vijilan Users |
            | Log Out       |            

    Scenario Outline: [Partner View]  Headers
        Given User is logged on Partner Portal as 'Partner View'
        When User clicks on '<page>'
        Then The respective '<page>' is loaded
        And The loading time must be under 5 seconds
        Examples:
            | page      |
            | Analytics |
            | Library   |
            | Report    |
            | Sales     |
            | Support   |
            | Home Page |

    Scenario Outline: [Partner View] Operations
        Given User is logged on Partner Portal as 'Vijilan View'
        And User clicks on Operations dropdown on header 
        When User clicks on '<page>'
        Then The respective '<page>' is loaded
        And The loading time must be under 5 seconds
        Examples:
            | page               |
            | Issues             |
            | Communication Plan |
            | Assets             |
            | Credentials        |
            | Cribls             |
            | Exceptions         |
            | Locations Manager  |
            | Policy             |
            | Search Events      |
            | Threat Sensor      |
            | Todo List          |

    Scenario Outline: [Partner View] Profile Menu
        Given User is logged on Partner Portal as 'Vijilan View'
        And User clicks on Profile Menu dropdown on header
        When User clicks on '<page>'
        Then The respective '<page>' is loaded
        And The loading time must be under 5 seconds
        Examples: Operation > SIEM pages
            | page                  |
            | APi Center            |
            | Demo Account          |
            | Partner Account       |
            | Billing Summary       |
            | Referral Program      |
            | Users Manager         |
            | Autotask Settings     |
            | Connectwise Settings  |
            | Freshservice Settings |
            | Zendesk Settings      |
            | White labeling        |
            | My Profile            |
            | Log Out               |

    Scenario Outline: Issues pages
        Given User is logged on Partner Portal as '<user>' View
            | Vijilan |
            | Partner |
        And User in on "Issues" page 
        When User clicks on "Issue" ID hyperlink
        Then The 'issue' page is opened
        And The loading time must be under 5 seconds

    Scenario Outline: Issues pages - buttons
        Given User is logged on Partner Portal as '<user>' View
            | Vijilan |
            | Partner |
        And User in on "Issues" page 
        And User expands an Issue
        When User clicks on "take action"
        Then The 'issue' page is opened
        And The loading time must be under 5 seconds    

    Scenario Outline: Assets pages - Take action
        Given User is logged on Partner Portal as '<user>' View
            | Vijilan |
            | Partner |
        And User in on "Assets" page 
        And User clicks on 'Select an option' dropdown list
        When User clicks on "<take_action>"
        Then The 'issue' page is opened
        And The loading time must be under 5 seconds     
        Examples:
            | take_action   |
            | add           |
            | Discover      |
            | Export        |
            | Import        |    

    Scenario Outline: Assets pages - buttons
        Given User is logged on Partner Portal as '<user>' View
            | Vijilan |
            | Partner |
        And User in on "Assets" page 
        And User clicks on 'Select an option' dropdown list
        When User clicks on "<asset_button>"
        Then The 'issue' page is opened
        And The loading time must be under 5 seconds     
        Examples:
            | asset_button  |
            | edit          |
            | check events  |
            | remove        |