Feature: Student records

  The basic record of every student in the class, and what happens to the class
  statistics as that record changes.

  These scenarios run in file order: one student is admitted, corrected, and
  then removed, so the class ends with the same ten records it started with.
  Ids are never reused, though, so the admitted student is id 11 only on a
  freshly started server. Start the server fresh for every run.

  Scenario: list the whole class
    Given I call GET /students
    Then the status code should be 200
    And the response fields should be
      | path                  | value          |
      | count                 | 10             |
      | students              | @isArray       |
      | students              | @length(10)    |
      | students[0].id        | 1              |
      | students[0].name      | Amelia Chen    |
      | students[0].className | Year 3 Class A |
      | students[0].score     | 92             |
      | students[9].name      | Jason Liu      |
      | students[9].score     | 78             |

  Scenario: fetch a single student by id
    Given I call GET /students/{studentId}
    When the path parameters are
      | name      | value |
      | studentId | 3     |
    Then the status code should be 200
    And the response fields should be
      | path      | value          |
      | id        | 3              |
      | name      | Chloe Lin      |
      | className | Year 3 Class A |
      | score     | 85             |

  Scenario: admit a new student to the class
    Given I call POST /students
    When the request body is
      | field     | value          |
      | name      | Kevin Su       |
      | className | Year 3 Class A |
      | score     | 90             |
    Then the status code should be 201
    And the response fields should be
      | path      | value          |
      | id        | 11             |
      | name      | Kevin Su       |
      | className | Year 3 Class A |
      | score     | 90             |

  Scenario: correct a student's score by replacing the whole record
    Given I call PUT /students/{studentId}
    When the path parameters are
      | name      | value |
      | studentId | 11    |
    And the request body is
      | field     | value          |
      | name      | Kevin Su       |
      | className | Year 3 Class A |
      | score     | 100            |
    Then the status code should be 200
    And the response fields should be
      | path      | value          |
      | id        | 11             |
      | name      | Kevin Su       |
      | className | Year 3 Class A |
      | score     | 100            |

  Scenario: describe the class as it stands right now, not as it was seeded
    Given I call GET /statistics/average
    Then the status code should be 200
    And the response fields should be
      | path       | value |
      | value      | 80.91 |
      | sampleSize | 11    |

  Scenario: remove a student from the class
    Given I call DELETE /students/{studentId}
    When the path parameters are
      | name      | value |
      | studentId | 11    |
    Then the status code should be 200
    And the response fields should be
      | path          | value    |
      | deleted       | true     |
      | student.id    | 11       |
      | student.name  | Kevin Su |
      | student.score | 100      |

  Scenario: leave the class as the seed described it
    Given I call GET /students
    Then the status code should be 200
    And the response fields should be
      | path         | value       |
      | count        | 10          |
      | students     | @length(10) |
      | students[10] | @absent     |
