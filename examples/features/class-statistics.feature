Feature: Class grade statistics

  Four measures describe the class as a whole, one endpoint each. Every answer
  carries the measure's name, the method used to compute it, and how many scores
  it was computed from, so a caller never has to guess which definition was
  applied.

  The numbers below are the ten seeded scores: 58 66 72 74 78 81 85 88 92 96.

  Scenario: report the average score of the class
    Given I call GET /statistics/average
    Then the status code should be 200
    And the response fields should be
      | path       | value          |
      | metric     | average        |
      | method     | arithmeticMean |
      | value      | 79             |
      | sampleSize | 10             |
      | error      | @absent        |

  Scenario: report the standard deviation across the class
    Given I call GET /statistics/standard-deviation
    Then the status code should be 200
    And the response fields should be
      | path       | value             |
      | metric     | standardDeviation |
      | method     | population        |
      | value      | 11.24             |
      | sampleSize | 10                |

  Scenario: report the median score of the class
    Given I call GET /statistics/median
    Then the status code should be 200
    And the response fields should be
      | path       | value       |
      | metric     | median      |
      | method     | middleValue |
      | value      | 79.5        |
      | sampleSize | 10          |

  Scenario: report the ninety-fifth percentile of the class
    Given I call GET /statistics/p95
    Then the status code should be 200
    And the response fields should be
      | path       | value               |
      | metric     | p95                 |
      | method     | linearInterpolation |
      | value      | 94.2                |
      | sampleSize | 10                  |

  Scenario: answer every statistic in the same reporting shape
    Given I call GET /statistics/median
    Then the status code should be 200
    And the response fields should be
      | path       | value     |
      | metric     | @isString |
      | method     | @isString |
      | value      | @isNumber |
      | sampleSize | @isNumber |
