Feature: Wrong table headings

  Scenario: the headings are not the ones fixed by the specification
    Given I call POST /api/users
    When the request body is
      | key  | value |
      | name | James |
    Then the status code should be 201
