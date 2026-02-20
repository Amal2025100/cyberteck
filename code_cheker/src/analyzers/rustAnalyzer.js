const BaseAnalyzer = require('./baseAnalyzer');

class RustAnalyzer extends BaseAnalyzer {
  constructor() {
    super('rust');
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
    let hasMain = false;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      if (line.startsWith('fn main(')) {
        hasMain = true;
      }
      
      if (line.includes('fn ') && !line.includes('{')) {
        throw new Error(`Function declaration missing body at line ${i + 1}`);
      }
    }
    
    if (!hasMain && code.includes('println!')) {
      this.addIssue('info', 
        'No main function found', 
        1, 
        null, 
        'missing-main',
        'Add main function for executable'
      );
    }
  }

  async analyzeStructure(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      if (line.startsWith('fn ')) {
        this.analyzeFunction(line, i + 1);
      }
      
      if (line.startsWith('struct ')) {
        this.analyzeStruct(line, i + 1);
      }
      
      if (line.startsWith('impl ')) {
        this.analyzeImpl(line, i + 1);
      }
      
      if (line.includes('println!') || line.includes('print!')) {
        this.addIssue('info', 
          'Print macro found', 
          i + 1, 
          null, 
          'print-macro',
          'Use proper logging instead of print macros in production'
        );
      }
    }
  }

  analyzeFunction(line, lineNumber) {
    const match = line.match(/fn\s+(\w+)\s*\((.*)\)(?:\s*->\s*(\w+))?/);
    if (!match) return;
    
    const functionName = match[1];
    const params = match[2];
    const returnType = match[3];
    
    if (!/^[a-z][a-zA-Z0-9_]*$/.test(functionName)) {
      this.addIssue('warning', 
        `Function name '${functionName}' should follow snake_case convention`, 
        lineNumber, 
        null, 
        'naming-convention',
        'Use snake_case for function names'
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

  analyzeImpl(line, lineNumber) {
    const match = line.match(/impl\s+(\w+)\s+(?:for\s+)?(\w+)?/);
    if (!match) return;
    
    const implType = match[1];
    const traitName = match[2];
    
    if (!/^[A-Z][a-zA-Z0-9]*$/.test(implType)) {
      this.addIssue('warning', 
        `Impl type '${implType}' should follow PascalCase convention`, 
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
      
      if (line.includes('unsafe ')) {
        this.addIssue('warning', 
          'Unsafe code block detected', 
          i + 1, 
          null, 
          'security-unsafe-code',
          'Use unsafe code only when absolutely necessary'
        );
      }
      
      if (line.includes('transmute(')) {
        this.addIssue('error', 
          'Transmute operation detected', 
          i + 1, 
          null, 
          'security-transmute',
          'Transmute can cause undefined behavior'
        );
      }
      
      if (line.includes('ptr::null()') || line.includes('mem::zeroed()')) {
        this.addIssue('warning', 
          'Null pointer operation detected', 
          i + 1, 
          null, 
          'security-null-pointer',
          'Be careful with null pointer operations'
        );
      }
    }
  }

  async analyzePerformance(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      if (line.includes('clone()') && line.includes('for ')) {
        this.addIssue('info', 
          'Clone in loop detected - potential performance issue', 
          i + 1, 
          null, 
          'performance-clone-loop',
          'Consider using references instead of cloning'
        );
      }
      
      if (line.includes('Box::new(') && line.includes('for ')) {
        this.addIssue('info', 
          'Heap allocation in loop detected', 
          i + 1, 
          null, 
          'performance-heap-allocation',
          'Consider pre-allocating or using stack allocation'
        );
      }
      
      if (line.includes('String::new(') && line.includes('+')) {
        this.addIssue('info', 
          'String concatenation detected', 
          i + 1, 
          null, 
          'performance-string-concatenation',
          'Use String::with_capacity or format! for better performance'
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
        'Consider splitting into multiple modules'
      );
    }
    
    for (let i = 0; i < this.lines.length; i++) {
      if (this.lines[i].length > 100) {
        this.addIssue('info', 
          `Line ${i + 1} is too long (${this.lines[i].length} characters)`, 
          i + 1, 
          null, 
          'quality-long-line',
          'Keep lines under 100 characters'
        );
      }
    }
    
    // Check for documentation
    let hasDocs = false;
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      if (line.startsWith('///') || line.startsWith('/**')) {
        hasDocs = true;
        break;
      }
    }
    
    if (!hasDocs && this.lines.some(line => line.includes('pub fn'))) {
      this.addIssue('info', 
        'Missing documentation', 
        1, 
        null, 
        'quality-missing-documentation',
        'Add documentation comments for public functions'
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

module.exports = RustAnalyzer;
