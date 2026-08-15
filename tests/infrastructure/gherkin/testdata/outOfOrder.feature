Feature: Steps out of order

  Scenario: a when after a then
    Given I call POST /api/users
    Then the status code should be 201
    When the request body is
      | field | value |
      | name  | James |
