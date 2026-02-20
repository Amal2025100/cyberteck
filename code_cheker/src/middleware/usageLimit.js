const logger = require('../utils/logger');

class UsageLimit {
  constructor() {
    this.FREE_LIMIT_BYTES = 150 * 1024; // 150 MB in bytes
    this.PAID_LIMIT_BYTES = 1024 * 1024 * 1024; // 1 GB for paid users
    this.usage = new Map(); // In-memory storage (in production, use database)
  }

  checkUsageLimit(req, res, next) {
    const contentLength = this.getContentLength(req);
    const userId = this.getUserId(req);
    const isPaidUser = this.isPaidUser(req);

    logger.info(`Usage check`, {
      userId,
      contentLength,
      isPaidUser,
      endpoint: req.path
    });

    // Check if user is paid
    if (isPaidUser) {
      req.usageLimit = this.PAID_LIMIT_BYTES;
      req.isPaidUser = true;
      return next();
    }

    // Check free user limit
    if (contentLength > this.FREE_LIMIT_BYTES) {
      logger.warn(`Free user exceeded limit`, {
        userId,
        contentLength,
        limit: this.FREE_LIMIT_BYTES
      });

      return res.status(402).json({
        success: false,
        error: 'Payment Required',
        message: `Content size (${Math.round(contentLength / 1024)}KB) exceeds free limit (150MB)`,
        limit: this.FREE_LIMIT_BYTES,
        currentSize: contentLength,
        upgradeRequired: true,
        pricing: {
          free: {
            limit: '150MB',
            features: ['Basic analysis', 'Security scanning', 'Quality metrics']
          },
          pro: {
            limit: '1GB',
            price: '$9.99/month',
            features: ['Advanced analysis', 'Priority support', 'Unlimited scans', 'API access']
          }
        }
      });
    }

    // Free user within limits
    req.usageLimit = this.FREE_LIMIT_BYTES;
    req.isPaidUser = false;
    next();
  }

  getContentLength(req) {
    // For single code analysis
    if (req.body && req.body.code) {
      return Buffer.byteLength(req.body.code, 'utf8');
    }

    // For file uploads
    if (req.files && req.files.length > 0) {
      return req.files.reduce((total, file) => total + file.size, 0);
    }

    // For batch analysis
    if (req.body && req.body.files) {
      return req.body.files.reduce((total, file) => {
        return total + Buffer.byteLength(file.content || '', 'utf8');
      }, 0);
    }

    return 0;
  }

  getUserId(req) {
    // Try to get user ID from various sources
    return (
      req.headers['x-user-id'] ||
      req.query.userId ||
      req.body.userId ||
      req.ip || // Fallback to IP
      'anonymous'
    );
  }

  isPaidUser(req) {
    // Check if user is paid via various methods
    const apiKey = req.headers['x-api-key'];
    const subscriptionHeader = req.headers['x-subscription'];
    const token = req.headers['authorization'];

    // Check API key
    if (apiKey) {
      return this.validateApiKey(apiKey);
    }

    // Check subscription header
    if (subscriptionHeader) {
      return subscriptionHeader.toLowerCase() === 'pro' || 
             subscriptionHeader.toLowerCase() === 'paid';
    }

    // Check authorization token (JWT, etc.)
    if (token) {
      return this.validateToken(token);
    }

    return false;
  }

  validateApiKey(apiKey) {
    // In production, validate against database
    // For demo, consider keys starting with 'pk_' as paid
    return apiKey.startsWith('pk_');
  }

  validateToken(token) {
    // In production, validate JWT token
    // For demo, consider tokens with 'pro' as paid
    return token.includes('pro') || token.includes('paid');
  }

  trackUsage(userId, contentLength, isPaidUser) {
    if (!this.usage.has(userId)) {
      this.usage.set(userId, {
        totalUsage: 0,
        requestCount: 0,
        lastReset: Date.now()
      });
    }

    const userUsage = this.usage.get(userId);
    userUsage.totalUsage += contentLength;
    userUsage.requestCount++;

    logger.info(`Usage tracked`, {
      userId,
      totalUsage: userUsage.totalUsage,
      requestCount: userUsage.requestCount,
      isPaidUser
    });
  }

  getUsageStats(userId) {
    return this.usage.get(userId) || {
      totalUsage: 0,
      requestCount: 0,
      lastReset: Date.now()
    };
  }

  // Middleware to track usage after successful analysis
  trackUsageMiddleware(req, res, next) {
    const originalSend = res.send;
    
    res.send = function(data) {
      if (req.userId && res.statusCode === 200) {
        const contentLength = req.usageLimit ? 
          Math.min(req.contentLength || 0, req.usageLimit) : 0;
        
        // This would be called after successful analysis
        setTimeout(() => {
          const usageLimit = new UsageLimit();
          usageLimit.trackUsage(req.userId, contentLength, req.isPaidUser);
        }, 0);
      }
      
      originalSend.call(this, data);
    };

    next();
  }
}

module.exports = UsageLimit;
