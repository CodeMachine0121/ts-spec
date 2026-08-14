Feature: Service health

  The smoke check that tells a caller the student grade API is up before any
  other specification is worth running.

  Scenario: report that the service is up
    Given I call GET /health
    Then the status code should be 200
    And the response fields should be
      | path   | value |
      | status | ok    |
