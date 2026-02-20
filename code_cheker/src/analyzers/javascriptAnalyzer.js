const BaseAnalyzer = require('./baseAnalyzer');
const { parse } = require('@babel/parser');
const traverse = require('@babel/traverse').default;

class JavaScriptAnalyzer extends BaseAnalyzer {
  constructor() {
    super('javascript');
    this.ast = null;
  }

  async parseCode(code) {
    try {
      this.ast = parse(code, {
        sourceType: 'module',
        allowImportExportEverywhere: true,
        allowReturnOutsideFunction: true,
        plugins: [
          'jsx',
          'typescript',
          'decorators-legacy',
          'classProperties',
          'objectRestSpread',
          'asyncGenerators',
          'functionBind',
          'exportDefaultFrom',
          'exportNamespaceFrom',
          'dynamicImport',
          'nullishCoalescingOperator',
          'optionalChaining'
        ]
      });
    } catch (error) {
      this.addIssue('error', `Syntax error: ${error.message}`, error.loc?.line, error.loc?.column, 'syntax-error');
      throw error;
    }
  }

  async analyzeStructure(code, options) {
    if (!this.ast) return;

    try {
      traverse(this.ast, {
        // Analyze function complexity
        FunctionDeclaration: (path) => {
          const complexity = this.calculateComplexity(path.node);
          if (complexity > 10) {
            this.addIssue('warning', 
              `Function '${path.node.id.name}' has high complexity (${complexity})`, 
              path.node.loc?.start.line, 
              null, 
              'complex-function',
              'Consider breaking this function into smaller functions'
            );
          }
        },

        // Analyze variable declarations
        VariableDeclarator: (path) => {
          if (path.node.id.type === 'Identifier' && path.node.init === null) {
            this.addIssue('info', 
              `Variable '${path.node.id.name}' is declared but never initialized`, 
              path.node.loc?.start.line, 
              null, 
              'uninitialized-variable'
            );
          }
        },

        // Analyze console statements
        CallExpression: (path) => {
          if (path.node.callee.type === 'MemberExpression' &&
              path.node.callee.object.name === 'console') {
            this.addIssue('info', 
              `Console statement found: ${path.node.callee.property.name}`, 
              path.node.loc?.start.line, 
              null, 
              'console-statement',
              'Remove console statements in production code'
            );
          }
        },

        // Analyze unused variables
        VariableDeclarator: (path) => {
          if (path.node.id.type === 'Identifier') {
            const binding = path.scope.getBinding(path.node.id.name);
            if (binding && !binding.referenced) {
              this.addIssue('warning', 
                `Variable '${path.node.id.name}' is declared but never used`, 
                path.node.loc?.start.line, 
                null, 
                'unused-variable',
                'Remove unused variables or use them'
              );
            }
          }
        }
      });
    } catch (error) {
      console.error('Error in analyzeStructure:', error);
      // Continue with other analyses
    }
  }

  async analyzeSecurity(code, options) {
    if (!this.ast) return;

    try {
      traverse(this.ast, {
        // Check for eval usage
        CallExpression: (path) => {
          if (path.node.callee.name === 'eval') {
            this.addIssue('error', 
              'Use of eval() function detected - potential security risk', 
              path.node.loc?.start.line, 
              null, 
              'security-eval',
              'Avoid using eval() as it can execute arbitrary code'
            );
          }
        },

        // Check for innerHTML usage
        AssignmentExpression: (path) => {
          if (path.node.left.type === 'MemberExpression' &&
              path.node.left.property.name === 'innerHTML') {
            this.addIssue('warning', 
              'Direct innerHTML assignment detected - potential XSS vulnerability', 
              path.node.loc?.start.line, 
              null, 
              'security-innerhtml',
              'Use textContent or sanitize HTML before assignment'
            );
          }
        },

        // Check for document.write
        CallExpression: (path) => {
          if (path.node.callee.type === 'MemberExpression' &&
              path.node.callee.object.name === 'document' &&
              path.node.callee.property.name === 'write') {
            this.addIssue('error', 
              'Use of document.write() detected - security risk', 
              path.node.loc?.start.line, 
              null, 
              'security-document-write',
              'Avoid using document.write() as it can be exploited for XSS'
            );
          }
        },

        // Check for hardcoded secrets
        StringLiteral: (path) => {
          const value = path.node.value;
          if (this.looksLikeSecret(value)) {
            this.addIssue('error', 
              'Potential hardcoded secret detected', 
              path.node.loc?.start.line, 
              null, 
              'security-hardcoded-secret',
              'Store secrets in environment variables or secure configuration'
            );
          }
        }
      });
    } catch (error) {
      console.error('Error in analyzeSecurity:', error);
      // Continue with other analyses
    }
  }

