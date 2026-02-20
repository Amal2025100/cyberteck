const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");

// Simple security scanner for map integration
class SimpleSecurityScanner {
  analyzeSecurity(code) {
    const vulnerabilities = [];
    let riskScore = 0;
    
    const checks = [
      { pattern: /eval\s*\(/gi, type: "Code Injection", severity: "HIGH", desc: "Use of eval() function" },
      { pattern: /password\s*[=:]\s*["'][^"']*["']/gi, type: "Hardcoded Credentials", severity: "HIGH", desc: "Hardcoded password" },
      { pattern: /api[_-]?key\s*[=:]\s*["'][^"']*["']/gi, type: "Hardcoded Credentials", severity: "HIGH", desc: "Hardcoded API key" },
      { pattern: /mysql_query|mysqli_query/gi, type: "SQL Injection", severity: "HIGH", desc: "Direct database query" },
      { pattern: /\$_GET|\$_POST|\$_REQUEST/gi, type: "Input Validation", severity: "MEDIUM", desc: "Direct use of user input" }
    ];
    
    const lines = code.split('\n');
    for (const check of checks) {
      let match;
      while ((match = check.pattern.exec(code)) !== null) {
        const lineNumber = this.findLineNumber(code, match.index);
        vulnerabilities.push({
          type: check.type,
          severity: check.severity,
          line: lineNumber,
          code_snippet: lines[lineNumber - 1]?.trim() || '',
          description: check.desc
        });
        
        if (check.severity === "HIGH") riskScore += 30;
        else if (check.severity === "MEDIUM") riskScore += 15;
        else riskScore += 5;
      }
    }
    
    return {
      vulnerabilities: vulnerabilities,
      total_vulnerabilities: vulnerabilities.length,
      risk_score: Math.min(riskScore, 100),
      is_safe: vulnerabilities.length === 0,
      risk_level: riskScore > 50 ? "HIGH" : riskScore > 25 ? "MEDIUM" : "LOW",
      recommendations: this.getRecommendations(vulnerabilities)
    };
  }
  
  findLineNumber(code, index) {
    return code.substring(0, index).split('\n').length;
  }
  
  getRecommendations(vulnerabilities) {
    const recommendations = [];
    const seenTypes = new Set();
    
    for (const vuln of vulnerabilities) {
      if (!seenTypes.has(vuln.type)) {
        seenTypes.add(vuln.type);
        
        switch (vuln.type) {
          case "Code Injection":
            recommendations.push("تجنب استخدام eval() أو دواليف مشابهة");
            break;
          case "Command Injection":
            recommendations.push("تحقق من صحة المدخلات قبل تنفيذ الأوامر");
            break;
          case "SQL Injection":
            recommendations.push("استخدم استعلامات محضرة");
            break;
          case "Hardcoded Credentials":
            recommendations.push("خزن البيانات الحساسة في متغيرات البيئة");
            break;
          case "Input Validation":
            recommendations.push("تحقق دائماً من مدخلات المستخدم");
            break;
        }
      }
    }
    
    return recommendations;
  }
}

const scanner = new SimpleSecurityScanner();

// In-memory storage for game data
const gameData = {
  players: new Map(),
  sessions: new Map(),
  gameMap: {
    zones: [
      {
        id: "zone_1",
        name: "مقدمة البرمجة",
        description: "تعلم أساسيات البرمجة",
        difficulty: "beginner",
        nodes: [
          {
            id: "node_1_1",
            name: "Hello World",
            description: "أول برنامج لك",
            type: "tutorial",
            completed: false,
            security_level: 0
          },
          {
            id: "node_1_2", 
            name: "المتغيرات",
            description: "تعلم استخدام المتغيرات",
            type: "exercise",
            completed: false,
            security_level: 0
          }
        ]
      },
      {
        id: "zone_2",
        name: "الأمان السيبراني",
        description: "تعلم أساسيات الأمان السيبراني",
        difficulty: "intermediate",
        nodes: [
          {
            id: "node_2_1",
            name: "فحص الكود",
            description: "تعلم فحص الكود للأمان",
            type: "security",
            completed: false,
            security_level: 1
          },
          {
            id: "node_2_2",
            name: "كشف الثغرات",
            description: "تعرف على الثغرات الأمنية",
            type: "security",
            completed: false,
            security_level: 2
          }
        ]
      }
    ]
  }
};

// Get player progress
router.get("/progress", authMiddleware, async (req, res) => {
  try {
    const player_id = req.player.player_id;
    
    // Get or create player data
    if (!gameData.players.has(player_id)) {
      gameData.players.set(player_id, {
        player_id,
        current_zone: "zone_1",
        current_node: "node_1_1",
        completed_nodes: [],
        security_clearance: 0,
        total_score: 0,
        started_at: new Date().toISOString()
      });
    }
    
    const playerData = gameData.players.get(player_id);
    
    res.json({
      success: true,
      player: playerData,
      map: gameData.gameMap,
      available_zones: gameData.gameMap.zones.filter(zone => 
        zone.difficulty === "beginner" || playerData.security_clearance >= 1
      ),
      message: "تم تحميل تقدم اللاعب بنجاح"
    });
    
  } catch (err) {
    console.error('Progress error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Get zone information
router.get("/zone/:zone_id", authMiddleware, async (req, res) => {
  try {
    const { zone_id } = req.params;
    const player_id = req.player.player_id;
    
    const zone = gameData.gameMap.zones.find(z => z.id === zone_id);
    if (!zone) {
      return res.status(404).json({ error: "المنطقة غير موجودة" });
    }
    
    const playerData = gameData.players.get(player_id) || { security_clearance: 0 };
    
    // Check if player has access to this zone
    if (zone.difficulty !== "beginner" && playerData.security_clearance < 1) {
      return res.status(403).json({ 
        error: "لا يمكنك الوصول إلى هذه المنطقة",
        message: "أكمل المزيد من المهام لفتح هذه المنطقة"
      });
    }
    
    res.json({
      success: true,
      zone: zone,
      player_access: true,
      message: "تم تحميل معلومات المنطقة بنجاح"
    });
    
  } catch (err) {
    console.error('Zone error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Complete a node with code submission
router.post("/node/:node_id/complete", authMiddleware, async (req, res) => {
  try {
    const { node_id } = req.params;
    const player_id = req.player.player_id;
    const { code, solution } = req.body;
    
    // Get player data
    if (!gameData.players.has(player_id)) {
      return res.status(400).json({ error: "اللاعب غير موجود" });
    }
    
    const playerData = gameData.players.get(player_id);
    
    // Find the node
    let targetNode = null;
    let targetZone = null;
    
    for (const zone of gameData.gameMap.zones) {
      const node = zone.nodes.find(n => n.id === node_id);
      if (node) {
        targetNode = node;
        targetZone = zone;
        break;
      }
    }
    
    if (!targetNode) {
      return res.status(404).json({ error: "العقدة غير موجودة" });
    }
    
    // Check if already completed
    if (playerData.completed_nodes.includes(node_id)) {
      return res.status(400).json({ error: "العقدة مكتملة بالفعل" });
    }
    
    let securityAnalysis = null;
    let score = 10; // Base score
    
    // If code is submitted, scan it for security
    if (code && targetNode.type === "security") {
      securityAnalysis = scanner.analyzeSecurity(code);
      
      // Adjust score based on security analysis
      if (securityAnalysis.is_safe) {
        score += 20; // Bonus for secure code
        playerData.security_clearance = Math.max(playerData.security_clearance, targetNode.security_level);
      } else {
        score -= securityAnalysis.total_vulnerabilities * 5; // Penalty for vulnerabilities
      }
    }
    
    // Mark node as completed
    playerData.completed_nodes.push(node_id);
    playerData.total_score += score;
    
    // Update current node to next available
    const nextNode = findNextNode(targetZone, playerData.completed_nodes);
    if (nextNode) {
      playerData.current_node = nextNode.id;
    }
    
    console.log(`🎯 اللاعب ${player_id} أكمل العقدة ${node_id} (الدرجة: ${score})`);
    
    res.json({
      success: true,
      message: "تم إكمال العقدة بنجاح",
      node_completed: {
        node_id: targetNode.id,
        node_name: targetNode.name,
        score_earned: score,
        total_score: playerData.total_score
      },
      security_analysis: securityAnalysis,
      player_progress: {
        completed_nodes: playerData.completed_nodes.length,
        security_clearance: playerData.security_clearance,
        current_node: playerData.current_node
      },
      next_node: nextNode
    });
    
  } catch (err) {
    console.error('Complete node error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Submit code for security analysis
router.post("/analyze-code", authMiddleware, async (req, res) => {
  try {
    const { code, node_id } = req.body;
    const player_id = req.player.player_id;
    
    if (!code) {
      return res.status(400).json({ error: "الكود مطلوب" });
    }
    
    console.log(`🔍 تحليل كود من اللاعب ${player_id}...`);
    
    // Perform security analysis
    const securityAnalysis = scanner.analyzeSecurity(code);
    
    // Code metrics
    const codeMetrics = {
      total_lines: code.split('\n').length,
      code_length: code.length,
      language: detectLanguage(code)
    };
    
    // Update player security clearance if code is safe
    if (securityAnalysis.is_safe) {
      const playerData = gameData.players.get(player_id);
      if (playerData) {
        playerData.security_clearance = Math.max(playerData.security_clearance, 1);
        console.log(`🛡️ تم رفع مستوى الأمان للاعب ${player_id} إلى ${playerData.security_clearance}`);
      }
    }
    
    res.json({
      success: true,
      message: "تم تحليل الكود بنجاح",
      analysis: {
        security: securityAnalysis,
        metrics: codeMetrics,
        node_id: node_id || null
      },
      recommendations: securityAnalysis.recommendations,
      is_safe: securityAnalysis.is_safe
    });
    
  } catch (err) {
    console.error('Code analysis error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Get player statistics
router.get("/stats", authMiddleware, async (req, res) => {
  try {
    const player_id = req.player.player_id;
    
    const playerData = gameData.players.get(player_id);
    if (!playerData) {
      return res.status(404).json({ error: "اللاعب غير موجود" });
    }
    
    const stats = {
      total_nodes_completed: playerData.completed_nodes.length,
      total_score: playerData.total_score,
      security_clearance: playerData.security_clearance,
      current_zone: playerData.current_zone,
      current_node: playerData.current_node,
      started_at: playerData.started_at,
      zones_completed: calculateZonesCompleted(playerData.completed_nodes),
      achievements: calculateAchievements(playerData)
    };
    
    res.json({
      success: true,
      player_id,
      stats,
      message: "تم تحميل الإحصائيات بنجاح"
    });
    
  } catch (err) {
    console.error('Stats error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Helper functions
function findNextNode(zone, completedNodes) {
  return zone.nodes.find(node => !completedNodes.includes(node.id));
}

function detectLanguage(code) {
  if (code.includes('<?php')) return 'PHP';
  if (code.includes('def ') || code.includes('import ')) return 'Python';
  if (code.includes('function ') || code.includes('const ') || code.includes('let ')) return 'JavaScript';
  if (code.includes('public class ') || code.includes('import java.')) return 'Java';
  if (code.includes('#include') || code.includes('int main')) return 'C/C++';
  return 'Unknown';
}

function calculateZonesCompleted(completedNodes) {
  let zonesCompleted = 0;
  
  for (const zone of gameData.gameMap.zones) {
    const zoneNodes = zone.nodes.filter(node => completedNodes.includes(node.id));
    if (zoneNodes.length === zone.nodes.length) {
      zonesCompleted++;
    }
  }
  
  return zonesCompleted;
}

function calculateAchievements(playerData) {
  const achievements = [];
  
  if (playerData.completed_nodes.length >= 1) {
    achievements.push({ id: "first_step", name: "الخطوة الأولى", description: "أكمل أول عقدة" });
  }
  
  if (playerData.completed_nodes.length >= 5) {
    achievements.push({ id: "progressing", name: "في التقدم", description: "أكمل 5 عقد" });
  }
  
  if (playerData.security_clearance >= 2) {
    achievements.push({ id: "security_expert", name: "خبير أمني", description: "حقق مستوى أمان 2" });
  }
  
  if (playerData.total_score >= 100) {
    achievements.push({ id: "high_scorer", name: "نقاط عالية", description: "حقق 100 نقطة" });
  }
  
  return achievements;
}

// Public test endpoint (no auth required)
router.get("/progress-test", async (req, res) => {
  try {
    // Create a test player for demonstration
    const testPlayer = {
      player_id: "test_user_123",
      current_zone: "zone_1",
      current_node: "node_1_1",
      completed_nodes: [],
      security_clearance: 0,
      total_score: 0,
      started_at: new Date().toISOString()
    };
    
    res.json({
      success: true,
      player: testPlayer,
      map: gameData.gameMap,
      available_zones: gameData.gameMap.zones.filter(zone => 
        zone.difficulty === "beginner" || testPlayer.security_clearance >= 1
      ),
      message: "تم تحميل تقدم اللاعب بنجاح (نسخة اختبار)"
    });
    
  } catch (err) {
    console.error('Progress test error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Test user endpoint
router.get("/test_user", authMiddleware, async (req, res) => {
  try {
    const player_id = req.player.player_id;
    
    res.json({
      success: true,
      message: "Test user endpoint working",
      user_info: {
        player_id: player_id,
        test_status: "active",
        map_access: true,
        security_clearance: 1
      },
      available_actions: [
        "View progress: GET /map/progress",
        "Complete node: POST /map/node/:node_id/complete",
        "Analyze code: POST /map/analyze-code",
        "View stats: GET /map/stats"
      ],
      timestamp: new Date().toISOString()
    });
    
  } catch (err) {
    console.error('Test user error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
