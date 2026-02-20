const BaseAnalyzer = require('./baseAnalyzer');

class SwiftAnalyzer extends BaseAnalyzer {
  constructor() {
    super('swift');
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
      
      if (line.includes('func ') && !line.includes('{')) {
        throw new Error(`Function declaration missing body at line ${i + 1}`);
      }
    }
  }

  async analyzeStructure(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      if (line.startsWith('func ')) {
        this.analyzeFunction(line, i + 1);
      }
      
      if (line.startsWith('class ')) {
        this.analyzeClass(line, i + 1);
      }
      
      if (line.startsWith('struct ')) {
        this.analyzeStruct(line, i + 1);
      }
      
      if (line.includes('print(') || line.includes('NSLog(')) {
        this.addIssue('info', 
          'Print statement found', 
          i + 1, 
          null, 
          'print-statement',
          'Use proper logging instead of print/NSLog'
        );
      }
    }
  }

  analyzeFunction(line, lineNumber) {
    const match = line.match(/func\s+(\w+)\s*\((.*)\)(?:\s*->\s*(\w+))?/);
    if (!match) return;
    
    const functionName = match[1];
    const params = match[2];
    const returnType = match[3];
    
    if (!/^[a-z][a-zA-Z0-9]*$/.test(functionName)) {
      this.addIssue('warning', 
        `Function name '${functionName}' should follow camelCase convention`, 
        lineNumber, 
        null, 
        'naming-convention',
        'Use camelCase for function names'
      );
    }
    
    const paramCount = params ? params.split(',').filter(p => p.trim()).length : 0;
    if (paramCount > 5) {
      this.addIssue('warning', 
        `Function '${functionName}' has too many parameters (${paramCount})`, 
        lineNumber, 
        null, 
        'too-many-parameters',
        'Consider using a struct or tuple for parameters'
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

  analyzeStruct(line, lineNumber) {
    const match = line.match(/struct\s+(\w+)/);
    if (!match) return;
    
    const structName = match[1];
    
    if (!/^[A-Z][a-zA-Z0-9]*$/.test(structName)) {
      this.addIssue('warning', 
        `Struct name '${structName}' should follow PascalCase convention`, 
        lineNumber, 
        null, 
        'naming-convention',
        'Use PascalCase for struct names'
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
      
      if (line.includes('eval(') || line.includes('NSExpression(')) {
        this.addIssue('error', 
          'Code execution detected', 
          i + 1, 
          null, 
          'security-code-execution',
          'Avoid eval with user input'
        );
      }
      
      if (line.includes('NSString(string:)') && line.includes('+')) {
        this.addIssue('warning', 
          'Potential format string vulnerability', 
          i + 1, 
          null, 
          'security-format-string',
          'Use string interpolation instead of format strings'
        );
      }
      
      if (line.includes('UserDefaults') && line.includes('setObject')) {
        this.addIssue('warning', 
          'Sensitive data storage detected', 
          i + 1, 
        null, 
          'security-sensitive-storage',
          'Be careful storing sensitive data in UserDefaults'
        );
      }
    }
  }

  async analyzePerformance(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      if (line.includes('for ') && line.includes('+') && line.includes('String')) {
        this.addIssue('info', 
          'String concatenation in loop detected', 
          i + 1, 
          null, 
          'performance-string-concatenation',
          'Use StringBuilder for better performance'
        );
      }
      
      if (line.includes('DispatchQueue.main.async') && line.includes('for ')) {
        this.addIssue('info', 
          'Async dispatch in loop detected', 
          i + 1, 
          null, 
          'performance-async-loop',
          'Be careful with async operations in loops'
        );
      }
      
      if (line.includes('UIImage') && line.includes('for ')) {
        this.addIssue('warning', 
          'Image creation in loop detected', 
          i + 1, 
          null, 
          'performance-image-loop',
          'Consider image caching or reuse'
        );
      }
    }
  }

  async analyzeQuality(code, options) {
    if (this.lines.length > 400) {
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
    
    // Check for force unwrapping
    let hasForceUnwrap = false;
    for (let i = 0; i < this.lines.length; i++) {
      if (this.lines[i].includes('!')) {
        hasForceUnwrap = true;
        break;
      }
    }
    
    if (hasForceUnwrap) {
      this.addIssue('warning', 
        'Force unwrapping detected', 
        null, 
        null, 
        'quality-force-unwrap',
        'Use optional binding or guard let instead of force unwrapping'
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

module.exports = SwiftAnalyzer;
