const BaseAnalyzer = require('./baseAnalyzer');

class RubyAnalyzer extends BaseAnalyzer {
  constructor() {
    super('ruby');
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
      
      if (line.includes('def ') && !line.includes('end')) {
        // This might be okay if end is on another line
      }
      
      if (line.includes('class ') && !line.includes('end')) {
        // This might be okay if end is on another line
      }
    }
  }

  async analyzeStructure(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      if (line.startsWith('def ')) {
        this.analyzeFunction(line, i + 1);
      }
      
      if (line.startsWith('class ')) {
        this.analyzeClass(line, i + 1);
      }
      
      if (line.includes('puts ') || line.includes('print ')) {
        this.addIssue('info', 
          'Output statement found', 
          i + 1, 
          null, 
          'print-statement',
          'Use proper logging instead of puts/print'
        );
      }
    }
  }

  analyzeFunction(line, lineNumber) {
    const match = line.match(/def\s+(\w+)\s*\((.*)\)/);
    if (!match) return;
    
    const functionName = match[1];
    const params = match[2];
    
    if (!/^[a-z_][a-zA-Z0-9_]*$/.test(functionName)) {
      this.addIssue('warning', 
        `Function name '${functionName}' should follow snake_case convention`, 
        lineNumber, 
        null, 
        'naming-convention',
        'Use snake_case for method names'
      );
    }
    
    const paramCount = params ? params.split(',').filter(p => p.trim()).length : 0;
    if (paramCount > 5) {
      this.addIssue('warning', 
        `Function '${functionName}' has too many parameters (${paramCount})`, 
        lineNumber, 
        null, 
        'too-many-parameters',
        'Consider using options hash'
      );
    }
  }

  analyzeClass(line, lineNumber) {
    const match = line.match(/class\s+(\w+)/);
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
      
      if (line.includes('eval(') || line.includes('instance_eval(')) {
        this.addIssue('error', 
          'Code execution function detected', 
          i + 1, 
          null, 
          'security-code-execution',
          'Avoid eval with user input'
        );
      }
      
      if (line.includes('system(') || line.includes('`')) {
        this.addIssue('error', 
          'Command execution detected', 
          i + 1, 
          null, 
          'security-command-execution',
          'Avoid executing system commands with user input'
        );
      }
      
      if (line.includes('open(') && (line.includes('|') || line.includes('w'))) {
        this.addIssue('warning', 
          'File operation with user input detected', 
          i + 1, 
          null, 
          'security-file-operation',
          'Validate file paths and permissions'
        );
      }
    }
  }

  async analyzePerformance(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      if (line.includes('each ') && line.includes('+')) {
        this.addIssue('info', 
          'String concatenation in loop detected', 
          i + 1, 
          null, 
          'performance-string-concatenation',
          'Use join or array building for better performance'
        );
      }
      
      if (line.includes('map ') && line.includes('each ')) {
        this.addIssue('info', 
          'Nested iteration detected', 
          i + 1, 
          null, 
          'performance-nested-iteration',
          'Consider flattening or using more efficient algorithms'
        );
      }
    }
  }

  async analyzeQuality(code, options) {
    if (this.lines.length > 300) {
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

module.exports = RubyAnalyzer;
