const EventEmitter = require('events');

class BaseAnalyzer extends EventEmitter {
  constructor(language) {
    super();
    this.language = language;
    this.issues = [];
    this.metrics = {
      linesOfCode: 0,
      complexity: 0,
      maintainabilityIndex: 0,
      technicalDebt: 0
    };
    this.startTime = null;
    this.endTime = null;
  }

  async analyze(code, options = {}) {
    this.startTime = Date.now();
    this.issues = [];
    
    try {
      await this.parseCode(code);
      await this.analyzeStructure(code, options);
      await this.analyzeSecurity(code, options);
      await this.analyzePerformance(code, options);
      await this.analyzeQuality(code, options);
      await this.calculateMetrics(code);
      
      this.endTime = Date.now();
      
      return this.getResults();
    } catch (error) {
      this.endTime = Date.now();
      this.emit('error', error);
      throw error;
    }
  }

  async parseCode(code) {
    // Override in subclasses
    throw new Error('parseCode method must be implemented in subclass');
  }

  async analyzeStructure(code, options) {
    // Override in subclasses
  }

  async analyzeSecurity(code, options) {
    // Override in subclasses
  }

  async analyzePerformance(code, options) {
    // Override in subclasses
  }

  async analyzeQuality(code, options) {
    // Override in subclasses
  }

  async calculateMetrics(code) {
    // Basic metrics calculation
    this.metrics.linesOfCode = code.split('\n').length;
    this.metrics.analysisTime = this.endTime - this.startTime;
  }

  addIssue(severity, message, line = null, column = null, rule = null, suggestion = null) {
    const issue = {
      id: this.generateIssueId(),
      severity, // 'error', 'warning', 'info'
      message,
      line,
      column,
      rule,
      suggestion,
      timestamp: new Date().toISOString(),
      language: this.language
    };

    this.issues.push(issue);
    this.emit('issue', issue);
    
    return issue;
  }

  generateIssueId() {
    return `${this.language}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  getResults() {
    return {
      language: this.language,
      issues: this.issues,
      metrics: this.metrics,
      summary: this.generateSummary(),
      analysisTime: this.endTime - this.startTime
    };
  }

  generateSummary() {
    const summary = {
      total: this.issues.length,
      errors: this.issues.filter(i => i.severity === 'error').length,
      warnings: this.issues.filter(i => i.severity === 'warning').length,
      info: this.issues.filter(i => i.severity === 'info').length
    };

    summary.score = this.calculateQualityScore(summary);
    return summary;
  }

  calculateQualityScore(summary) {
    const totalWeight = 10; // max score
    const errorWeight = 3;
    const warningWeight = 1;
    const infoWeight = 0.1;

    const deductions = (summary.errors * errorWeight) + 
                      (summary.warnings * warningWeight) + 
                      (summary.info * infoWeight);

    return Math.max(0, Math.round((totalWeight - deductions) / totalWeight * 100));
  }

  reset() {
    this.issues = [];
    this.metrics = {
      linesOfCode: 0,
      complexity: 0,
      maintainabilityIndex: 0,
      technicalDebt: 0
    };
    this.startTime = null;
    this.endTime = null;
  }
}

module.exports = BaseAnalyzer;
