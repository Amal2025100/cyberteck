const BaseAnalyzer = require('./baseAnalyzer');

class CSharpAnalyzer extends BaseAnalyzer {
  constructor() {
    super('csharp');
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
    let hasUsing = false;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      if (line.startsWith('using ')) {
        hasUsing = true;
      }
      
      if (line.includes('public ') && line.includes('(') && !line.includes('{')) {
        // Method declaration without body - might be interface
      }
    }
    
    if (!hasUsing && code.length > 0) {
      this.addIssue('info', 
        'Missing using statements', 
        1, 
        null, 
        'missing-using',
        'Add necessary using statements'
      );
    }
  }

  async analyzeStructure(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      if (line.includes('public class ')) {
        this.analyzeClass(line, i + 1);
      }
      
      if (line.includes('public ') && line.includes('(')) {
        this.analyzeMethod(line, i + 1);
      }
      
      if (line.includes('Console.Write') || line.includes('Console.WriteLine')) {
        this.addIssue('info', 
          'Console output statement found', 
          i + 1, 
          null, 
          'console-statement',
          'Use proper logging framework instead of Console'
        );
      }
    }
  }

  analyzeClass(line, lineNumber) {
    const match = line.match(/public\s+class\s+(\w+)/);
    if (!match) return;
    
    const className = match[1];
    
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

  analyzeMethod(line, lineNumber) {
    const match = line.match(/public\s+(?:static\s+)?(?:\w+\s+)?(\w+)\s*\((.*)\)/);
    if (!match) return;
    
    const methodName = match[1];
    const params = match[2];
    
    if (!/^[A-Z][a-zA-Z0-9]*$/.test(methodName)) {
      this.addIssue('warning', 
        `Method name '${methodName}' should follow PascalCase convention`, 
        lineNumber, 
        null, 
        'naming-convention',
        'Use PascalCase for public method names'
      );
    }
    
    const paramCount = params ? params.split(',').filter(p => p.trim()).length : 0;
    if (paramCount > 5) {
      this.addIssue('warning', 
        `Method '${methodName}' has too many parameters (${paramCount})`, 
        lineNumber, 
        null, 
        'too-many-parameters',
        'Consider using a parameter object'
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
          'Store secrets in configuration files'
        );
      }
      
      if (line.includes('Process.Start(') || line.includes('ShellExecute(')) {
        this.addIssue('error', 
          'Process execution detected', 
          i + 1, 
          null, 
          'security-process-execution',
          'Avoid executing processes with user input'
        );
      }
      
      if (line.includes('SqlCommand') && line.includes('+')) {
        this.addIssue('error', 
          'Potential SQL injection vulnerability', 
          i + 1, 
          null, 
          'security-sql-injection',
          'Use parameterized queries'
        );
      }
      
      if (line.includes('Assembly.Load(') || line.includes('Type.GetType(')) {
        this.addIssue('warning', 
          'Dynamic assembly loading detected', 
          i + 1, 
          null, 
          'security-dynamic-loading',
          'Avoid dynamic loading with user input'
        );
      }
    }
  }

  async analyzePerformance(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      if (line.includes('string ') && line.includes('+')) {
        this.addIssue('info', 
          'String concatenation detected', 
          i + 1, 
          null, 
          'performance-string-concatenation',
          'Use StringBuilder for better performance'
        );
      }
      
      if (line.includes('new ') && line.includes('for ')) {
        this.addIssue('info', 
          'Object creation in loop detected', 
          i + 1, 
          null, 
          'performance-object-creation',
          'Consider object pooling or reuse'
        );
      }
      
      if (line.includes('List<T>') && line.Contains('for ')) {
        this.addIssue('info', 
          'List operations in loop detected', 
          i + 1, 
          null, 
          'performance-list-operations',
          'Consider using more efficient data structures'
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
    
    // Check for null checks
    let hasNullChecks = false;
    for (let i = 0; i < this.lines.length; i++) {
      if (this.lines[i].includes('== null') || this.lines[i].includes('!= null')) {
        hasNullChecks = true;
        break;
      }
    }
    
    if (!hasNullChecks && this.lines.some(line => line.includes('.'))) {
      this.addIssue('warning', 
        'Missing null checks', 
        null, 
        null, 
        'quality-missing-null-checks',
        'Add proper null checks for object references'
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

module.exports = CSharpAnalyzer;
