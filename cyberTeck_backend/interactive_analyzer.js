// Simple interactive code analyzer
const http = require('http');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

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

async function analyzeCode(code, userId = 'amall') {
  try {
    console.log('\n🔍 Analyzing code...\n');
    
    // Send as raw text (most reliable)
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/code_checker/analyze-any',
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
        'Content-Length': Buffer.byteLength(code, 'utf8')
      }
    };
    
    const response = await makeRequest(options, code);
    
    if (response.statusCode === 200) {
      const result = JSON.parse(response.body);
      
      console.log('✅ Analysis Complete!\n');
      console.log('📊 Results:');
      console.log(`   📝 Lines checked: ${result.code_analysis.lines_checked}`);
      console.log(`   💰 Cost: $${result.code_analysis.cost}`);
      console.log(`   🌐 Language: ${result.security_analysis.language_detected}`);
      console.log(`   ⚠️  Risk Level: ${result.security_analysis.risk_level}`);
      console.log(`   🔍 Vulnerabilities: ${result.security_analysis.total_vulnerabilities}`);
      
      if (result.security_analysis.vulnerabilities.length > 0) {
        console.log('\n🚨 Security Issues:');
        result.security_analysis.vulnerabilities.forEach((vuln, index) => {
          console.log(`   ${index + 1}. ${vuln.type} (${vuln.severity})`);
          console.log(`      Line ${vuln.line}: ${vuln.code_snippet.substring(0, 60)}...`);
          console.log(`      📝 ${vuln.description}`);
        });
      }
      
      if (result.security_analysis.recommendations.length > 0) {
        console.log('\n💡 Recommendations:');
        result.security_analysis.recommendations.forEach((rec, index) => {
          console.log(`   ${index + 1}. ${rec}`);
        });
      }
      
      console.log('\n📈 Usage Summary:');
      console.log(`   Total checks: ${result.usage_summary.checks_count}`);
      console.log(`   Total lines: ${result.usage_summary.total_lines_checked}`);
      console.log(`   Total cost: $${result.usage_summary.total_cost}`);
      
    } else {
      console.log('❌ Analysis failed:', response.body);
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  }
}

function showMenu() {
  console.log('\n🚀 Code Analyzer Menu:');
  console.log('1. Paste code directly');
  console.log('2. Analyze from file');
  console.log('3. Quick test with sample code');
  console.log('4. Exit');
  console.log('\nChoose option (1-4):');
}

async function handleChoice(choice) {
  switch(choice.trim()) {
    case '1':
      console.log('\n📝 Paste your code (press Enter twice when done):');
      let code = '';
      let lineCount = 0;
      
      const codeReader = readline.createInterface({
        input: process.stdin,
        output: process.stdout
      });
      
      codeReader.on('line', (line) => {
        if (line.trim() === '' && lineCount > 0) {
          codeReader.close();
        } else {
          code += line + '\n';
          lineCount++;
        }
      });
      
      codeReader.on('close', async () => {
        await analyzeCode(code);
        showMenu();
        askForChoice();
      });
      break;
      
    case '2':
      console.log('\n📁 Enter file path:');
      rl.question('File path: ', async (filePath) => {
        try {
          const fs = require('fs');
          const fileCode = fs.readFileSync(filePath.trim(), 'utf8');
          await analyzeCode(fileCode);
        } catch (error) {
          console.log('❌ Error reading file:', error.message);
        }
        showMenu();
        askForChoice();
      });
      break;
      
    case '3':
      const sampleCode = `// Sample JavaScript code with some issues
function processData(input) {
  eval(input); // 🚨 Security issue!
  
  const password = "secret123"; // 🚨 Hardcoded password
  const apiKey = "sk-123456"; // 🚨 Hardcoded API key
  
  return input.toUpperCase();
}

const userInput = "console.log('hacked!')";
processData(userInput);`;
      
      console.log('\n🧪 Analyzing sample code with security issues...\n');
      await analyzeCode(sampleCode);
      showMenu();
      askForChoice();
      break;
      
    case '4':
      console.log('\n👋 Goodbye!');
      rl.close();
      process.exit(0);
      break;
      
    default:
      console.log('❌ Invalid choice. Please try again.');
      showMenu();
      askForChoice();
  }
}

function askForChoice() {
  rl.question('', handleChoice);
}

// Start the application
console.log('🎯 Welcome to Interactive Code Analyzer!');
console.log('This tool helps you analyze any code easily.\n');

showMenu();
askForChoice();
