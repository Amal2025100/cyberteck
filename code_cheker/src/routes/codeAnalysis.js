const express = require('express');
const multer = require('multer');
const Joi = require('joi');
const { v4: uuidv4 } = require('uuid');
const AnalyzerFactory = require('../analyzers/analyzerFactory');
const UsageLimit = require('../middleware/usageLimit');
const logger = require('../utils/logger');

const router = express.Router();
const analyzerFactory = new AnalyzerFactory();
const usageLimit = new UsageLimit();

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE_MB) * 1024 * 1024 || 10 * 1024 * 1024, // 10MB default
    files: parseInt(process.env.MAX_FILES_PER_REQUEST) || 50
  },
  fileFilter: (req, file, cb) => {
    // Check file extension
    const allowedExtensions = ['.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.cpp', '.c', '.h', '.hpp', '.cs', '.php', '.rb', '.go', '.rs', '.swift', '.kt'];
    const fileExtension = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));
    
    if (allowedExtensions.includes(fileExtension)) {
      cb(null, true);
    } else {
      cb(new Error(`File type not supported: ${fileExtension}`), false);
    }
  }
});

// Validation schemas
const analyzeCodeSchema = Joi.object({
  code: Joi.string().required().min(1).max(1000000), // Max 1MB of code
  filename: Joi.string().optional().default('unknown'),
  language: Joi.string().optional(),
  options: Joi.object({
    includeSecurity: Joi.boolean().default(true),
    includePerformance: Joi.boolean().default(true),
    includeQuality: Joi.boolean().default(true),
    severity: Joi.string().valid('error', 'warning', 'info').default('warning')
  }).default({})
});

const analyzeFilesSchema = Joi.object({
  files: Joi.array().items(Joi.object({
    filename: Joi.string().required(),
    content: Joi.string().required().min(1).max(1000000)
  })).min(1).max(50).required(),
  options: Joi.object({
    includeSecurity: Joi.boolean().default(true),
    includePerformance: Joi.boolean().default(true),
    includeQuality: Joi.boolean().default(true),
    severity: Joi.string().valid('error', 'warning', 'info').default('warning')
  }).default({})
});

// POST /api/analyze/code - Analyze single code snippet
router.post('/code', usageLimit.checkUsageLimit.bind(usageLimit), async (req, res) => {
  try {
    // Store content length for tracking
    req.contentLength = usageLimit.getContentLength(req);
    req.userId = usageLimit.getUserId(req);

    // Validate request
    const { error, value } = analyzeCodeSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.details.map(d => d.message)
      });
    }

    const { code, filename, options } = value;
    const analysisId = uuidv4();

    logger.info(`Starting code analysis`, { 
      analysisId, 
      filename, 
      userId: req.userId,
      isPaidUser: req.isPaidUser,
      contentLength: req.contentLength
    });

    // Perform analysis
    const result = await analyzerFactory.analyzeCode(code, filename, options);

    // Track usage
    usageLimit.trackUsage(req.userId, req.contentLength, req.isPaidUser);

    logger.info(`Code analysis completed`, { 
      analysisId, 
      filename, 
      success: result.success,
      analysisTime: result.metadata?.analysisTime,
      userId: req.userId
    });

    res.json({
      success: true,
      analysisId,
      result,
      usage: {
        limit: req.usageLimit,
        used: req.contentLength,
        remaining: req.usageLimit - req.contentLength,
        isPaidUser: req.isPaidUser
      }
    });

  } catch (error) {
    logger.error('Code analysis error:', { 
      error: error.message, 
      stack: error.stack,
      userId: req.userId 
    });
    
    res.status(500).json({
      success: false,
      error: 'Analysis failed',
      message: error.message
    });
  }
});

// POST /api/analyze/files - Analyze multiple files
router.post('/files', usageLimit.checkUsageLimit.bind(usageLimit), upload.array('files'), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No files provided'
      });
    }

    // Store content length for tracking
    req.contentLength = usageLimit.getContentLength(req);
    req.userId = usageLimit.getUserId(req);

    const files = req.files.map(file => ({
      filename: file.originalname,
      content: file.buffer.toString('utf8')
    }));

    // Validate files
    const { error, value } = analyzeFilesSchema.validate({ files, options: req.body.options || {} });
    if (error) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.details.map(d => d.message)
      });
    }

    const analysisId = uuidv4();
    const { files: validatedFiles, options } = value;

    logger.info(`Starting multi-file analysis`, { 
      analysisId, 
      fileCount: files.length,
      filenames: files.map(f => f.filename),
      userId: req.userId,
      isPaidUser: req.isPaidUser,
      totalSize: req.contentLength
    });

    // Perform analysis
    const result = await analyzerFactory.analyzeMultipleFiles(validatedFiles, options);

    // Track usage
    usageLimit.trackUsage(req.userId, req.contentLength, req.isPaidUser);

    logger.info(`Multi-file analysis completed`, { 
      analysisId, 
      fileCount: files.length,
      success: result.success,
      analysisTime: result.metadata?.analysisTime,
      userId: req.userId
    });

    res.json({
      success: true,
      analysisId,
      result,
      usage: {
        limit: req.usageLimit,
        used: req.contentLength,
        remaining: req.usageLimit - req.contentLength,
        isPaidUser: req.isPaidUser,
        filesAnalyzed: files.length
      }
    });

  } catch (error) {
    logger.error('Multi-file analysis error:', { 
      error: error.message, 
      stack: error.stack,
      userId: req.userId 
    });
    
    res.status(500).json({
      success: false,
      error: 'Analysis failed',
      message: error.message
    });
  }
});

