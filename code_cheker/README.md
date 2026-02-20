# Code Checker Backend

Professional code analysis and security vulnerability detection backend service built with Node.js.

## Features

### 🔍 Multi-Language Support
- **JavaScript/TypeScript** - Complete AST-based analysis
- **Python** - Syntax and security analysis  
- **Java** - Structure and vulnerability detection
- **C/C++** - Memory safety and buffer overflow detection
- **PHP** - Web security analysis
- **Go** - Concurrency and security analysis
- **Ruby** - Dynamic analysis and security checks
- **Rust** - Memory safety verification
- **C#** - .NET security analysis
- **Swift** - iOS security patterns
- **Kotlin** - Android security analysis

### 🛡️ Security Analysis
- **SQL Injection Detection** - Pattern-based vulnerability scanning
- **XSS Prevention** - Cross-site scripting vulnerability detection
- **Command Injection** - Shell command execution vulnerabilities
- **Path Traversal** - File system security issues
- **Hardcoded Credentials** - Secret detection in source code
- **Insecure Cryptography** - Weak algorithm identification
- **Buffer Overflows** - Memory safety violations
- **Race Conditions** - Concurrency issues

### 📊 Code Quality Analysis
- **Complexity Metrics** - Cyclomatic complexity calculation
- **Code Smells** - Maintainability issues detection
- **Naming Conventions** - Style and naming violations
- **Performance Issues** - Optimization opportunities
- **Security Best Practices** - OWASP Top 10 compliance
- **Technical Debt** - Code quality scoring

### 🚀 Performance Features
- **Async Processing** - Non-blocking analysis operations
- **Batch Analysis** - Multiple file processing
- **Rate Limiting** - API protection and throttling
- **Memory Efficient** - Optimized for large codebases
- **Fast Scanning** - Optimized pattern matching

## Installation

```bash
# Clone the repository
git clone <repository-url>
cd code-checker-backend

# Install dependencies
npm install

# Copy environment configuration
cp .env.example .env

# Start the server
npm run dev
```

## Environment Configuration

Create a `.env` file with the following configuration:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Security
API_KEY_SECRET=your-super-secret-api-key-here
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=info
LOG_FILE=logs/app.log

# Analysis Settings
MAX_FILE_SIZE_MB=10
MAX_FILES_PER_REQUEST=50
ANALYSIS_TIMEOUT_MS=30000

# External Services (Optional)
SONARQUBE_URL=http://localhost:9000
SONARQUBE_TOKEN=your-sonarqube-token
```

## API Endpoints

### Code Analysis

#### Analyze Single Code Snippet
```http
POST /api/analyze/code
Content-Type: application/json

{
  "code": "function example() { console.log('Hello'); }",
  "filename": "example.js",
  "options": {
    "includeSecurity": true,
    "includePerformance": true,
    "includeQuality": true,
    "severity": "warning"
  }
}
```

#### Analyze Multiple Files
```http
POST /api/analyze/files
Content-Type: multipart/form-data

files: [File1, File2, ...]
options: {
  "includeSecurity": true,
  "includePerformance": true,
  "includeQuality": true
}
```

#### Batch Analysis
```http
POST /api/analyze/batch
Content-Type: application/json

{
  "files": [
    {
      "filename": "file1.js",
      "content": "const x = 1;"
    },
    {
      "filename": "file2.py", 
      "content": "def hello(): pass"
    }
  ],
  "options": {
    "includeSecurity": true
  }
}
```

### Language Detection
```http
POST /api/analyze/detect
Content-Type: application/json

