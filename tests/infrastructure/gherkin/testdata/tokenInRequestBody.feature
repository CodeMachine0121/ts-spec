Feature: Tokens in a request body

  Scenario: an assertion token where a value belongs
    Given I call POST /api/users
    When the request body is
      | field | value   |
      | name  | @exists |
    Then the status code should be 201
