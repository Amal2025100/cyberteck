const BaseAnalyzer = require('./baseAnalyzer');

class JavaAnalyzer extends BaseAnalyzer {
  constructor() {
    super('java');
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
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      if (line.includes('class ') && !line.includes('{')) {
        // This might be okay for interface or abstract class
      }
      
      if (line.includes('public ') && line.includes('(') && !line.includes('{')) {
        // Method declaration without body - might be interface
      }
    }
  }

  async analyzeStructure(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      if (line.startsWith('public class ')) {
        this.analyzeClass(line, i + 1);
      }
      
      if (line.includes('public ') && line.includes('(')) {
        this.analyzeMethod(line, i + 1);
      }
      
      if (line.startsWith('import ')) {
        this.analyzeImport(line, i + 1);
      }
      
      if (line.includes('System.out.print')) {
        this.addIssue('info', 
          'System.out.print statement found', 
          i + 1, 
          null, 
          'print-statement',
          'Use proper logging framework instead of System.out.print'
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
    
    if (!/^[a-z][a-zA-Z0-9]*$/.test(methodName)) {
      this.addIssue('warning', 
        `Method name '${methodName}' should follow camelCase convention`, 
        lineNumber, 
        null, 
        'naming-convention',
        'Use camelCase for method names'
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

  analyzeImport(line, lineNumber) {
    if (line.includes('*')) {
      this.addIssue('warning', 
        'Wildcard import detected', 
        lineNumber, 
        null, 
        'wildcard-import',
        'Import specific classes instead of using *'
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
      
      if (line.includes('Class.forName(') || line.includes('forName(')) {
        this.addIssue('warning', 
          'Dynamic class loading detected', 
          i + 1, 
          null, 
          'security-dynamic-loading',
          'Avoid dynamic class loading with user input'
        );
      }
      
      if (line.includes('Runtime.getRuntime().exec(')) {
        this.addIssue('error', 
          'Command execution detected', 
          i + 1, 
          null, 
          'security-command-execution',
          'Avoid executing system commands with user input'
        );
      }
    }
  }

  async analyzePerformance(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      if (line.includes('String ') && line.includes('+')) {
        this.addIssue('info', 
          'String concatenation detected - potential performance issue', 
          i + 1, 
          null, 
          'performance-string-concatenation',
          'Use StringBuilder for better performance'
        );
      }
      
      if (line.includes('new ') && line.includes('String(')) {
        this.addIssue('info', 
          'Unnecessary String object creation', 
          i + 1, 
          null, 
          'performance-string-creation',
          'Use string literals when possible'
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
        'Consider splitting into smaller classes'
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

module.exports = JavaAnalyzer;
