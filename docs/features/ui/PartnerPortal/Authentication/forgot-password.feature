Feature: Forgot Password Flow
  As a Partner Portal user
  I want to reset my password through the Forgot Password flow
  So that I can regain access to the Partner Portal

  @HappyFlow
  Scenario Outline: User successfully receive password reset link via Forgot Password flow
    Given the '<user_type>' user is on the Partner Portal Sign In page "https://partner.vijilan.com/user/login"
    When the user clicks on the "Forgot password" hyperlink
    And the user inputs a registered and valid partner email address
    And the user solves the CAPTCHA
    And the user clicks "Send"
    Then the user should receive a password reset link via email
    Example: user types
      | user_type |
      | Partner   |
      | Vijilan   |    

  Scenario Outline: Reset password link redirects to Forgot Password page
    Given the '<user_type>' user has received the password reset email
    When the user clicks the reset password link in the email
    Then  the user is redirected to the Forgot Password page
    Example: user types
      | user_type |
      | Partner   |
      | Vijilan   |

  Scenario Outline: User successfully resets password via Forgot Password flow
    Given the '<user_type>' user is on the Forgot Password page via a valid reset link
    When the user inputs a valid new password "ABC123!@#testing"
    And the password compliance meter fills completely indicating all 8 rules are met
    And the user confirms the new password
    And the user clicks "Save"
    Then the password should be changed successfully
    And the user should be able to log in with the new password "ABC123!@#testing"
    Example: user types
      | user_type |
      | Partner   |
      | Vijilan   |    

  @CW-6978
  Scenario Outline: [CW-6978] Password compliance meter validates correctly in Forgot Password page for Partner user
    Given the '<user_type>' user is on the Forgot Password page via a valid reset link
    When the user inputs the password "ABC123!@#testing"
    Then the password compliance meter should reflect all 8 requirements as satisfied:
      | Rule                                              |
      | Password must have upper and lower case letters   |
      | Password must have at least 2 letters             |
      | Password must have at least 8 characters          |
      | Password must match a strength level              |
      | Password must have at least 1 digit               |
      | Password must have at least 1 special character   |
      | Password cannot match 3 past passwords            |
      | Password cannot be changed within last 10 changes |
    And the user should be able to submit the new password successfully
    Example: user types
      | user_type |
      | Partner   |
      | Vijilan   |

  @CW-6978
  Scenario Outline: [CW-6978] Password compliance validation in Forgot Password page is consistent with Change Password page for user
    Given a '<user_type>' user successfully validates their password to "ABC123!@#testing" via "My Profile > Change Password"
    When the same user initiates the Forgot Password flow with the same email
    And navigates to the Forgot Password page
    And inputs the same password "ABC123!@#testing"
    Then the password compliance meter should validate all 8 rules as satisfied
    Example: user types
      | user_type |
      | Partner   |
      | Vijilan   |

  @CW-6977
  Scenario Outline: [CW-6977] Password compliance meter works across all password reset flows for Vijilan user
    Given a 'Vijilan' user is on the '<password_reset>' reset page
    When inputs the password "ABC123!@#testing"
    Then the password compliance meter should be displayed and increment on input
    Example: reset pages flow
      | password_reset                    |
      | Forgot Password email flow        |
      | User Menu reset                   |
      | Partner Menu (Vijilan View) reset |

  # LOGO REDIRECT BEHAVIOR (CW-6976 - HOTFIX - HIGHEST PRIORITY)
  @CW-6976
  Scenario Outline: [CW-6976] Clicking Vijilan logo on Forgot Password page redirects to Login page
    Given a '<user_type>' user is on the Forgot Password page
    When the user clicks the Vijilan logo in the page header
    Then the user should be redirected to the Partner Portal Login page
    And the user should NOT be redirected to the Home Screen
    Example: user types
      | user_type |
      | Partner   |
      | Vijilan   |    
  
  @CW-6976
  Scenario: [CW-6976] Vijilan logo does not redirect to Home Screen when user session is closed
    Given a '<user_type>' user has previously logged out from the Partner Portal
    And the user navigates to the Forgot Password page via a reset link
    When the user clicks the Vijilan logo in the page header
    Then the session must remain closed
    And the user should be redirected to the Login page
    And the user should NOT be redirected to the Home Screen
    Example: user types
      | user_type |
      | Partner   |
      | Vijilan   |     
  
  @CW-6976
  Scenario: [CW-6976] Browser without logout still opens new partner portal pages on Home Screen
    Given a user has NOT logged out from their current browser session
    When a new Partner Portal page is opened
    Then the page should redirect to the Home Screen as the user is still logged in

  # 2FA NOT TRIGGERED DURING FORGOT PASSWORD (CW-6975 - HOTFIX - HIGH PRIORITY)
  @CW-6975
  Scenario Outline: [CW-6975] Forgot Password flow does not trigger 2FA code sending
    Given a '<user_type>' user with 2FA enabled initiates the Forgot Password flow
    When the user submits their email on the Forgot Password request page
    Then the user should receive ONLY the password reset link in their email
    And the user should NOT receive a 2FA verification code via email or SMS
    Example: user types
      | user_type |
      | Partner   |
      | Vijilan   |   

  @CW-6975
  Scenario Outline: [CW-6975] 2FA code is only sent during normal login flow, not during Forgot Password
    Given a '<user_type>' user with 2FA enabled
    When the user logs in via the Partner Portal login page
    Then the 2FA code should be sent to the user's email or SMS
    When the same user initiates the Forgot Password flow separately
    Then no 2FA code should be sent
    Example: user types
      | user_type |
      | Partner   |
      | Vijilan   |   

  # UNHAPPY FLOW
  @Regression @UnhappyFlow
  Scenario: Password reset request with unregistered email
    Given the user is on the Partner Portal Sign In page
    When the user clicks on the "Forgot password" hyperlink
    And the user inputs an email address that is NOT registered in the system
    And the user solves the CAPTCHA
    And the user clicks "Send"
    Then no password reset email should be sent
    And the system should display an appropriate message or generic confirmation to avoid user enumeration
  
  @Regression @UnhappyFlow
  Scenario: Password reset request with invalid email format
    Given the user is on the Forgot Password request page
    When the user inputs an invalid email format such as "notanemail"
    And the user solves the CAPTCHA
    And the user clicks "Send"
    Then the system should display an email format validation error
    And no reset email should be sent

  @Regression @UnhappyFlow
  Scenario: Forgot Password page with an empty email field
    Given the user is on the Forgot Password request page
    When the user leaves the email field empty
    And the user clicks "Send" without solving CAPTCHA
    Then the system should prevent form submission
    And a field validation error should be displayed

  @Regression @UnhappyFlow
  Scenario: New password does not meet minimum length requirement
    Given the user is on the Forgot Password page via a valid reset link
    When the user inputs a password shorter than 8 characters such as "Ab1!xyz"
    Then the password compliance meter should indicate the 8 character rule is not satisfied
    And the user should NOT be able to submit the form

  @Regression @UnhappyFlow
  Scenario: New password is missing uppercase letter
    Given the user is on the Forgot Password page via a valid reset link
    When the user inputs a password without uppercase letters such as "abc123!@#testing"
    Then the password compliance meter should indicate the upper/lowercase rule is not satisfied
    And the user should NOT be able to submit the form

  @Regression @UnhappyFlow
  Scenario: New password is missing lowercase letter
    Given the user is on the Forgot Password page via a valid reset link
    When the user inputs a password without lowercase letters such as "ABC123!@#TESTING"
    Then the password compliance meter should indicate the upper/lowercase rule is not satisfied
    And the user should NOT be able to submit the form

  @Regression @UnhappyFlow
  Scenario: New password is missing a digit
    Given the user is on the Forgot Password page via a valid reset link
    When the user inputs a password without digits such as "ABCdef!@#testing"
    Then the password compliance meter should indicate the digit requirement is not satisfied
    And the user should NOT be able to submit the form

  @Regression @UnhappyFlow
  Scenario: New password is missing a special character
    Given the user is on the Forgot Password page via a valid reset link
    When the user inputs a password without special characters such as "ABCdef123testing"
    Then the password compliance meter should indicate the special character requirement is not satisfied
    And the user should NOT be able to submit the form

  @Regression @UnhappyFlow
  Scenario: New password does not meet minimum letter count
    Given the user is on the Forgot Password page via a valid reset link
    When the user inputs a password with less than 2 letters such as "A1234567!@#"
    Then the password compliance meter should indicate the minimum letter count rule is not satisfied
    And the user should NOT be able to submit the form

  @Regression @UnhappyFlow
  Scenario: User cannot reuse one of the 3 most recent past passwords
    Given a user has recently used the passwords "ABC123!@#testing", "DEF456!@#quality", and "abc123!@#TESTING"
    When the user initiates the Forgot Password flow
    And the user inputs the previously used password "ABC123!@#testing"
    Then the system should reject the password
    And an error message should indicate the password matches a past password

  @Regression @UnhappyFlow
  Scenario: User cannot reuse any of the last 10 password changes
    Given a user has changed their password 10 times and the history contains "def456!@#QUALITY"
    When the user initiates the Forgot Password flow
    And the user inputs the password "def456!@#QUALITY" used within the last 10 changes
    Then the system should reject the password
    And an error message should indicate the password was recently used

  @Regression @UnhappyFlow
  Scenario: Confirm password field does not match the new password
    Given the user is on the Forgot Password page via a valid reset link
    When the user inputs a valid new password "ABC123!@#testing"
    And the user inputs a different password "DEF456!@#quality" in the confirm password field
    And the user clicks "Save"
    Then the system should display a password mismatch error
    And the password should NOT be changed

  @Regression @UnhappyFlow
  Scenario: User attempts to log in with old password after successful password reset
    Given a user has successfully reset their password to "ABC123!@#testing"
    When the user attempts to log in with their previous password
    Then the system should deny access
    And display an invalid credentials error

  # EDGE CASES
  @edgeCase
  Scenario: Forgot Password reset link expires before use
    Given a user has requested a password reset and received the link
    When the user waits for the reset link to expire
    And then clicks the expired reset link
    Then the system should display a link expiration error message
    And the user should NOT be able to reset the password with that link

  @edgeCase
  Scenario: Forgot Password reset link is used a second time after successful reset
    Given a user has successfully reset their password using the reset link
    When the user attempts to use the same reset link again
    Then the system should reject the request
    And display an error indicating the link has already been used or is no longer valid

  @edgeCase
  Scenario: User requests multiple password reset emails and uses only the latest link
    Given a user has requested password reset emails multiple times
    When the user clicks the reset link from the first email
    Then the link should be invalid or expired
    When the user clicks the reset link from the most recent email
    Then the user should be redirected to the Forgot Password page and able to reset their password

  @edgeCase
  Scenario: CAPTCHA is not solved before submitting the Forgot Password request
    Given the user is on the Forgot Password request page
    When the user inputs a valid registered email
    And the user clicks "Send" without solving the CAPTCHA
    Then the system should prevent form submission
    And display a CAPTCHA validation error

  @edgeCase
  Scenario: Password change is blocked within the last 10 change restriction
    Given a user has changed their password within the last 10 allowed change window
    When the user initiates the Forgot Password flow
    And inputs a new valid password
    Then the system should reject the password
    And display a message indicating the password cannot be changed within the last 10 changes
