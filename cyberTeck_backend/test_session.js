// Simple test to check assessment session management
const http = require('http');

// Test with a mock token (since we have auth issues)
const mockToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJwbGF5ZXJfaWQiOjEsInVzZXJuYW1lIjoidGVzdCIsImVtYWlsIjoidGVzdEBleGFtcGxlLmNvbSJ9.test';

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

async function testSessionManagement() {
  console.log('=== Testing Session Management ===\n');
  
  try {
    // Step 1: Check session status before starting
    console.log('1. Checking session status before starting...');
    const sessionOptions = {
      hostname: 'localhost',
      port: 3000,
      path: '/assessment/session',
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${mockToken}`
      }
    };
    
    const sessionResponse = await makeRequest(sessionOptions);
    console.log(`Session Check Status: ${sessionResponse.statusCode}`);
    console.log('Session Response:', sessionResponse.body);
    console.log();
    
    // Step 2: Start assessment
    console.log('2. Starting assessment...');
    const startOptions = {
      hostname: 'localhost',
      port: 3000,
      path: '/assessment/start',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${mockToken}`,
        'Content-Type': 'application/json',
        'Content-Length': '0'
      }
    };
    
    const startResponse = await makeRequest(startOptions);
    console.log(`Start Assessment Status: ${startResponse.statusCode}`);
    console.log('Start Response:', startResponse.body);
    console.log();
    
    // Step 3: Check session status after starting
    console.log('3. Checking session status after starting...');
    const sessionResponse2 = await makeRequest(sessionOptions);
    console.log(`Session Check Status: ${sessionResponse2.statusCode}`);
    console.log('Session Response:', sessionResponse2.body);
    console.log();
    
    // Step 4: Submit question answer
    console.log('4. Submitting question answer...');
    const answerData = JSON.stringify({
      is_correct: true
    });
    
    const answerOptions = {
      hostname: 'localhost',
      port: 3000,
      path: '/assessment/answer/question',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${mockToken}`,
        'Content-Type': 'application/json',
        'Content-Length': answerData.length
      }
    };
    
    const answerResponse = await makeRequest(answerOptions, answerData);
    console.log(`Answer Status: ${answerResponse.statusCode}`);
    console.log('Answer Response:', answerResponse.body);
    console.log();
    
    // Step 5: Submit scenario answer
    console.log('5. Submitting scenario answer...');
    const scenarioData = JSON.stringify({
      chosen_option: 'A'
    });
    
    const scenarioOptions = {
      hostname: 'localhost',
      port: 3000,
      path: '/assessment/answer/scenario',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${mockToken}`,
        'Content-Type': 'application/json',
        'Content-Length': scenarioData.length
      }
    };
    
    const scenarioResponse = await makeRequest(scenarioOptions, scenarioData);
    console.log(`Scenario Status: ${scenarioResponse.statusCode}`);
    console.log('Scenario Response:', scenarioResponse.body);
    console.log();
    
    console.log('=== Test completed ===');
    
  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

testSessionManagement();
