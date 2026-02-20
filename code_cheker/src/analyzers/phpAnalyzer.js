const BaseAnalyzer = require('./baseAnalyzer');

class PhpAnalyzer extends BaseAnalyzer {
  constructor() {
    super('php');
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
    let hasPhpTag = false;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      if (line.startsWith('<?php')) {
        hasPhpTag = true;
      }
      
      if (line.includes('function ') && !line.includes('{')) {
        throw new Error(`Function declaration missing body at line ${i + 1}`);
      }
    }
    
    if (!hasPhpTag && code.length > 0) {
      this.addIssue('warning', 
        'Missing PHP opening tag', 
        1, 
        null, 
        'missing-php-tag',
        'Add <?php at the beginning of the file'
      );
    }
  }

  async analyzeStructure(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      if (line.includes('function ')) {
        this.analyzeFunction(line, i + 1);
      }
      
      if (line.includes('class ')) {
        this.analyzeClass(line, i + 1);
      }
      
      if (line.includes('echo ') || line.includes('print ')) {
        this.addIssue('info', 
          'Output statement found', 
          i + 1, 
          null, 
          'print-statement',
          'Use proper logging instead of echo/print'
        );
      }
      
      if (line.includes('$')) {
        this.analyzeVariable(line, i + 1);
      }
    }
  }

  analyzeFunction(line, lineNumber) {
    const match = line.match(/function\s+(\w+)\s*\((.*)\)/);
    if (!match) return;
    
    const functionName = match[1];
    const params = match[2];
    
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
        'Consider using an array or parameter object'
      );
    }
  }

  analyzeClass(line, lineNumber) {
    const match = line.match(/class\s+(\w+)/);
    if (!match) return;
    
    const className = match[1];
    
    if (!/^[A-Z][a-zA-Z0-9_]*$/.test(className)) {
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
    const match = line.match(/\$(\w+)/);
    if (!match) return;
    
    const varName = match[1];
    
    if (!/^[a-z][a-zA-Z0-9_]*$/.test(varName)) {
      this.addIssue('warning', 
        `Variable name '${varName}' should follow snake_case convention`, 
        lineNumber, 
        null, 
        'naming-convention',
        'Use snake_case for variable names'
      );
    }
  }

  async analyzeSecurity(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      if (line.includes('eval(') || line.includes('exec(')) {
        this.addIssue('error', 
          'Code execution function detected', 
          i + 1, 
          null, 
          'security-code-execution',
          'Avoid eval/exec functions with user input'
        );
      }
      
      if (line.includes('$_GET') || line.includes('$_POST') || line.includes('$_REQUEST')) {
        this.addIssue('warning', 
          'Direct superglobal usage detected', 
          i + 1, 
          null, 
          'security-superglobal-usage',
          'Validate and sanitize user input from superglobals'
        );
      }
      
      if (line.includes('mysql_query') || line.includes('mysqli_query')) {
        this.addIssue('error', 
          'Potential SQL injection vulnerability', 
          i + 1, 
          null, 
          'security-sql-injection',
          'Use prepared statements instead of direct queries'
        );
      }
      
      if (line.includes('include(') || line.includes('require(')) {
        if (line.includes('$') || line.includes('$_')) {
          this.addIssue('error', 
            'File inclusion vulnerability detected', 
            i + 1, 
            null, 
            'security-file-inclusion',
            'Avoid including files with user input'
          );
        }
      }
      
      if (this.looksLikeSecret(line)) {
        this.addIssue('error', 
          'Potential hardcoded secret detected', 
          i + 1, 
          null, 
          'security-hardcoded-secret',
          'Store secrets in environment variables'
        );
      }
      
      if (line.includes('shell_exec(') || line.includes('system(')) {
        this.addIssue('error', 
          'Shell command execution detected', 
          i + 1, 
          null, 
          'security-shell-execution',
          'Avoid executing shell commands with user input'
        );
      }
    }
  }

  async analyzePerformance(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      if (line.includes('for ') && line.includes('count(')) {
        this.addIssue('info', 
          'Inefficient loop condition detected', 
          i + 1, 
          null, 
          'performance-loop-inefficiency',
          'Cache count result outside loop'
        );
      }
      
      if (line.includes('mysql_query') || line.includes('mysqli_query')) {
        this.addIssue('info', 
          'Database query in loop detected', 
          i + 1, 
          null, 
          'performance-database-loop',
          'Consider bulk operations or caching'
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
  }

  looksLikeSecret(str) {
    if (!str || str.length < 10) return false;
    
    const secretPatterns = [
      /\$password\s*=\s*["'][^"']{4,}["']/,
      /\$secret\s*=\s*["'][^"']{8,}["']/,
      /\$api_key\s*=\s*["'][^"']{16,}["']/,
      /\$token\s*=\s*["'][^"']{16,}["']/,
      /^[A-Za-z0-9+/]{40,}={0,2}$/,
      /^[a-f0-9]{32,}$/i,
      /sk_[a-zA-Z0-9]{24,}/,
      /AIza[0-9A-Za-z_-]{35}/
    ];

    return secretPatterns.some(pattern => pattern.test(str));
  }
}

module.exports = PhpAnalyzer;
