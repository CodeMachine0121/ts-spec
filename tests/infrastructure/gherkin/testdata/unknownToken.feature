Feature: Unknown tokens

  Scenario: a token nobody defined
    Given I call GET /health
    Then the response fields should be
      | path  | value     |
      | email | @isEmail  |
