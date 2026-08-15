Feature: Unsupported constructs

  Background:
    Given I call GET /health

  Scenario Outline: an outline
    Given I call GET /api/users/<id>
    Then the status code should be 200

    Examples:
      | id |
      | 1  |
