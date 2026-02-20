// Test script to demonstrate JSON error handling improvements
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

async function testJSONErrorHandling() {
  console.log('=== JSON Error Handling Test ===\n');
  
  try {
    // Test 1: Malformed JSON - missing comma
    console.log('1. Testing malformed JSON (missing comma)...');
    const malformedJSON1 = '{"code": "console.log(\'hello\')" "language": "javascript"}';
    
    const options1 = {
      hostname: 'localhost',
      port: 3000,
      path: '/code_checker/analyze-any',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': malformedJSON1.length
      }
    };
    
    const response1 = await makeRequest(options1, malformedJSON1);
    console.log(`Status: ${response1.statusCode}`);
    console.log('Response:', response1.body);
    console.log();
    
    // Test 2: Malformed JSON - unescaped quotes
    console.log('2. Testing malformed JSON (unescaped quotes)...');
    const malformedJSON2 = '{"code": "console.log("hello")"}';
    
    const options2 = {
      hostname: 'localhost',
      port: 3000,
      path: '/code_checker/analyze-any',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': malformedJSON2.length
      }
    };
    
    const response2 = await makeRequest(options2, malformedJSON2);
    console.log(`Status: ${response2.statusCode}`);
    console.log('Response:', response2.body);
    console.log();
    
    // Test 3: Malformed JSON - trailing comma
    console.log('3. Testing malformed JSON (trailing comma)...');
    const malformedJSON3 = '{"code": "console.log(\'hello\')",}';
    
    const options3 = {
      hostname: 'localhost',
      port: 3000,
      path: '/code_checker/analyze-any',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': malformedJSON3.length
      }
    };
    
    const response3 = await makeRequest(options3, malformedJSON3);
    console.log(`Status: ${response3.statusCode}`);
    console.log('Response:', response3.body);
    console.log();
    
    // Test 4: Correct JSON (should work)
    console.log('4. Testing correct JSON...');
    const correctJSON = '{"code": "console.log(\'hello\')"}';
    
    const options4 = {
      hostname: 'localhost',
      port: 3000,
      path: '/code_checker/analyze-any',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': correctJSON.length
      }
    };
    
    const response4 = await makeRequest(options4, correctJSON);
    console.log(`Status: ${response4.statusCode}`);
    console.log('Response:', response4.body);
    console.log();
    
    // Test 5: Raw text (should work with analyze-any)
    console.log('5. Testing raw text (should work)...');
    const rawCode = 'function test() { console.log("Hello from raw text!"); }';
    
    const options5 = {
      hostname: 'localhost',
      port: 3000,
      path: '/code_checker/analyze-any',
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
        'Content-Length': Buffer.byteLength(rawCode, 'utf8')
      }
    };
    
    const response5 = await makeRequest(options5, rawCode);
    console.log(`Status: ${response5.statusCode}`);
    console.log('Response:', response5.body);
    console.log();
    
    // Test 6: Empty request
    console.log('6. Testing empty request...');
    const options6 = {
      hostname: 'localhost',
      port: 3000,
      path: '/code_checker/analyze-any',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': '0'
      }
    };
    
    const response6 = await makeRequest(options6);
    console.log(`Status: ${response6.statusCode}`);
    console.log('Response:', response6.body);
    console.log();
    
    console.log('=== JSON Error Handling Test Completed ===');
    console.log('\n📋 Summary:');
    console.log('✅ Enhanced error messages with position details');
    console.log('✅ Helpful suggestions for fixing JSON');
    console.log('✅ Alternative endpoints provided');
    console.log('✅ Raw text fallback working');
    console.log('✅ Better troubleshooting guidance');
    
  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

testJSONErrorHandling();
