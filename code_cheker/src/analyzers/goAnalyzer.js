const BaseAnalyzer = require('./baseAnalyzer');

class GoAnalyzer extends BaseAnalyzer {
  constructor() {
    super('go');
    this.lines = [];
  }

  async parseCode(code) {
    this.lines = code.split('\n');
    
    try {
      this.checkBasicSyntax(code);
    } catch (error) {
      this.addIssue('error', `Syntax error: ${error.message}`, error.line, null, 'syntax-error');
      throw error;
    }
  }

  checkBasicSyntax(code) {
    const lines = code.split('\n');
    let hasPackage = false;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      if (line.startsWith('package ')) {
        hasPackage = true;
      }
      
      if (line.includes('func ') && !line.includes('{')) {
        throw new Error(`Function declaration missing body at line ${i + 1}`);
      }
    }
    
    if (!hasPackage && code.length > 0) {
      this.addIssue('warning', 
        'Missing package declaration', 
        1, 
        null, 
        'missing-package',
        'Add package declaration at the top of the file'
      );
    }
  }

  async analyzeStructure(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      if (line.startsWith('func ')) {
        this.analyzeFunction(line, i + 1);
      }
      
      if (line.startsWith('type ')) {
        this.analyzeType(line, i + 1);
      }
      
      if (line.includes('fmt.')) {
        this.addIssue('info', 
          'fmt package usage detected', 
          i + 1, 
          null, 
          'fmt-usage',
          'Use proper logging instead of fmt for production'
        );
      }
    }
  }

  analyzeFunction(line, lineNumber) {
    const match = line.match(/func\s+(?:\(\w+\)\s+)?(\w+)\s*\((.*)\)(?:\s*[^{]*)?/);
    if (!match) return;
    
    const functionName = match[2];
    const params = match[3];
    
    if (!/^[A-Z][a-zA-Z0-9]*$/.test(functionName)) {
      this.addIssue('warning', 
        `Function name '${functionName}' should follow PascalCase convention`, 
        lineNumber, 
        null, 
        'naming-convention',
        'Use PascalCase for exported function names'
      );
    }
    
    const paramCount = params ? params.split(',').filter(p => p.trim()).length : 0;
    if (paramCount > 5) {
      this.addIssue('warning', 
        `Function '${functionName}' has too many parameters (${paramCount})`, 
        lineNumber, 
        null, 
        'too-many-parameters',
        'Consider using a struct for parameters'
      );
    }
  }

  analyzeType(line, lineNumber) {
    const match = line.match(/type\s+(\w+)\s+(.+)/);
    if (!match) return;
    
    const typeName = match[1];
    
    if (!/^[A-Z][a-zA-Z0-9]*$/.test(typeName)) {
      this.addIssue('warning', 
        `Type name '${typeName}' should follow PascalCase convention`, 
        lineNumber, 
        null, 
        'naming-convention',
        'Use PascalCase for type names'
      );
    }
  }

  async analyzeSecurity(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      if (this.looksLikeSecret(line)) {
        this.addIssue('error', 
          'Potential hardcoded secret detected', 
          i + 1, 
          null, 
          'security-hardcoded-secret',
          'Store secrets in environment variables'
        );
      }
      
      if (line.includes('exec.Command(') || line.includes('os/exec')) {
        this.addIssue('error', 
          'Command execution detected', 
          i + 1, 
          null, 
          'security-command-execution',
          'Avoid executing commands with user input'
        );
      }
      
      if (line.includes('sql.Open(') || line.includes('db.Query(')) {
        this.addIssue('error', 
          'Potential SQL injection vulnerability', 
          i + 1, 
          null, 
          'security-sql-injection',
          'Use parameterized queries'
        );
      }
      
      if (line.includes('crypto/md5') || line.includes('crypto/sha1')) {
        this.addIssue('medium', 
          'Weak cryptographic algorithm detected', 
          i + 1, 
          null, 
          'security-weak-crypto',
          'Use SHA-256 or stronger algorithms'
        );
      }
    }
  }

  async analyzePerformance(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      if (line.includes('for ') && line.includes('range(') && line.includes('len(')) {
        this.addIssue('info', 
          'Inefficient loop pattern detected', 
          i + 1, 
          null, 
          'performance-loop-inefficiency',
          'Cache len result outside loop'
        );
      }
      
      if (line.includes('make(') && line.includes('new(')) {
        this.addIssue('info', 
          'Object creation in loop detected', 
          i + 1, 
          null, 
          'performance-object-creation',
          'Consider object pooling or reuse'
        );
      }
      
      if (line.includes('defer ') && line.includes('for ')) {
        this.addIssue('warning', 
          'Defer statement in loop detected', 
          i + 1, 
          null, 
          'performance-defer-loop',
          'Be careful with defer in loops'
        );
      }
    }
  }

  async analyzeQuality(code, options) {
    if (this.lines.length > 500) {
      this.addIssue('warning', 
        `File is very long (${this.lines.length} lines)`, 
        null, 
        null, 
        'quality-long-file',
        'Consider splitting into multiple files'
      );
    }
    
    for (let i = 0; i < this.lines.length; i++) {
      if (this.lines[i].length > 120) {
        this.addIssue('info', 
          `Line ${i + 1} is too long (${this.lines[i].length} characters)`, 
          i + 1, 
          null, 
          'quality-long-line',
          'Keep lines under 120 characters'
        );
      }
    }
    
    // Check for error handling
    let hasErrorHandling = false;
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      if (line.includes('if err != nil') || line.includes('err != nil')) {
        hasErrorHandling = true;
        break;
      }
    }
    
    if (!hasErrorHandling && this.lines.some(line => line.includes('func '))) {
      this.addIssue('warning', 
        'Missing error handling', 
        null, 
        null, 
        'quality-missing-error-handling',
        'Add proper error handling for function calls'
      );
    }
  }

  looksLikeSecret(str) {
    if (!str || str.length < 10) return false;
    
    const secretPatterns = [
      /password\s*=\s*["'][^"']{4,}["']/,
      /secret\s*=\s*["'][^"']{8,}["']/,
      /api_key\s*=\s*["'][^"']{16,}["']/,
      /token\s*=\s*["'][^"']{16,}["']/,
      /^[A-Za-z0-9+/]{40,}={0,2}$/,
      /^[a-f0-9]{32,}$/i,
      /sk_[a-zA-Z0-9]{24,}/,
      /AIza[0-9A-Za-z_-]{35}/
    ];

    return secretPatterns.some(pattern => pattern.test(str));
  }
}

module.exports = GoAnalyzer;
