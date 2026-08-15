Feature: Unknown sentences

  Scenario: a sentence nobody defined
    Given I call GET /health
    When the request payload is
      | field | value |
      | a     | b     |
    Then the status code should be 200
