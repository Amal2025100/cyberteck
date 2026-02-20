const BaseAnalyzer = require('./baseAnalyzer');

class PythonAnalyzer extends BaseAnalyzer {
  constructor() {
    super('python');
    this.lines = [];
  }

  async parseCode(code) {
    this.lines = code.split('\n');
    
    // Basic syntax checking
    try {
      this.checkBasicSyntax(code);
    } catch (error) {
      this.addIssue('error', `Syntax error: ${error.message}`, error.line, null, 'syntax-error');
      throw error;
    }
  }

  checkBasicSyntax(code) {
    const lines = code.split('\n');
    let indentStack = [0];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();
      
      if (trimmed === '') continue;
      
      const indent = line.length - line.trimStart().length;
      
      // Check for inconsistent indentation
      if (indent % 4 !== 0 && trimmed !== '') {
        throw new Error(`Inconsistent indentation at line ${i + 1}. Use 4 spaces for indentation.`);
      }
      
      // Check for tab/space mixing
      if (line.includes('\t') && line.includes(' ')) {
        throw new Error(`Mixed tabs and spaces at line ${i + 1}`);
      }
      
      // Update indent stack
      if (indent > indentStack[indentStack.length - 1]) {
        indentStack.push(indent);
      } else if (indent < indentStack[indentStack.length - 1]) {
        while (indentStack.length > 1 && indent < indentStack[indentStack.length - 1]) {
          indentStack.pop();
        }
      }
    }
  }

  async analyzeStructure(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      // Analyze function definitions
      if (line.startsWith('def ')) {
        this.analyzeFunction(line, i + 1);
      }
      
      // Analyze class definitions
      if (line.startsWith('class ')) {
        this.analyzeClass(line, i + 1);
      }
      
      // Analyze imports
      if (line.startsWith('import ') || line.startsWith('from ')) {
        this.analyzeImport(line, i + 1);
      }
      
      // Check for print statements
      if (line.startsWith('print(')) {
        this.addIssue('info', 
          'Print statement found', 
          i + 1, 
          null, 
          'print-statement',
          'Use logging instead of print statements in production code'
        );
      }
    }
  }

  analyzeFunction(line, lineNumber) {
    const match = line.match(/def\s+(\w+)\s*\((.*)\):/);
    if (!match) return;
    
    const functionName = match[1];
    const params = match[2];
    
    // Check function naming
    if (!/^[a-z_][a-z0-9_]*$/.test(functionName)) {
      this.addIssue('warning', 
        `Function name '${functionName}' should follow snake_case convention`, 
        lineNumber, 
        null, 
        'naming-convention',
        'Use snake_case for function names'
      );
    }
    
    // Check parameter count
    const paramCount = params ? params.split(',').filter(p => p.trim()).length : 0;
    if (paramCount > 5) {
      this.addIssue('warning', 
        `Function '${functionName}' has too many parameters (${paramCount})`, 
        lineNumber, 
        null, 
        'too-many-parameters',
        'Consider using a configuration object or reducing parameters'
      );
    }
  }

  analyzeClass(line, lineNumber) {
    const match = line.match(/class\s+(\w+)(?:\((.*)\))?:/);
    if (!match) return;
    
    const className = match[1];
    
    // Check class naming
    if (!/^[A-Z][a-zA-Z0-9]*$/.test(className)) {
      this.addIssue('warning', 
        `Class name '${className}' should follow PascalCase convention`, 
        lineNumber, 
        null, 
        'naming-convention',
        'Use PascalCase for class names'
      );
    }
  }

  analyzeImport(line, lineNumber) {
    // Check for wildcard imports
    if (line.includes('import *')) {
      this.addIssue('warning', 
        'Wildcard import detected', 
        lineNumber, 
        null, 
        'wildcard-import',
        'Avoid wildcard imports, import specific modules instead'
      );
    }
    
    // Check for unused imports (basic check)
    if (line.startsWith('from ')) {
      const match = line.match(/from\s+\w+\s+import\s+(.+)/);
      if (match) {
        const imports = match[1].split(',').map(imp => imp.trim().split(' as ')[0]);
        // This is a basic check - a more sophisticated analysis would track usage
        if (imports.length > 10) {
          this.addIssue('info', 
            `Many imports from single module (${imports.length})`, 
            lineNumber, 
            null, 
            'many-imports',
            'Consider if all imports are necessary'
          );
        }
      }
    }
  }

  async analyzeSecurity(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      // Check for eval usage
      if (line.includes('eval(')) {
        this.addIssue('error', 
          'Use of eval() function detected - potential security risk', 
          i + 1, 
          null, 
          'security-eval',
          'Avoid using eval() as it can execute arbitrary code'
        );
      }
      
      // Check for exec usage
      if (line.includes('exec(')) {
        this.addIssue('error', 
          'Use of exec() function detected - potential security risk', 
          i + 1, 
          null, 
          'security-exec',
          'Avoid using exec() as it can execute arbitrary code'
        );
      }
      
      // Check for shell commands
      if (line.includes('os.system(') || line.includes('subprocess.call(')) {
        this.addIssue('warning', 
          'Shell command execution detected - potential security risk', 
          i + 1, 
          null, 
          'security-shell-command',
          'Validate and sanitize shell command inputs'
        );
      }
      
      // Check for hardcoded passwords
      if (this.looksLikeSecret(line)) {
        this.addIssue('error', 
          'Potential hardcoded secret detected', 
          i + 1, 
          null, 
          'security-hardcoded-secret',
          'Store secrets in environment variables or secure configuration'
        );
      }
      
      // Check for SQL injection vulnerabilities
      if (line.includes('.execute(') && line.includes('%') && line.includes('SELECT')) {
        this.addIssue('error', 
          'Potential SQL injection vulnerability detected', 
          i + 1, 
          null, 
          'security-sql-injection',
          'Use parameterized queries instead of string formatting'
        );
      }
      
      // Check for pickle usage (security risk)
      if (line.includes('pickle.load(') || line.includes('pickle.loads(')) {
        this.addIssue('warning', 
          'Pickle usage detected - potential security risk', 
          i + 1, 
          null, 
          'security-pickle',
          'Pickle can execute arbitrary code, consider using JSON or safer alternatives'
        );
      }
    }
  }

  async analyzePerformance(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      // Check for inefficient string concatenation in loops
      if (line.includes('for ') && line.includes('+=')) {
        this.addIssue('info', 
          'String concatenation in loop detected - potential performance issue', 
          i + 1, 
          null, 
          'performance-string-concatenation',
          'Use list comprehension or join() for better performance'
        );
      }
      
      // Check for global variable lookups
      if (line.includes('len(') || line.includes('range(')) {
        this.addIssue('info', 
          'Global function call detected', 
          i + 1, 
          null, 
          'performance-global-lookup',
          'Consider assigning to local variable for better performance'
        );
      }
      
      // Check for nested loops
      if (line.includes('for ') && i > 0) {
        // Look back for another for loop
        for (let j = i - 1; j >= Math.max(0, i - 10); j--) {
          if (this.lines[j].trim().includes('for ')) {
            this.addIssue('warning', 
              'Nested loop detected - potential performance issue', 
              i + 1, 
              null, 
              'performance-nested-loop',
              'Consider algorithm optimization or using built-in functions'
            );
            break;
          }
        }
      }
    }
  }

  async analyzeQuality(code, options) {
    // Check file length
    if (this.lines.length > 300) {
      this.addIssue('warning', 
        `File is very long (${this.lines.length} lines)`, 
        null, 
        null, 
        'quality-long-file',
        'Consider splitting into smaller modules'
      );
    }
    
    // Check line length
    for (let i = 0; i < this.lines.length; i++) {
      if (this.lines[i].length > 88) { // PEP 8 recommendation
        this.addIssue('info', 
          `Line ${i + 1} is too long (${this.lines[i].length} characters)`, 
          i + 1, 
          null, 
          'quality-long-line',
          'Keep lines under 88 characters (PEP 8 recommendation)'
        );
      }
    }
    
    // Check for TODO comments
    for (let i = 0; i < this.lines.length; i++) {
      if (this.lines[i].toLowerCase().includes('# todo')) {
        this.addIssue('info', 
          'TODO comment found', 
          i + 1, 
          null, 
          'quality-todo',
          'Address TODO items or convert to proper documentation'
        );
      }
    }
    
    // Check for missing docstrings
    let hasDocstring = false;
    for (let i = 0; i < Math.min(10, this.lines.length); i++) {
      const line = this.lines[i].trim();
      if (line.startsWith('"""') || line.startsWith("'''")) {
        hasDocstring = true;
        break;
      }
    }
    
    if (!hasDocstring && this.lines.length > 10) {
      this.addIssue('info', 
        'Module missing docstring', 
        1, 
        null, 
        'quality-missing-docstring',
        'Add module docstring following PEP 257'
      );
    }
  }

  looksLikeSecret(str) {
    if (!str || str.length < 10) return false;
    
    const secretPatterns = [
      /password\s*=\s*['"][^'"]{8,}['"]/, // password assignments
      /secret\s*=\s*['"][^'"]{8+}['"]/, // secret assignments
      /api_key\s*=\s*['"][^'"]{16+}['"]/, // API keys
      /token\s*=\s*['"][^'"]{16+}['"]/, // tokens
      /^[A-Za-z0-9+/]{40,}={0,2}$/, // Base64 encoded
      /^[a-f0-9]{32,}$/i, // Hex strings
      /sk_[a-zA-Z0-9]{24,}/, // Stripe keys
      /AIza[0-9A-Za-z_-]{35}/ // Google API keys
    ];

    return secretPatterns.some(pattern => pattern.test(str));
  }
}

module.exports = PythonAnalyzer;
