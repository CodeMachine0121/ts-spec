Feature: Student record validation and errors

  What the API refuses, and what it says when it refuses. Every scenario here
  is rejected before anything is stored, so none of them changes the class.

  Scenario: reject a student with no name
    Given I call POST /students
    When the request body is
      | field     | value          |
      | className | Year 3 Class A |
      | score     | 90             |
    Then the status code should be 400
    And the response fields should be
      | path    | value                                                      |
      | error   | validationFailed                                           |
      | message | The student payload was rejected.                          |
      | details | @isArray                                                   |
      | details | @length(1)                                                 |
      | details | @contains(name is required and must be a non-empty string) |

  Scenario: reject a score outside zero to one hundred
    Given I call POST /students
    When the request body is
      | field     | value          |
      | name      | Kevin Su       |
      | className | Year 3 Class A |
      | score     | 150            |
    Then the status code should be 400
    And the response fields should be
      | path    | value                                      |
      | error   | validationFailed                           |
      | details | @length(1)                                 |
      | details | @contains(score must be between 0 and 100) |

  Scenario: reject a score sent as text rather than as a number
    Given I call POST /students
    When the request body is
      | field     | value          |
      | name      | Kevin Su       |
      | className | Year 3 Class A |
      | score     | "90"           |
    Then the status code should be 400
    And the response fields should be
      | path    | value                                             |
      | error   | validationFailed                                  |
      | details | @contains(score is required and must be a number) |

  Scenario: report every problem with a payload at once
    Given I call POST /students
    When the request body is
      | field | value |
      | score | 150   |
    Then the status code should be 400
    And the response fields should be
      | path    | value                                                           |
      | error   | validationFailed                                                |
      | details | @length(3)                                                      |
      | details | @contains(name is required and must be a non-empty string)      |
      | details | @contains(className is required and must be a non-empty string) |
      | details | @contains(score must be between 0 and 100)                      |

  Scenario: refuse to fetch a student who does not exist
    Given I call GET /students/{studentId}
    When the path parameters are
      | name      | value |
      | studentId | 999   |
    Then the status code should be 404
    And the response fields should be
      | path    | value                          |
      | error   | studentNotFound                |
      | message | No student exists with id 999. |

  Scenario: refuse an id that is not a positive integer
    Given I call GET /students/{studentId}
    When the path parameters are
      | name      | value |
      | studentId | abc   |
    Then the status code should be 400
    And the response fields should be
      | path    | value                                |
      | error   | invalidStudentId                     |
      | message | @contains(is not a valid student id) |

  Scenario: refuse to replace a student who does not exist
    Given I call PUT /students/{studentId}
    When the path parameters are
      | name      | value |
      | studentId | 999   |
    And the request body is
      | field     | value          |
      | name      | Kevin Su       |
      | className | Year 3 Class A |
      | score     | 90             |
    Then the status code should be 404
    And the response fields should be
      | path  | value           |
      | error | studentNotFound |

  Scenario: refuse to remove a student who does not exist
    Given I call DELETE /students/{studentId}
    When the path parameters are
      | name      | value |
      | studentId | 999   |
    Then the status code should be 404
    And the response fields should be
      | path    | value           |
      | error   | studentNotFound |
      | deleted | @absent         |

  Scenario: refuse a route the API does not serve
    Given I call GET /unknown-route
    Then the status code should be 404
    And the response fields should be
      | path    | value                                |
      | error   | routeNotFound                        |
      | message | No route matches GET /unknown-route. |

  Scenario: refuse a method the endpoint does not offer
    Given I call POST /statistics/median
    Then the status code should be 405
    And the response fields should be
      | path    | value                                      |
      | error   | methodNotAllowed                           |
      | message | POST is not allowed on /statistics/median. |
