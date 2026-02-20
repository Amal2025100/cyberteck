// Test script to verify assessment endpoints work correctly
const http = require('http');

// Configuration
const BASE_URL = 'localhost';
const PORT = 3000;

// Helper function to make HTTP requests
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
          headers: res.headers,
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

// Test function
async function testAssessmentEndpoints() {
  console.log('=== Testing Assessment Endpoints ===\n');
  
  // Step 1: Login to get token
  console.log('1. Logging in...');
  try {
    const loginData = JSON.stringify({
      email: 'test@example.com',
      password: 'testpassword'
    });
    
    const loginOptions = {
      hostname: BASE_URL,
      port: PORT,
      path: '/auth/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': loginData.length
      }
    };
    
    const loginResponse = await makeRequest(loginOptions, loginData);
    console.log(`Login Status: ${loginResponse.statusCode}`);
    
    if (loginResponse.statusCode !== 200) {
      console.log('Login failed. Response:', loginResponse.body);
      console.log('\n=== Creating test user first ===');
      
      // Try to register a test user
      const registerData = JSON.stringify({
        username: 'testuser',
        email: 'test@example.com',
        password: 'testpassword',
        full_name: 'Test User'
      });
      
      const registerOptions = {
        hostname: BASE_URL,
        port: PORT,
        path: '/auth/register',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': registerData.length
        }
      };
      
      const registerResponse = await makeRequest(registerOptions, registerData);
      console.log(`Register Status: ${registerResponse.statusCode}`);
      console.log('Register Response:', registerResponse.body);
      
      if (registerResponse.statusCode === 201) {
        // Try login again
        const loginResponse2 = await makeRequest(loginOptions, loginData);
        console.log(`Second Login Status: ${loginResponse2.statusCode}`);
        if (loginResponse2.statusCode === 200) {
          var token = JSON.parse(loginResponse2.body).token;
          var user = JSON.parse(loginResponse2.body).user;
        }
      }
    } else {
      var token = JSON.parse(loginResponse.body).token;
      var user = JSON.parse(loginResponse.body).user;
    }
    
    if (!token) {
      console.log('Failed to get authentication token');
      return;
    }
    
    console.log(`Logged in as: ${user.username} (ID: ${user.player_id})`);
    console.log(`Token: ${token.substring(0, 20)}...\n`);
    
    // Step 2: Check session status before starting
    console.log('2. Checking session status before starting...');
    const sessionOptions = {
      hostname: BASE_URL,
      port: PORT,
      path: '/assessment/session',
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    };
    
    const sessionResponse = await makeRequest(sessionOptions);
    console.log(`Session Check Status: ${sessionResponse.statusCode}`);
    console.log('Session Response:', sessionResponse.body);
    console.log();
    
    // Step 3: Start assessment
    console.log('3. Starting assessment...');
    const startOptions = {
      hostname: BASE_URL,
      port: PORT,
      path: '/assessment/start',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Content-Length': '0'
      }
    };
    
    const startResponse = await makeRequest(startOptions);
    console.log(`Start Assessment Status: ${startResponse.statusCode}`);
    console.log('Start Response:', startResponse.body);
    console.log();
    
    // Step 4: Check session status after starting
    console.log('4. Checking session status after starting...');
    const sessionResponse2 = await makeRequest(sessionOptions);
    console.log(`Session Check Status: ${sessionResponse2.statusCode}`);
    console.log('Session Response:', sessionResponse2.body);
    console.log();
    
    // Step 5: Submit question answer
    console.log('5. Submitting question answer...');
    const answerData = JSON.stringify({
      is_correct: true
    });
    
    const answerOptions = {
      hostname: BASE_URL,
      port: PORT,
      path: '/assessment/answer/question',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Content-Length': answerData.length
      }
    };
    
    const answerResponse = await makeRequest(answerOptions, answerData);
    console.log(`Answer Status: ${answerResponse.statusCode}`);
    console.log('Answer Response:', answerResponse.body);
    console.log();
    
    // Step 6: Submit scenario answer
    console.log('6. Submitting scenario answer...');
    const scenarioData = JSON.stringify({
      chosen_option: 'A'
    });
    
    const scenarioOptions = {
      hostname: BASE_URL,
      port: PORT,
      path: '/assessment/answer/scenario',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Content-Length': scenarioData.length
      }
    };
    
    const scenarioResponse = await makeRequest(scenarioOptions, scenarioData);
    console.log(`Scenario Status: ${scenarioResponse.statusCode}`);
    console.log('Scenario Response:', scenarioResponse.body);
    console.log();
    
    // Step 7: Final session check
    console.log('7. Final session check...');
    const sessionResponse3 = await makeRequest(sessionOptions);
    console.log(`Session Check Status: ${sessionResponse3.statusCode}`);
    console.log('Session Response:', sessionResponse3.body);
    
  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

// Run the test
testAssessmentEndpoints();
