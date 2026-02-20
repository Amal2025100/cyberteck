const express = require('express');
const router = express.Router();

// Pricing plans
const PRICING_PLANS = {
  free: {
    name: 'Free',
    price: 0,
    limits: {
      codeSizeKB: 150 * 1024, // 150MB
      requestsPerDay: 100,
      filesPerRequest: 10,
      features: ['Basic analysis', 'Security scanning', 'Quality metrics']
    }
  },
  pro: {
    name: 'Pro',
    price: 9.99,
    limits: {
      codeSizeKB: 1024 * 1024, // 1GB
      requestsPerDay: 1000,
      filesPerRequest: 100,
      features: ['Advanced analysis', 'Priority support', 'Unlimited scans', 'API access', 'Custom rules']
    }
  },
  enterprise: {
    name: 'Enterprise',
    price: 99.99,
    limits: {
      codeSizeKB: 5 * 1024 * 1024, // 5GB
      requestsPerDay: 10000,
      filesPerRequest: 500,
      features: ['All features', 'Dedicated support', 'Custom integrations', 'SLA guarantee']
    }
  }
};

// GET /api/pricing - Get pricing information
router.get('/', (req, res) => {
  res.json({
    success: true,
    plans: PRICING_PLANS,
    currency: 'USD',
    billing: {
      cycle: 'monthly',
      trialDays: 7
    },
    features: {
      free: [
        'Code analysis for 11 languages',
        'Security vulnerability scanning',
        'Quality metrics calculation',
        'OWASP Top 10 coverage',
        'CWE classification',
        'Basic recommendations'
      ],
      pro: [
        'All free features',
        'Advanced security patterns',
        'Performance optimization',
        'Custom rule engine',
        'Priority email support',
        'API access (1000 requests/day)',
        'Export reports (PDF, JSON)',
        'Team collaboration'
      ],
      enterprise: [
        'All pro features',
        'Unlimited everything',
        'Custom integrations',
        'Dedicated account manager',
        '24/7 phone support',
        '99.9% uptime SLA',
        'On-premise deployment option',
        'Custom training'
      ]
    }
  });
});

// GET /api/pricing/usage - Get current usage stats
router.get('/usage', (req, res) => {
  // This would typically fetch from database
  const mockUsage = {
    currentPlan: 'free',
    usage: {
      today: {
        requests: 45,
        codeAnalyzed: 67 * 1024, // 67KB
        filesProcessed: 8
      },
      month: {
        requests: 1240,
        codeAnalyzed: 2.3 * 1024 * 1024, // 2.3GB
        filesProcessed: 156
      }
    },
    limits: PRICING_PLANS.free.limits,
    upgradeRequired: {
      codeSize: false,
      requests: false,
      files: false
    }
  };

  res.json({
    success: true,
    usage: mockUsage
  });
});

// POST /api/pricing/upgrade - Process upgrade request
router.post('/upgrade', (req, res) => {
  const { plan, paymentMethod } = req.body;

  if (!PRICING_PLANS[plan]) {
    return res.status(400).json({
      success: false,
      error: 'Invalid plan selected'
    });
  }

  // In production, integrate with payment processor
  res.json({
    success: true,
    message: `Upgrade to ${PRICING_PLANS[plan].name} plan initiated`,
    plan: PRICING_PLANS[plan],
    nextSteps: [
      'Payment processing...',
      'Account upgrade within 5 minutes',
      'You will receive confirmation email'
    ]
  });
});

module.exports = router;
