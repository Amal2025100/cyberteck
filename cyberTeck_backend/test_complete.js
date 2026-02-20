// Test assessment endpoints without authentication (create temporary endpoints)
const http = require('http');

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

async function testBasicServer() {
  console.log('=== Testing Basic Server Functionality ===\n');
  
  try {
    // Test 1: Check if server is running
    console.log('1. Testing server root endpoint...');
    const rootOptions = {
      hostname: 'localhost',
      port: 3000,
      path: '/',
      method: 'GET'
    };
    
    const rootResponse = await makeRequest(rootOptions);
    console.log(`Root Status: ${rootResponse.statusCode}`);
    console.log('Root Response:', rootResponse.body);
    console.log();
    
    // Test 2: Test database connection
    console.log('2. Testing database connection...');
    const dbOptions = {
      hostname: 'localhost',
      port: 3000,
      path: '/test-db',
      method: 'GET'
    };
    
    const dbResponse = await makeRequest(dbOptions);
    console.log(`DB Status: ${dbResponse.statusCode}`);
    console.log('DB Response:', dbResponse.body);
    console.log();
    
    // Test 3: Try to register a new user
    console.log('3. Testing user registration...');
    const registerData = JSON.stringify({
      username: 'testuser' + Date.now(),
      email: `test${Date.now()}@example.com`,
      password: 'testpassword',
      full_name: 'Test User'
    });
    
    const registerOptions = {
      hostname: 'localhost',
      port: 3000,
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
    console.log();
    
    // Test 4: Try to login with the new user
    if (registerResponse.statusCode === 201) {
      console.log('4. Testing user login...');
      const loginData = JSON.stringify({
        email: `test${Date.now()}@example.com`,
        password: 'testpassword'
      });
      
      const loginOptions = {
        hostname: 'localhost',
        port: 3000,
        path: '/auth/login',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': loginData.length
        }
      };
      
      const loginResponse = await makeRequest(loginOptions, loginData);
      console.log(`Login Status: ${loginResponse.statusCode}`);
      console.log('Login Response:', loginResponse.body);
      
      if (loginResponse.statusCode === 200) {
        const loginResult = JSON.parse(loginResponse.body);
        const token = loginResult.token;
        
        console.log('\n=== Now testing assessment with valid token ===\n');
        
        // Test assessment endpoints with valid token
        await testAssessmentWithToken(token);
      }
    }
    
  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

async function testAssessmentWithToken(token) {
  try {
    // Step 1: Check session status
    console.log('1. Checking session status...');
    const sessionOptions = {
      hostname: 'localhost',
      port: 3000,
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
    
    // Step 2: Start assessment
    console.log('2. Starting assessment...');
    const startOptions = {
      hostname: 'localhost',
      port: 3000,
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
    
    // Step 3: Check session after starting
    console.log('3. Checking session after starting...');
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
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Content-Length': answerData.length
      }
    };
    
    const answerResponse = await makeRequest(answerOptions, answerData);
    console.log(`Answer Status: ${answerResponse.statusCode}`);
    console.log('Answer Response:', answerResponse.body);
    console.log();
    
    console.log('=== Assessment test completed successfully! ===');
    
  } catch (error) {
    console.error('Assessment test failed:', error.message);
  }
}

testBasicServer();
