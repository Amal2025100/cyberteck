// Test assessment endpoints without authentication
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

async function testAssessmentNoAuth() {
  console.log('=== Testing Assessment Endpoints (No Auth) ===\n');
  
  try {
    const playerId = 1;
    
    // Step 1: Check session status before starting
    console.log('1. Checking session status before starting...');
    const sessionOptions = {
      hostname: 'localhost',
      port: 3000,
      path: `/assessment/session?player_id=${playerId}`,
      method: 'GET'
    };
    
    const sessionResponse = await makeRequest(sessionOptions);
    console.log(`Session Check Status: ${sessionResponse.statusCode}`);
    console.log('Session Response:', sessionResponse.body);
    console.log();
    
    // Step 2: Start assessment
    console.log('2. Starting assessment...');
    const startData = JSON.stringify({
      player_id: playerId
    });
    
    const startOptions = {
      hostname: 'localhost',
      port: 3000,
      path: '/assessment/start',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': startData.length
      }
    };
    
    const startResponse = await makeRequest(startOptions, startData);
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
      is_correct: true,
      player_id: playerId
    });
    
    const answerOptions = {
      hostname: 'localhost',
      port: 3000,
      path: '/assessment/answer/question',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': answerData.length
      }
    };
    
    const answerResponse = await makeRequest(answerOptions, answerData);
    console.log(`Answer Status: ${answerResponse.statusCode}`);
    console.log('Answer Response:', answerResponse.body);
    console.log();
    
    // Step 5: Submit another question answer
    console.log('5. Submitting another question answer...');
    const answerData2 = JSON.stringify({
      is_correct: false,
      player_id: playerId
    });
    
    const answerResponse2 = await makeRequest(answerOptions, answerData2);
    console.log(`Answer Status: ${answerResponse2.statusCode}`);
    console.log('Answer Response:', answerResponse2.body);
    console.log();
    
    // Step 6: Submit third question answer (should move to scenarios)
    console.log('6. Submitting third question answer...');
    const answerData3 = JSON.stringify({
      is_correct: true,
      player_id: playerId
    });
    
    const answerResponse3 = await makeRequest(answerOptions, answerData3);
    console.log(`Answer Status: ${answerResponse3.statusCode}`);
    console.log('Answer Response:', answerResponse3.body);
    console.log();
    
    // Step 7: Submit scenario answer
    console.log('7. Submitting scenario answer...');
    const scenarioData = JSON.stringify({
      chosen_option: 'A',
      player_id: playerId
    });
    
    const scenarioOptions = {
      hostname: 'localhost',
      port: 3000,
      path: '/assessment/answer/scenario',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': scenarioData.length
      }
    };
    
    const scenarioResponse = await makeRequest(scenarioOptions, scenarioData);
    console.log(`Scenario Status: ${scenarioResponse.statusCode}`);
    console.log('Scenario Response:', scenarioResponse.body);
    console.log();
    
    // Step 8: Final session check
    console.log('8. Final session check...');
    const sessionResponse3 = await makeRequest(sessionOptions);
    console.log(`Session Check Status: ${sessionResponse3.statusCode}`);
    console.log('Session Response:', sessionResponse3.body);
    
    console.log('\n=== Assessment test completed successfully! ===');
    
  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

testAssessmentNoAuth();