// POST /api/analyze/batch - Analyze batch of code snippets
router.post('/batch', usageLimit.checkUsageLimit.bind(usageLimit), async (req, res) => {
  try {
    // Store content length for tracking
    req.contentLength = usageLimit.getContentLength(req);
    req.userId = usageLimit.getUserId(req);

    const { error, value } = analyzeFilesSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.details.map(d => d.message)
      });
    }

    const analysisId = uuidv4();
    const { files, options } = value;

    logger.info(`Starting batch analysis`, { 
      analysisId, 
      itemCount: files.length,
      userId: req.userId,
      isPaidUser: req.isPaidUser,
      totalSize: req.contentLength
    });

    // Perform analysis
    const result = await analyzerFactory.analyzeMultipleFiles(files, options);

    // Track usage
    usageLimit.trackUsage(req.userId, req.contentLength, req.isPaidUser);

    logger.info(`Batch analysis completed`, { 
      analysisId, 
      itemCount: files.length,
      success: result.success,
      analysisTime: result.metadata?.analysisTime,
      userId: req.userId
    });

    res.json({
      success: true,
      analysisId,
      result,
      usage: {
        limit: req.usageLimit,
        used: req.contentLength,
        remaining: req.usageLimit - req.contentLength,
        isPaidUser: req.isPaidUser,
        itemsAnalyzed: files.length
      }
    });

  } catch (error) {
    logger.error('Batch analysis error:', { 
      error: error.message, 
      stack: error.stack,
      userId: req.userId 
    });
    
    res.status(500).json({
      success: false,
      error: 'Analysis failed',
      message: error.message
    });
  }
});

// GET /api/analyze/languages - Get supported languages
router.get('/languages', (req, res) => {
  try {
    const languages = analyzerFactory.getSupportedLanguages();
    const languageInfo = analyzerFactory.getLanguageInfo();

    res.json({
      success: true,
      languages,
      info: languageInfo
    });

  } catch (error) {
    logger.error('Get languages error:', { error: error.message });
    
    res.status(500).json({
      success: false,
      error: 'Failed to get supported languages',
      message: error.message
    });
  }
});

// GET /api/analyze/detect - Detect language of code
router.post('/detect', (req, res) => {
  try {
    const { code, filename } = req.body;

    if (!code) {
      return res.status(400).json({
        success: false,
        error: 'Code is required'
      });
    }

    const language = analyzerFactory.languageDetector.detectLanguage(code, filename || '');

    res.json({
      success: true,
      language,
      filename: filename || 'unknown'
    });

  } catch (error) {
    logger.error('Language detection error:', { error: error.message });
    
    res.status(500).json({
      success: false,
      error: 'Language detection failed',
      message: error.message
    });
  }
});

// GET /api/analyze/stats - Get analysis statistics
router.get('/stats', (req, res) => {
  try {
    // This could be enhanced with actual statistics from a database
    const stats = {
      supportedLanguages: analyzerFactory.getSupportedLanguages().length,
      supportedFileTypes: ['.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.cpp', '.c', '.h', '.hpp', '.cs', '.php', '.rb', '.go', '.rs', '.swift', '.kt'],
      maxFileSize: `${parseInt(process.env.MAX_FILE_SIZE_MB) || 10}MB`,
      maxFilesPerRequest: parseInt(process.env.MAX_FILES_PER_REQUEST) || 50,
      features: {
        syntaxAnalysis: true,
        securityAnalysis: true,
        performanceAnalysis: true,
        qualityAnalysis: true,
        vulnerabilityScanning: true,
        multiLanguageSupport: true
      }
    };

    res.json({
      success: true,
      stats
    });

  } catch (error) {
    logger.error('Get stats error:', { error: error.message });
    
    res.status(500).json({
      success: false,
      error: 'Failed to get statistics',
      message: error.message
    });
  }
});

module.exports = router;