  async analyzePerformance(code, options) {
    if (!this.ast) return;

    try {
      traverse(this.ast, {
        // Check for loops with DOM queries
        ForStatement: (path) => {
          const hasDOMQuery = this.checkForDOMQuery(path.node.body);
          if (hasDOMQuery) {
            this.addIssue('warning', 
              'DOM query inside loop detected - performance issue', 
              path.node.loc?.start.line, 
              null, 
              'performance-dom-in-loop',
              'Cache DOM queries outside loops'
            );
          }
        },

        // Check for synchronous operations
        CallExpression: (path) => {
          if (this.isSynchronousOperation(path.node)) {
            this.addIssue('info', 
              'Synchronous operation detected - consider async alternative', 
              path.node.loc?.start.line, 
              null, 
              'performance-sync-operation',
              'Use asynchronous alternatives when available'
            );
          }
        }
      });
    } catch (error) {
      console.error('Error in analyzePerformance:', error);
      // Continue with other analyses
    }
  }

  async analyzeQuality(code, options) {
    // Check code length
    const lines = code.split('\n');
    if (lines.length > 500) {
      this.addIssue('warning', 
        `File is very long (${lines.length} lines)`, 
        null, 
        null, 
        'quality-long-file',
        'Consider splitting into smaller files'
      );
    }

    // Check line length
    lines.forEach((line, index) => {
      if (line.length > 120) {
        this.addIssue('info', 
          `Line ${index + 1} is too long (${line.length} characters)`, 
          index + 1, 
          null, 
          'quality-long-line',
          'Keep lines under 120 characters for better readability'
        );
      }
    });

    // Check for TODO comments
    const todoRegex = /\/\/\s*TODO|\/\*\s*TODO|\*\s*TODO/i;
    lines.forEach((line, index) => {
      if (todoRegex.test(line)) {
        this.addIssue('info', 
          `TODO comment found`, 
          index + 1, 
          null, 
          'quality-todo',
          'Address TODO items or convert to proper documentation'
        );
      }
    });
  }

  calculateComplexity(node) {
    let complexity = 1; // Base complexity

    // Add complexity for control structures
    const complexityNodes = [
      'IfStatement',
      'WhileStatement',
      'ForStatement',
      'ForInStatement',
      'ForOfStatement',
      'SwitchStatement',
      'CatchClause',
      'ConditionalExpression',
      'LogicalExpression'
    ];

    // Simple traversal without scope
    const checkComplexity = (n) => {
      if (complexityNodes.includes(n.type)) {
        complexity++;
      }
      
      // Recursively check child nodes
      for (const key in n) {
        if (key === 'type' || key === 'loc') continue;
        
        const child = n[key];
        if (Array.isArray(child)) {
          child.forEach(c => {
            if (c && typeof c === 'object' && c.type) {
              checkComplexity(c);
            }
          });
        } else if (child && typeof child === 'object' && child.type) {
          checkComplexity(child);
        }
      }
    };

    checkComplexity(node);
    return complexity;
  }

  checkForDOMQuery(node) {
    let hasDOMQuery = false;
    
    // Simple traversal without scope
    const checkDOM = (n) => {
      if (n.type === 'CallExpression' && this.isDOMQuery(n)) {
        hasDOMQuery = true;
      }
      
      // Recursively check child nodes
      for (const key in n) {
        if (key === 'type' || key === 'loc') continue;
        
        const child = n[key];
        if (Array.isArray(child)) {
          child.forEach(c => {
            if (c && typeof c === 'object' && c.type) {
              checkDOM(c);
            }
          });
        } else if (child && typeof child === 'object' && child.type) {
          checkDOM(child);
        }
      }
    };

    checkDOM(node);
    return hasDOMQuery;
  }

  isDOMQuery(node) {
    if (node.callee.type === 'MemberExpression') {
      const object = node.callee.object;
      const property = node.callee.property;
      
      return (object.name === 'document' && 
              ['getElementById', 'querySelector', 'querySelectorAll', 'getElementsByClassName', 'getElementsByTagName'].includes(property.name)) ||
             (object.name === '$' && property.name === 'ajax');
    }
    
    return false;
  }

  isSynchronousOperation(node) {
    if (node.callee.type === 'MemberExpression') {
      const object = node.callee.object;
      const property = node.callee.property;
      
      return (object.name === 'fs' && 
              ['readFileSync', 'writeFileSync', 'appendFileSync'].includes(property.name));
    }
    
    return false;
  }

  looksLikeSecret(str) {
    if (!str || str.length < 10) return false;
    
    const secretPatterns = [
      /^[A-Za-z0-9+/]{40,}={0,2}$/, // Base64 encoded
      /^[a-f0-9]{32,}$/i, // Hex strings
      /sk_[a-zA-Z0-9]{24,}/, // Stripe keys
      /AIza[0-9A-Za-z_-]{35}/, // Google API keys
      /ghp_[a-zA-Z0-9]{36}/, // GitHub personal access tokens
      /xoxb-[0-9]{10}-[0-9]{10}-[a-zA-Z0-9]{24}/ // Slack bot tokens
    ];

    return secretPatterns.some(pattern => pattern.test(str));
  }
}

module.exports = JavaScriptAnalyzer;
