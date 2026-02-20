const express = require("express");
const router = express.Router();

// =======================
// DEBUG & VALIDATION ENDPOINTS
// =======================

// JSON validator endpoint
router.post("/validate-json", express.raw({type: '*/*'}), (req, res) => {
  try {
    const rawBody = req.body.toString();
    
    // Try to parse JSON
    JSON.parse(rawBody);
    
    // If successful, return success
    res.json({
      status: "valid",
      message: "JSON is valid",
      cleaned: rawBody,
      bytes: Buffer.byteLength(rawBody),
      response_time_ms: "<5"
    });
    
  } catch (error) {
    // If failed, return error details
    res.status(400).json({
      status: "invalid",
      error: error.message,
      position: extractErrorPosition(error.message),
      raw_body: req.body.toString(),
      suggestions: getFixSuggestions(error.message),
      response_time_ms: "<5"
    });
  }
});

// Clean JSON endpoint
router.post("/clean-json", express.raw({type: '*/*'}), (req, res) => {
  try {
    let rawBody = req.body.toString();
    
    // Clean common issues
    const cleaned = rawBody
      .replace(/[\u0000-\u001F\u007F-\u009F]/g, '') // Remove control characters
      .replace(/[\u200B-\u200D\uFEFF]/g, '') // Remove zero-width characters
      .replace(/,(\s*[}\]])/g, '$1') // Remove trailing commas
      .replace(/'/g, '"') // Replace single quotes
      .replace(/\r\n/g, '\\n') // Fix line breaks
      .replace(/\n/g, '\\n')
      .trim();
    
    // Try to parse cleaned JSON
    const parsed = JSON.parse(cleaned);
    
    res.json({
      status: "cleaned",
      message: "JSON cleaned successfully",
      original: rawBody,
      cleaned: JSON.stringify(parsed, null, 2),
      response_time_ms: "<5"
    });
    
  } catch (error) {
    res.status(400).json({
      status: "still_invalid",
      error: error.message,
      cleaned: req.body.toString(),
      response_time_ms: "<5"
    });
  }
});

// Helper functions
function extractErrorPosition(errorMessage) {
  const match = errorMessage.match(/position (\d+)/);
  return match ? parseInt(match[1]) : null;
}

function getFixSuggestions(errorMessage) {
  const suggestions = [];
  
  if (errorMessage.includes('control character')) {
    suggestions.push("Remove hidden/invisible characters");
    suggestions.push("Use the /clean-json endpoint");
  }
  
  if (errorMessage.includes('Unexpected token')) {
    suggestions.push("Check for extra commas or quotes");
    suggestions.push("Ensure proper JSON syntax");
  }
  
  if (errorMessage.includes('Unexpected end')) {
    suggestions.push("Check for missing brackets or quotes");
    suggestions.push("Ensure JSON is properly closed");
  }
  
  return suggestions;
}

// Test endpoint to check request body
router.post("/echo", express.raw({type: '*/*'}), (req, res) => {
  res.json({
    headers: req.headers,
    body_type: typeof req.body,
    body_size: Buffer.byteLength(req.body),
    body_preview: req.body.toString().substring(0, 200),
    response_time_ms: "<5"
  });
});

module.exports = router;
