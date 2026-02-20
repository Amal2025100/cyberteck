const BaseAnalyzer = require('./baseAnalyzer');

class CppAnalyzer extends BaseAnalyzer {
  constructor() {
    super('cpp');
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
      
      if (line.includes('#include') && !line.includes('<') && !line.includes('"')) {
        throw new Error(`Invalid include syntax at line ${i + 1}`);
      }
    }
  }

  async analyzeStructure(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      if (line.startsWith('int main(')) {
        this.analyzeMainFunction(line, i + 1);
      }
      
      if (line.includes('int ') && line.includes('(')) {
        this.analyzeFunction(line, i + 1);
      }
      
      if (line.includes('class ')) {
        this.analyzeClass(line, i + 1);
      }
      
      if (line.includes('cout') || line.includes('printf')) {
        this.addIssue('info', 
          'Output statement found', 
          i + 1, 
          null, 
          'print-statement',
          'Use proper logging instead of direct output'
        );
      }
    }
  }

  analyzeMainFunction(line, lineNumber) {
    if (!line.includes('int main(')) {
      return;
    }
    
    if (!line.includes('int argc') && !line.includes('char *argv[]')) {
      this.addIssue('info', 
        'Main function missing standard parameters', 
        lineNumber, 
        null, 
        'main-parameters',
        'Consider using int argc, char *argv[] parameters'
      );
    }
  }

  analyzeFunction(line, lineNumber) {
    const match = line.match(/(?:int|void|char|float|double|bool)\s+(\w+)\s*\((.*)\)/);
    if (!match) return;
    
    const functionName = match[1];
    
    if (!/^[a-z][a-zA-Z0-9_]*$/.test(functionName)) {
      this.addIssue('warning', 
        `Function name '${functionName}' should follow snake_case convention`, 
        lineNumber, 
        null, 
        'naming-convention',
        'Use snake_case for function names'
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

  async analyzeSecurity(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      if (line.includes('strcpy(') || line.includes('strcat(') || line.includes('gets(')) {
        this.addIssue('error', 
          'Buffer overflow vulnerability detected', 
          i + 1, 
          null, 
          'security-buffer-overflow',
          'Use safer string functions like strncpy, strncat'
        );
      }
      
      if (line.includes('system(') || line.includes('exec(')) {
        this.addIssue('error', 
          'Command execution detected', 
          i + 1, 
          null, 
          'security-command-execution',
          'Avoid executing system commands with user input'
        );
      }
      
      if (this.looksLikeSecret(line)) {
        this.addIssue('error', 
          'Potential hardcoded secret detected', 
          i + 1, 
          null, 
          'security-hardcoded-secret',
          'Store secrets in secure configuration'
        );
      }
      
      if (line.includes('scanf(') && !line.includes('%')) {
        this.addIssue('warning', 
          'Unsafe input function detected', 
          i + 1, 
          null, 
          'security-unsafe-input',
          'Use safer input functions with format specifiers'
        );
      }
    }
  }

  async analyzePerformance(code, options) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i].trim();
      
      if (line.includes('for ') && line.includes('strlen(')) {
        this.addIssue('info', 
          'Inefficient loop condition detected', 
          i + 1, 
          null, 
          'performance-loop-inefficiency',
          'Cache strlen result outside loop'
        );
      }
      
      if (line.includes('new ') && line.includes('malloc(')) {
        this.addIssue('info', 
          'Memory allocation in loop detected', 
          i + 1, 
          null, 
          'performance-memory-allocation',
          'Consider memory pooling or pre-allocation'
        );
      }
    }
  }

  async analyzeQuality(code, options) {
    if (this.lines.length > 1000) {
      this.addIssue('warning', 
        `File is very long (${this.lines.length} lines)`, 
        null, 
        null, 
        'quality-long-file',
        'Consider splitting into multiple files'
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

module.exports = CppAnalyzer;