{
  "code": "function test() {}",
  "filename": "example.js"
}
```

### System Information
```http
GET /api/analyze/languages
GET /api/analyze/stats
GET /api/health
GET /api/health/detailed
```

## Response Format

### Successful Analysis Response
```json
{
  "success": true,
  "analysisId": "uuid-string",
  "result": {
    "language": "javascript",
    "analysis": {
      "issues": [
        {
          "id": "issue-id",
          "severity": "warning",
          "message": "Console statement found",
          "line": 1,
          "column": 1,
          "rule": "console-statement",
          "suggestion": "Remove console statements in production code"
        }
      ],
      "metrics": {
        "linesOfCode": 10,
        "complexity": 2,
        "maintainabilityIndex": 85,
        "technicalDebt": 5
      },
      "summary": {
        "total": 1,
        "errors": 0,
        "warnings": 1,
        "info": 0,
        "score": 90
      }
    },
    "security": {
      "vulnerabilities": [
        {
          "id": "vuln-id",
          "category": "xss",
          "severity": "high",
          "cwe": "CWE-79",
          "description": "XSS vulnerability detected",
          "line": 5,
          "recommendation": "Use textContent instead of innerHTML"
        }
      ],
      "summary": {
        "total": 1,
        "critical": 0,
        "high": 1,
        "medium": 0,
        "low": 0,
        "riskScore": 25
      }
    },
    "metadata": {
      "analysisTime": 150,
      "timestamp": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

## Security Features

### Vulnerability Categories
- **SQL Injection** - CWE-89
- **Cross-Site Scripting** - CWE-79  
- **Command Injection** - CWE-78
- **Path Traversal** - CWE-22
- **Code Injection** - CWE-94
- **Hardcoded Credentials** - CWE-798
- **Weak Cryptography** - CWE-327
- **Insecure Randomness** - CWE-338
- **Information Disclosure** - CWE-532
- **Buffer Overflow** - CWE-120
- **Race Conditions** - CWE-367

### Security Scanning Patterns
- Regex-based pattern matching
- AST analysis for structural vulnerabilities
- Custom rule engine for language-specific issues
- OWASP Top 10 compliance checking
- CWE classification system

## Code Quality Metrics

### Complexity Analysis
- **Cyclomatic Complexity** - Control flow complexity
- **Cognitive Complexity** - Mental effort to understand code
- **Halstead Metrics** - Code difficulty measurement
- **Maintainability Index** - Overall code maintainability

### Quality Indicators
- **Code Smells** - Design and implementation issues
- **Technical Debt** - Estimated effort to fix issues
- **Test Coverage** - Code coverage analysis (integration available)
- **Documentation** - Code documentation quality

## Performance Optimization

### Analysis Features
- **Parallel Processing** - Multiple file analysis
- **Incremental Analysis** - Only analyze changed code
- **Caching** - Result caching for repeated analysis
- **Memory Management** - Efficient memory usage
- **Timeout Protection** - Prevent infinite analysis

### Scalability
- **Rate Limiting** - API protection
- **Connection Pooling** - Database connection management
- **Load Balancing** - Horizontal scaling support
- **Microservice Ready** - Container deployment support

## Development

### Scripts
```bash
npm start          # Start production server
npm run dev        # Start development server with nodemon
npm test           # Run test suite
npm run lint       # Run ESLint
npm run format     # Format code with Prettier
```

### Project Structure
```
src/
├── analyzers/           # Language-specific analyzers
│   ├── baseAnalyzer.js  # Base analyzer class
│   ├── javascriptAnalyzer.js
│   ├── pythonAnalyzer.js
│   ├── languageDetector.js
│   └── analyzerFactory.js
├── security/           # Security scanning engine
│   └── vulnerabilityScanner.js
├── advisors/           # Recommendation engine
│   └── advisorEngine.js
├── routes/             # API routes
│   ├── codeAnalysis.js
│   └── health.js
├── middleware/         # Express middleware
│   └── errorHandler.js
├── utils/              # Utility functions
│   └── logger.js
└── server.js           # Main server file
```

## Integration Examples

### JavaScript Client
```javascript
const response = await fetch('/api/analyze/code', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    code: 'function test() { console.log("hello"); }',
    filename: 'test.js'
  })
});

const result = await response.json();
console.log(result.result.analysis.issues);
```

### Python Client
```python
import requests

response = requests.post('http://localhost:3000/api/analyze/code', json={
    'code': 'def test(): print("hello")',
    'filename': 'test.py'
})

result = response.json()
print(result['result']['analysis']['issues'])
```

## Docker Deployment

```dockerfile
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY src/ ./src/
EXPOSE 3000

CMD ["npm", "start"]
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Support

For issues and questions:
- Create an issue on GitHub
- Check the documentation
- Review the API examples

---

**Built with ❤️ for secure and high-quality code development**
