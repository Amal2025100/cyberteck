const path = require('path');

class LanguageDetector {
  constructor() {
    this.languagePatterns = {
      javascript: {
        extensions: ['.js', '.jsx', '.mjs', '.cjs'],
        patterns: [
          /function\s+\w+\s*\(/,
          /const\s+\w+\s*=\s*\(/,
          /=>\s*{/,
          /import\s+.*from/,
          /require\s*\(/,
          /export\s+(default\s+)?/,
          /\.js$/,
          /\.jsx$/
        ],
        shebang: '#!/usr/bin/env node'
      },
      typescript: {
        extensions: ['.ts', '.tsx'],
        patterns: [
          /interface\s+\w+/,
          /type\s+\w+\s*=/,
          /:\s*\w+(\[\])?(\s*\|\s*\w+(\[\])?)*\s*[=;]/,
          /as\s+\w+/,
          /declare\s+/,
          /enum\s+\w+/,
          /\.ts$/,
          /\.tsx$/
        ]
      },
      python: {
        extensions: ['.py', '.pyw', '.py3'],
        patterns: [
          /def\s+\w+\s*\(/,
          /class\s+\w+\s*:/,
          /import\s+\w+/,
          /from\s+\w+\s+import/,
          /print\s*\(/,
          /if\s+__name__\s*==\s*['"']__main__['"']/,
          /self\./,
          /\.py$/,
          /^#!\/usr\/bin\/env python/
        ]
      },
      java: {
        extensions: ['.java'],
        patterns: [
          /public\s+class\s+\w+/,
          /public\s+static\s+void\s+main/,
          /import\s+java\./,
          /package\s+[\w.]+;/,
          /System\.out\.print/,
          /@Override/,
          /\.java$/
        ]
      },
      csharp: {
        extensions: ['.cs'],
        patterns: [
          /using\s+System;/,
          /namespace\s+\w+/,
          /public\s+class\s+\w+/,
          /public\s+static\s+void\s+Main/,
          /Console\.Write/,
          /\.cs$/
        ]
      },
      php: {
        extensions: ['.php', '.phtml', '.php3', '.php4', '.php5', '.phps'],
        patterns: [
          /<\?php/,
          /\$\w+/,
          /function\s+\w+\s*\(/,
          /class\s+\w+/,
          /echo\s+/,
          /include\s+/,
          /require\s+/,
          /\.php$/
        ]
      },
      ruby: {
        extensions: ['.rb', '.rbw'],
        patterns: [
          /def\s+\w+/,
          /class\s+\w+/,
          /require\s+/,
          /puts\s+/,
          /end$/,
          /\.rb$/,
          /^#!\/usr\/bin\/env ruby/
        ]
      },
      go: {
        extensions: ['.go'],
        patterns: [
          /package\s+\w+/,
          /func\s+\w+\s*\(/,
          /import\s+\(/,
          /fmt\.Print/,
          /go\s+\w+/,
          /defer\s+/,
          /\.go$/
        ]
      },
      rust: {
        extensions: ['.rs'],
        patterns: [
          /fn\s+\w+\s*\(/,
          /use\s+std::/,
          /let\s+mut\s+\w+/,
          /println!\s*\(/,
          /match\s+\w+/,
          /impl\s+\w+/,
          /\.rs$/
        ]
      },
      cpp: {
        extensions: ['.cpp', '.cxx', '.cc', '.c++', '.hpp', '.hxx', '.hh', '.h++', '.c', '.h'],
        patterns: [
          /#include\s*<.*>/,
          /#include\s*".*"/,
          /using\s+namespace\s+\w+/,
          /int\s+main\s*\(/,
          /std::/,
          /cout\s*<</,
          /cin\s*>>/,
          /\.cpp$/,
          /\.c$/,
          /\.h$/,
          /\.hpp$/
        ]
      },
      swift: {
        extensions: ['.swift'],
        patterns: [
          /import\s+(Foundation|UIKit|SwiftUI)/,
          /func\s+\w+\s*\(/,
          /class\s+\w+/,
          /struct\s+\w+/,
          /var\s+\w+:/,
          /let\s+\w+:/,
          /print\s*\(/,
          /\.swift$/
        ]
      },
      kotlin: {
        extensions: ['.kt', '.kts'],
        patterns: [
          /fun\s+\w+\s*\(/,
          /class\s+\w+/,
          /import\s+\w+/,
          /val\s+\w+/,
          /var\s+\w+/,
          /package\s+[\w.]+/,
          /\.kt$/,
          /\.kts$/
        ]
      }
    };
  }

  detectLanguage(code, filename = '') {
    const ext = path.extname(filename).toLowerCase();
    
    // First try to detect by extension
    for (const [lang, config] of Object.entries(this.languagePatterns)) {
      if (config.extensions.includes(ext)) {
        return lang;
      }
    }

    // If extension detection fails, try pattern matching
    const codeLower = code.toLowerCase();
    const scores = {};

    for (const [lang, config] of Object.entries(this.languagePatterns)) {
      scores[lang] = 0;
      
      // Check patterns
      for (const pattern of config.patterns) {
        try {
          if (pattern.test(code)) {
            scores[lang] += 1;
          }
        } catch (error) {
          // Skip invalid regex patterns
          console.warn(`Invalid regex pattern for ${lang}:`, pattern);
        }
      }

      // Check shebang
      if (config.shebang && code.includes(config.shebang)) {
        scores[lang] += 2;
      }
    }

    // Find language with highest score
    let detectedLang = 'unknown';
    let maxScore = 0;

    for (const [lang, score] of Object.entries(scores)) {
      if (score > maxScore) {
        maxScore = score;
        detectedLang = lang;
      }
    }

    return maxScore > 0 ? detectedLang : 'unknown';
  }

  getSupportedLanguages() {
    return Object.keys(this.languagePatterns);
  }

  isLanguageSupported(language) {
    return Object.prototype.hasOwnProperty.call(this.languagePatterns, language);
  }
}

module.exports = LanguageDetector;
