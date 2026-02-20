const BaseAnalyzer = require('./baseAnalyzer');

class KotlinAnalyzer extends BaseAnalyzer {
  constructor() {
    super('kotlin');
    this.lines = [];
  }

  async parseCode(code) {
    this.lines = code.split('\n');
    
    // Basic syntax checking for Kotlin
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
      
      // Check for basic Kotlin syntax issues
      if (line.includes('fun ') && !line.includes('(')) {
        throw new Error(`Function declaration missing parentheses at line ${i + 1}`);
      }
      
      if (line.includes('val ') || line.includes('var ')) {
        if (!line.includes('=')) {
          // This is okay for lateinit properties
        }
      }
    }
  }

  async analyzeStructure(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      // Analyze function definitions
      if (line.startsWith('fun ')) {
        this.analyzeFunction(line, i + 1);
      }
      
      // Analyze class definitions
      if (line.startsWith('class ')) {
        this.analyzeClass(line, i + 1);
      }
      
      // Analyze variable declarations
      if (line.startsWith('val ') || line.startsWith('var ')) {
        this.analyzeVariable(line, i + 1);
      }
      
      // Check for print statements
      if (line.includes('println(') || line.includes('print(')) {
        this.addIssue('info', 
          'Print statement found', 
          i + 1, 
          null, 
          'print-statement',
          'Use proper logging instead of print statements in production code'
        );
      }
    }
  }

  analyzeFunction(line, lineNumber) {
    const match = line.match(/fun\s+(\w+)\s*\((.*)\)(?:\s*:\s*(\w+))?/);
    if (!match) return;
    
    const functionName = match[1];
    const params = match[2];
    const returnType = match[3];
    
    // Check function naming
    if (!/^[a-z][a-zA-Z0-9]*$/.test(functionName)) {
      this.addIssue('warning', 
        `Function name '${functionName}' should follow camelCase convention`, 
        lineNumber, 
        null, 
        'naming-convention',
        'Use camelCase for function names'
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
        'Consider using a data class or reducing parameters'
      );
    }
  }

  analyzeClass(line, lineNumber) {
    const match = line.match(/class\s+(\w+)(?:\s*\((.*)\))?/);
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

  analyzeVariable(line, lineNumber) {
    const match = line.match(/(val|var)\s+(\w+)\s*(?::\s*(\w+))?\s*=\s*(.+)/);
    if (!match) return;
    
    const varType = match[1]; // val or var
    const varName = match[2];
    const varTypeAnnotation = match[3];
    const varValue = match[4];
    
    // Check variable naming
    if (!/^[a-z][a-zA-Z0-9]*$/.test(varName)) {
      this.addIssue('warning', 
        `Variable name '${varName}' should follow camelCase convention`, 
        lineNumber, 
        null, 
        'naming-convention',
        'Use camelCase for variable names'
      );
    }
    
    // Check for mutable variables (var)
    if (varType === 'var') {
      this.addIssue('info', 
        `Mutable variable '${varName}' detected`, 
        lineNumber, 
        null, 
        'mutable-variable',
        'Consider using val instead of var when possible'
      );
    }
  }

  async analyzeSecurity(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      // Check for hardcoded secrets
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
      if (line.includes('+') && line.includes('SELECT') && line.includes('WHERE')) {
        this.addIssue('error', 
          'Potential SQL injection vulnerability detected', 
          i + 1, 
          null, 
          'security-sql-injection',
          'Use parameterized queries instead of string concatenation'
        );
      }
      
      // Check for insecure random
      if (line.includes('Math.random()') || line.includes('java.util.Random')) {
        this.addIssue('medium', 
          'Insecure random number generation detected', 
          i + 1, 
          null, 
          'security-insecure-random',
          'Use SecureRandom for cryptographic purposes'
        );
      }
      
      // Check for hardcoded URLs
      if (line.includes('http://') || line.includes('https://')) {
        this.addIssue('info', 
          'Hardcoded URL detected', 
          i + 1, 
          null, 
          'security-hardcoded-url',
          'Store URLs in configuration files'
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
          'Use StringBuilder for better performance'
        );
      }
      
      // Check for unnecessary object creation
      if (line.includes('new ') && !line.includes('val ') && !line.includes('var ')) {
        this.addIssue('info', 
          'Unnecessary object creation detected', 
          i + 1, 
          null, 
          'performance-object-creation',
          'Consider object pooling or reusing objects'
        );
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
        'Consider splitting into smaller files'
      );
    }
    
    // Check line length
    for (let i = 0; i < this.lines.length; i++) {
      if (this.lines[i].length > 120) {
        this.addIssue('info', 
          `Line ${i + 1} is too long (${this.lines[i].length} characters)`, 
          i + 1, 
          null, 
          'quality-long-line',
          'Keep lines under 120 characters for better readability'
        );
      }
    }
    
    // Check for TODO comments
    for (let i = 0; i < this.lines.length; i++) {
      if (this.lines[i].toLowerCase().includes('// todo') || this.lines[i].toLowerCase().includes('/* todo')) {
        this.addIssue('info', 
          'TODO comment found', 
          i + 1, 
          null, 
          'quality-todo',
          'Address TODO items or convert to proper documentation'
        );
      }
    }
    
    // Check for missing documentation
    let hasKdoc = false;
    for (let i = 0; i < Math.min(10, this.lines.length); i++) {
      const line = this.lines[i].trim();
      if (line.startsWith('/**') || line.startsWith('/*')) {
        hasKdoc = true;
        break;
      }
    }
    
    if (!hasKdoc && this.lines.length > 10) {
      this.addIssue('info', 
        'File missing KDoc documentation', 
        1, 
        null, 
        'quality-missing-documentation',
        'Add KDoc comments following Kotlin conventions'
      );
    }
  }

  looksLikeSecret(str) {
    if (!str || str.length < 10) return false;
    
    const secretPatterns = [
      /password\s*=\s*["'][^"']{4,}["']/, // password assignments
      /secret\s*=\s*["'][^"']{8,}["']/, // secret assignments
      /api_key\s*=\s*["'][^"']{16,}["']/, // API keys
      /token\s*=\s*["'][^"']{16,}["']/, // tokens
      /key\s*=\s*["'][^"']{16,}["']/, // generic keys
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

module.exports = KotlinAnalyzer;
