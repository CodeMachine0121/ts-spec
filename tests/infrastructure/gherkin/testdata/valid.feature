Feature: Users

  Scenario: create a user
    Given I call POST /api/users
    When the request body is
      | field           | value         |
      | name            | James         |
      | profile.age     | 30            |
      | profile.tags[0] | backend       |
      | reference       | "123"         |
      | active          | true          |
    Then the status code should be 201
    And the response fields should be
      | path      | value     |
      | data.name | James     |
      | data.id   | @exists   |
      | data.tags | @length(2) |

  Scenario: read a user
    Given I call GET /api/users/{userId}
    When the path parameters are
      | name   | value |
      | userId | 42    |
    And the query parameters are
      | name    | value  |
      | include | orders |
    Then the status code should be 200
