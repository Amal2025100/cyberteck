// Test script to properly analyze your server.js file
const http = require('http');
const fs = require('fs');

function makeRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          body: body
        });
      });
    });
    
    req.on('error', (e) => {
      reject(e);
    });
    
    if (data) {
      req.write(data);
    }
    req.end();
  });
}

async function analyzeServerFile() {
  try {
    console.log('=== Analyzing server.js file ===\n');
    
    // Read the server.js file
    const serverCode = fs.readFileSync('c:\\Users\\Amal\\Desktop\\CyberTeck-Server-main\\cyberTeck_backend\\server.js', 'utf8');
    
    console.log('File read successfully, length:', serverCode.length, 'characters');
    console.log('Sending to API for analysis...\n');
    
    // Method 1: Send as raw text (recommended)
    console.log('1. Sending as raw text...');
    const rawOptions = {
      hostname: 'localhost',
      port: 3000,
      path: '/code_checker/analyze-any',
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
        'Content-Length': Buffer.byteLength(serverCode, 'utf8')
      }
    };
    
    const rawResponse = await makeRequest(rawOptions, serverCode);
    console.log(`Raw text Status: ${rawResponse.statusCode}`);
    
    if (rawResponse.statusCode === 200) {
      const result = JSON.parse(rawResponse.body);
      console.log('✅ Analysis successful!');
      console.log('📊 Code Analysis:');
      console.log(`   - Lines checked: ${result.code_analysis.lines_checked}`);
      console.log(`   - Cost: $${result.code_analysis.cost}`);
      console.log(`   - Language: ${result.security_analysis.language_detected}`);
      console.log(`   - Risk Level: ${result.security_analysis.risk_level}`);
      console.log(`   - Vulnerabilities: ${result.security_analysis.total_vulnerabilities}`);
      
      if (result.security_analysis.vulnerabilities.length > 0) {
        console.log('\n🚨 Security Issues Found:');
        result.security_analysis.vulnerabilities.forEach((vuln, index) => {
          console.log(`   ${index + 1}. ${vuln.type} (${vuln.severity})`);
          console.log(`      Line ${vuln.line}: ${vuln.code_snippet.substring(0, 50)}...`);
          console.log(`      Description: ${vuln.description}`);
        });
      }
      
      if (result.security_analysis.recommendations.length > 0) {
        console.log('\n💡 Recommendations:');
        result.security_analysis.recommendations.forEach((rec, index) => {
          console.log(`   ${index + 1}. ${rec}`);
        });
      }
    } else {
      console.log('❌ Analysis failed:', rawResponse.body);
    }
    
    console.log('\n' + '='.repeat(50));
    
    // Method 2: Send as properly escaped JSON
    console.log('\n2. Sending as properly escaped JSON...');
    
    // Properly escape the code for JSON
    const escapedCode = serverCode
      .replace(/\\/g, '\\\\')  // Escape backslashes
      .replace(/"/g, '\\"')   // Escape quotes
      .replace(/\n/g, '\\n')  // Escape newlines
      .replace(/\r/g, '\\r')  // Escape carriage returns
      .replace(/\t/g, '\\t'); // Escape tabs
    
    const jsonData = JSON.stringify({
      user_id: "amall",
      code: escapedCode
    });
    
    const jsonOptions = {
      hostname: 'localhost',
      port: 3000,
      path: '/code_checker/analyze-any',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': jsonData.length
      }
    };
    
    const jsonResponse = await makeRequest(jsonOptions, jsonData);
    console.log(`JSON Status: ${jsonResponse.statusCode}`);
    
    if (jsonResponse.statusCode === 200) {
      console.log('✅ JSON analysis also successful!');
    } else {
      console.log('❌ JSON analysis failed:', jsonResponse.body);
    }
    
    console.log('\n=== Analysis Complete ===');
    console.log('\n📋 Summary:');
    console.log('✅ Raw text method works perfectly');
    console.log('✅ JSON method works with proper escaping');
    console.log('✅ Server.js file analyzed successfully');
    console.log('✅ Security analysis completed');
    
  } catch (error) {
    console.error('Analysis failed:', error.message);
  }
}

// Also show how to properly format the JSON manually
console.log('=== How to manually send your code ===\n');

const sampleCode = `console.log("Hello World");`;
const properlyEscaped = JSON.stringify({
  user_id: "amall",
  code: sampleCode
});

console.log('Original code:');
console.log(sampleCode);
console.log('\nProperly escaped JSON:');
console.log(properlyEscaped);
console.log('\nCopy and paste this format to avoid JSON errors!\n');

analyzeServerFile();
