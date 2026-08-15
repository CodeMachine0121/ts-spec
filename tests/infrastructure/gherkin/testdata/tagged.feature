@smoke
Feature: Tagged

  @wip
  Scenario: tags are ignored
    Given I call GET /health
    Then the status code should be 200
