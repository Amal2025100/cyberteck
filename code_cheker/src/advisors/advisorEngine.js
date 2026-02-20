class AdvisorEngine {
  constructor() {
    this.rules = this.initializeRules();
    this.bestPractices = this.initializeBestPractices();
    this.recommendations = new Map();
  }

  initializeRules() {
    return {
      // Security rules
      security: {
        highRisk: {
          sqlInjection: {
            pattern: /execute\s*\(\s*['"`][^'"`]*['"`]\s*\+/g,
            recommendation: 'Use parameterized queries or prepared statements',
            priority: 'critical',
            category: 'security'
          },
          xss: {
            pattern: /innerHTML\s*=\s*['"`][^'"`]*['"`]/g,
            recommendation: 'Use textContent or sanitize HTML before assignment',
            priority: 'high',
            category: 'security'
          },
          evalUsage: {
            pattern: /eval\s*\(/g,
            recommendation: 'Avoid eval() function, use safer alternatives',
            priority: 'critical',
            category: 'security'
          }
        },
        mediumRisk: {
          hardcodedSecrets: {
            pattern: /password\s*=\s*['"`][^'"`]{4,}['"`]/gi,
            recommendation: 'Store credentials in environment variables or secure vault',
            priority: 'high',
            category: 'security'
          },
          weakCrypto: {
            pattern: /md5\s*\(/g,
            recommendation: 'Use SHA-256 or stronger cryptographic algorithms',
            priority: 'medium',
            category: 'security'
          }
        }
      },

      // Performance rules
      performance: {
        optimization: {
          domInLoop: {
            pattern: /for.*document\.(getElementById|querySelector)/g,
            recommendation: 'Cache DOM queries outside loops for better performance',
            priority: 'medium',
            category: 'performance'
          },
          syncOperations: {
            pattern: /(readFileSync|writeFileSync)\s*\(/g,
            recommendation: 'Use asynchronous operations for better performance',
            priority: 'medium',
            category: 'performance'
          },
          stringConcatenation: {
            pattern: /\+\s*['"`][^'"`]*['"`]/g,
            recommendation: 'Use template literals or array.join() for string concatenation',
            priority: 'low',
            category: 'performance'
          }
        }
      },

      // Code quality rules
      quality: {
        maintainability: {
          longFunction: {
            condition: (lines) => lines > 50,
            recommendation: 'Break large functions into smaller, more focused functions',
            priority: 'medium',
            category: 'quality'
          },
          deepNesting: {
            condition: (depth) => depth > 4,
            recommendation: 'Reduce nesting level using early returns or extract methods',
            priority: 'medium',
            category: 'quality'
          },
          magicNumbers: {
            pattern: /\b(?!1|0|2|10|100)\d{2,}\b/g,
            recommendation: 'Replace magic numbers with named constants',
            priority: 'low',
            category: 'quality'
          }
        },
        readability: {
          longLine: {
            condition: (length) => length > 120,
            recommendation: 'Keep lines under 120 characters for better readability',
            priority: 'low',
            category: 'quality'
          },
          inconsistentNaming: {
            pattern: /[A-Z][a-zA-Z]*_[a-zA-Z_]+/g,
            recommendation: 'Follow consistent naming conventions (camelCase or snake_case)',
            priority: 'low',
            category: 'quality'
          }
        }
      },

      // Architecture rules
      architecture: {
        design: {
          godObject: {
            condition: (methods, lines) => methods > 20 && lines > 500,
            recommendation: 'Consider breaking down large classes into smaller, focused classes',
            priority: 'medium',
            category: 'architecture'
          },
          tightCoupling: {
            pattern: /new\s+\w+\(\)/g,
            recommendation: 'Use dependency injection to reduce coupling',
            priority: 'low',
            category: 'architecture'
          }
        }
      }
    };
  }

  initializeBestPractices() {
    return {
      javascript: {
        naming: {
          variables: 'camelCase',
          functions: 'camelCase',
          classes: 'PascalCase',
          constants: 'UPPER_SNAKE_CASE'
        },
        patterns: {
          preferConst: 'Use const for variables that won\'t be reassigned',
          arrowFunctions: 'Prefer arrow functions for callbacks',
          destructuring: 'Use destructuring for cleaner code',
          templateLiterals: 'Use template literals instead of string concatenation'
        },
        security: {
          inputValidation: 'Always validate and sanitize user input',
          contentSecurityPolicy: 'Implement Content Security Policy headers',
          https: 'Always use HTTPS in production'
        }
      },
      python: {
        naming: {
          variables: 'snake_case',
          functions: 'snake_case',
          classes: 'PascalCase',
          constants: 'UPPER_SNAKE_CASE'
        },
        patterns: {
          listComprehensions: 'Use list comprehensions for cleaner code',
          contextManagers: 'Use context managers (with statements) for resource management',
          typeHints: 'Add type hints for better code documentation'
        },
        security: {
          inputValidation: 'Always validate and sanitize user input',
          sqlInjection: 'Use parameterized queries to prevent SQL injection',
          pickleSafety: 'Avoid using pickle with untrusted data'
        }
      },
      general: {
        versionControl: {
          commits: 'Write clear, descriptive commit messages',
          branching: 'Use feature branches for new development',
          documentation: 'Keep documentation updated with code changes'
        },
        testing: {
          unitTests: 'Write unit tests for critical functionality',
          integrationTests: 'Add integration tests for component interactions',
          coverage: 'Maintain good test coverage (>80%)'
        },
        documentation: {
          codeComments: 'Add comments for complex logic',
          apiDocs: 'Document API endpoints and parameters',
          readme: 'Maintain comprehensive README files'
        }
      }
    };
  }

  generateRecommendations(analysisResult, language) {
    const recommendations = [];
    
    // Generate recommendations based on issues found
    if (analysisResult.issues) {
      for (const issue of analysisResult.issues) {
        const recommendation = this.generateIssueRecommendation(issue, language);
        if (recommendation) {
          recommendations.push(recommendation);
        }
      }
    }

    // Generate recommendations based on vulnerabilities
    if (analysisResult.security && analysisResult.security.vulnerabilities) {
      for (const vulnerability of analysisResult.security.vulnerabilities) {
        const recommendation = this.generateVulnerabilityRecommendation(vulnerability, language);
        if (recommendation) {
          recommendations.push(recommendation);
        }
      }
    }

    // Generate general best practice recommendations
    const generalRecommendations = this.generateGeneralRecommendations(analysisResult, language);
    recommendations.push(...generalRecommendations);

    // Prioritize and sort recommendations
    return this.prioritizeRecommendations(recommendations);
  }

  generateIssueRecommendation(issue, language) {
    const category = this.mapIssueToCategory(issue.rule);
    const ruleSet = this.rules[category];
    
    if (!ruleSet) return null;

    // Find matching rule
    for (const [subcategory, rules] of Object.entries(ruleSet)) {
      for (const [ruleName, rule] of Object.entries(rules)) {
        if (this.matchesRule(issue, rule)) {
          return {
            id: this.generateRecommendationId(),
            type: 'issue-based',
            category: rule.category || category,
            priority: rule.priority,
            title: this.generateTitle(issue, rule),
            description: rule.recommendation,
            codeExample: this.getCodeExample(ruleName, language),
            resources: this.getResources(ruleName, language),
            relatedIssue: issue.id,
            severity: issue.severity,
            line: issue.line,
            language
          };
        }
      }
    }

    return null;
  }

  generateVulnerabilityRecommendation(vulnerability, language) {
    return {
      id: this.generateRecommendationId(),
      type: 'security-based',
      category: 'security',
      priority: this.mapSeverityToPriority(vulnerability.severity),
      title: `Fix ${vulnerability.category} vulnerability`,
      description: vulnerability.recommendation,
      codeExample: this.getSecurityExample(vulnerability.category, language),
      resources: this.getSecurityResources(vulnerability.category),
      relatedVulnerability: vulnerability.id,
      severity: vulnerability.severity,
      cwe: vulnerability.cwe,
      language
    };
  }

  generateGeneralRecommendations(analysisResult, language) {
    const recommendations = [];
    const bestPractices = this.bestPractices[language] || this.bestPractices.general;

    // Code quality recommendations
    if (analysisResult.metrics) {
      if (analysisResult.metrics.linesOfCode > 500) {
        recommendations.push({
          id: this.generateRecommendationId(),
          type: 'general',
          category: 'quality',
          priority: 'medium',
          title: 'Consider file modularization',
          description: 'Large files can be hard to maintain. Consider splitting into smaller modules.',
          codeExample: this.getModularizationExample(language),
          resources: this.getModularizationResources()
        });
      }

      if (analysisResult.metrics.complexity > 10) {
        recommendations.push({
          id: this.generateRecommendationId(),
          type: 'general',
          category: 'quality',
          priority: 'medium',
          title: 'Reduce code complexity',
          description: 'High complexity makes code harder to understand and maintain.',
          codeExample: this.getComplexityExample(language),
          resources: this.getComplexityResources()
        });
      }
    }

    // Best practice recommendations
    recommendations.push(...this.getBestPracticeRecommendations(bestPractices, language));

    return recommendations;
  }

  getBestPracticeRecommendations(bestPractices, language) {
    const recommendations = [];

    // Naming convention recommendations
    if (bestPractices.naming) {
      recommendations.push({
        id: this.generateRecommendationId(),
        type: 'best-practice',
        category: 'style',
        priority: 'low',
        title: 'Follow naming conventions',
        description: `Use consistent naming conventions: ${JSON.stringify(bestPractices.naming)}`,
        codeExample: this.getNamingExample(bestPractices.naming, language),
        resources: this.getNamingResources(language)
      });
    }

    // Pattern recommendations
    if (bestPractices.patterns) {
      for (const [pattern, description] of Object.entries(bestPractices.patterns)) {
        recommendations.push({
          id: this.generateRecommendationId(),
          type: 'best-practice',
          category: 'pattern',
          priority: 'low',
          title: `Use ${pattern} pattern`,
          description: description,
          codeExample: this.getPatternExample(pattern, language),
          resources: this.getPatternResources(pattern, language)
        });
      }
    }

    return recommendations;
  }

  mapIssueToCategory(rule) {
    const categoryMap = {
      'security-eval': 'security',
      'security-innerhtml': 'security',
      'complex-function': 'quality',
      'performance-dom-in-loop': 'performance',
      'quality-long-file': 'quality',
      'naming-convention': 'quality'
    };

    return categoryMap[rule] || 'quality';
  }

  matchesRule(issue, rule) {
    if (rule.pattern && issue.message) {
      return rule.pattern.test(issue.message);
    }
    
    if (rule.condition && issue.rule) {
      return issue.rule.includes(rule.ruleName);
    }

    return false;
  }

  mapSeverityToPriority(severity) {
    const priorityMap = {
      'critical': 'critical',
      'high': 'high',
      'medium': 'medium',
      'low': 'low'
    };

    return priorityMap[severity] || 'medium';
  }

  generateTitle(issue, rule) {
    return `Fix ${issue.rule || 'code issue'}`;
  }

  generateRecommendationId() {
    return `REC_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  prioritizeRecommendations(recommendations) {
    const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    
    return recommendations.sort((a, b) => {
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });
  }

  getCodeExample(ruleName, language) {
    const examples = {
      sqlInjection: {
        javascript: `// Bad
const query = "SELECT * FROM users WHERE id = " + userId;

// Good
const query = "SELECT * FROM users WHERE id = ?";
db.query(query, [userId]);`,
        python: `# Bad
query = "SELECT * FROM users WHERE id = " + str(user_id)

# Good
query = "SELECT * FROM users WHERE id = %s"
cursor.execute(query, (user_id,))`
      },
      xss: {
        javascript: `// Bad
element.innerHTML = userInput;

// Good
element.textContent = userInput;`,
        python: `# Bad (with Jinja2 template)
{{ user_input|safe }}

# Good
{{ user_input|escape }}`
      }
    };

    return examples[ruleName]?.[language] || '// Example not available';
  }

  getSecurityExample(category, language) {
    return this.getCodeExample(category, language);
  }

  getResources(ruleName, language) {
    const resources = {
      sqlInjection: [
        { title: 'OWASP SQL Injection Prevention', url: 'https://owasp.org/www-community/attacks/SQL_Injection' },
        { title: 'Parameterized Queries Guide', url: 'https://docs.microsoft.com/en-us/azure/azure-sql/database/sql-injection-vulnerability' }
      ],
      xss: [
        { title: 'OWASP XSS Prevention', url: 'https://owasp.org/www-community/attacks/xss/' },
        { title: 'Content Security Policy', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP' }
      ]
    };

    return resources[ruleName] || [];
  }

  getSecurityResources(category) {
    return this.getResources(category, 'general');
  }

  getModularizationExample(language) {
    return `// Split large files into focused modules
// userController.js
export class UserController {
  // User-related logic
}

// userValidator.js
export class UserValidator {
  // Validation logic
}`;
  }

  getModularizationResources() {
    return [
      { title: 'JavaScript Module Pattern', url: 'https://addyosmani.com/resources/essentialjsdesignpatterns/book/#modulepatternjavascript' },
      { title: 'Python Module Guidelines', url: 'https://docs.python.org/3/tutorial/modules.html' }
    ];
  }

  getComplexityExample(language) {
    return `// Reduce complexity with early returns
function processUser(user) {
  if (!user) return null;
  if (!user.isActive) return null;
  if (!user.hasPermission) return null;
  
  return user.process();
}`;
  }

  getComplexityResources() {
    return [
      { title: 'Cyclomatic Complexity', url: 'https://en.wikipedia.org/wiki/Cyclomatic_complexity' },
      { title: 'Code Complexity Metrics', url: 'https://docs.sonarqube.org/latest/user-guide/metric-definitions/' }
    ];
  }

  getNamingExample(conventions, language) {
    return `// Follow naming conventions
const MAX_RETRIES = 3;  // UPPER_SNAKE_CASE for constants
const userName = 'john';  // camelCase for variables
function getUserData() {}  // camelCase for functions
class UserService {}  // PascalCase for classes`;
  }

  getNamingResources(language) {
    return [
      { title: 'JavaScript Naming Conventions', url: 'https://github.com/airbnb/javascript#naming' },
      { title: 'Python PEP 8', url: 'https://www.python.org/dev/peps/pep-0008/#naming-conventions' }
    ];
  }

  getPatternExample(pattern, language) {
    return `// Use ${pattern} for better code
// Example implementation`;
  }

  getPatternResources(pattern, language) {
    return [
      { title: `${pattern} Documentation`, url: 'https://developer.mozilla.org/en-US/' }
    ];
  }
}

module.exports = AdvisorEngine;
