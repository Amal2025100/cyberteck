const LanguageDetector = require('./languageDetector');
const JavaScriptAnalyzer = require('./javascriptAnalyzer');
const PythonAnalyzer = require('./pythonAnalyzer');
const KotlinAnalyzer = require('./kotlinAnalyzer');
const JavaAnalyzer = require('./javaAnalyzer');
const CppAnalyzer = require('./cppAnalyzer');
const PhpAnalyzer = require('./phpAnalyzer');
const GoAnalyzer = require('./goAnalyzer');
const RustAnalyzer = require('./rustAnalyzer');
const RubyAnalyzer = require('./rubyAnalyzer');
const SwiftAnalyzer = require('./swiftAnalyzer');
const CSharpAnalyzer = require('./csharpAnalyzer');
const VulnerabilityScanner = require('../security/vulnerabilityScanner');

class AnalyzerFactory {
  constructor() {
    this.languageDetector = new LanguageDetector();
    this.vulnerabilityScanner = new VulnerabilityScanner();
    this.analyzers = new Map();
    
    // Register built-in analyzers
    this.registerAnalyzer('javascript', JavaScriptAnalyzer);
    this.registerAnalyzer('python', PythonAnalyzer);
    this.registerAnalyzer('kotlin', KotlinAnalyzer);
    this.registerAnalyzer('java', JavaAnalyzer);
    this.registerAnalyzer('cpp', CppAnalyzer);
    this.registerAnalyzer('php', PhpAnalyzer);
    this.registerAnalyzer('go', GoAnalyzer);
    this.registerAnalyzer('rust', RustAnalyzer);
    this.registerAnalyzer('ruby', RubyAnalyzer);
    this.registerAnalyzer('swift', SwiftAnalyzer);
    this.registerAnalyzer('csharp', CSharpAnalyzer);
  }

  registerAnalyzer(language, analyzerClass) {
    this.analyzers.set(language, analyzerClass);
  }

  async analyzeCode(code, filename = '', options = {}) {
    const startTime = Date.now();
    
    try {
      // Detect language
      const language = this.languageDetector.detectLanguage(code, filename);
      
      if (language === 'unknown') {
        throw new Error('Unable to detect programming language');
      }

      // Get appropriate analyzer
      const AnalyzerClass = this.analyzers.get(language);
      if (!AnalyzerClass) {
        throw new Error(`No analyzer available for language: ${language}`);
      }

      // Create analyzer instance
      const analyzer = new AnalyzerClass();
      
      // Perform analysis
      const analysisResult = await analyzer.analyze(code, options);
      
      // Perform security scan
      const vulnerabilities = this.vulnerabilityScanner.scan(code, language);
      const vulnerabilitySummary = this.vulnerabilityScanner.getVulnerabilitySummary(vulnerabilities);
      
      // Combine results
      const combinedResult = {
        success: true,
        filename,
        language,
        analysis: analysisResult,
        security: {
          vulnerabilities,
          summary: vulnerabilitySummary,
          riskScore: vulnerabilitySummary.riskScore
        },
        metadata: {
          analysisTime: Date.now() - startTime,
          timestamp: new Date().toISOString(),
          options
        }
      };

      return combinedResult;
      
    } catch (error) {
      return {
        success: false,
        error: error.message,
        filename,
        metadata: {
          analysisTime: Date.now() - startTime,
          timestamp: new Date().toISOString()
        }
      };
    }
  }

  async analyzeMultipleFiles(files, options = {}) {
    const results = [];
    const startTime = Date.now();
    
    for (const file of files) {
      const result = await this.analyzeCode(file.content, file.filename, options);
      results.push(result);
    }
    
    // Generate summary
    const summary = this.generateSummary(results);
    
    return {
      success: true,
      results,
      summary,
      metadata: {
        totalFiles: files.length,
        analysisTime: Date.now() - startTime,
        timestamp: new Date().toISOString(),
        options
      }
    };
  }

  generateSummary(results) {
    const summary = {
      totalFiles: results.length,
      successfulAnalyses: results.filter(r => r.success).length,
      failedAnalyses: results.filter(r => !r.success).length,
      languages: {},
      totalIssues: 0,
      totalVulnerabilities: 0,
      riskScore: 0,
      qualityScore: 0
    };

    let totalRiskScore = 0;
    let totalQualityScore = 0;
    let scoredFiles = 0;

    for (const result of results) {
      if (!result.success) continue;

      // Count languages
      if (!summary.languages[result.language]) {
        summary.languages[result.language] = 0;
      }
      summary.languages[result.language]++;

      // Count issues
      if (result.analysis && result.analysis.summary) {
        summary.totalIssues += result.analysis.summary.total;
        totalQualityScore += result.analysis.summary.score;
        scoredFiles++;
      }

      // Count vulnerabilities
      if (result.security && result.security.summary) {
        summary.totalVulnerabilities += result.security.summary.total;
        totalRiskScore += result.security.riskScore;
      }
    }

    // Calculate averages
    if (scoredFiles > 0) {
      summary.qualityScore = Math.round(totalQualityScore / scoredFiles);
    }
    
    if (scoredFiles > 0) {
      summary.riskScore = Math.round(totalRiskScore / scoredFiles);
    }

    return summary;
  }

  getSupportedLanguages() {
    return Array.from(this.analyzers.keys());
  }

  isLanguageSupported(language) {
    return this.analyzers.has(language);
  }

  getLanguageInfo() {
    const info = {};
    
    for (const [language, analyzerClass] of this.analyzers) {
      info[language] = {
        supported: true,
        analyzer: analyzerClass.name,
        features: this.getAnalyzerFeatures(analyzerClass)
      };
    }
    
    return info;
  }

  getAnalyzerFeatures(analyzerClass) {
    // This is a basic implementation - could be enhanced with reflection
    const features = {
      syntaxAnalysis: true,
      structureAnalysis: true,
      securityAnalysis: true,
      performanceAnalysis: true,
      qualityAnalysis: true,
      metricsCalculation: true
    };
    
    return features;
  }
}

module.exports = AnalyzerFactory;
