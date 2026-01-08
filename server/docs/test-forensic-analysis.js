// Test forensic analysis functionality
const fs = require('fs');
const path = require('path');
const { performForensicAnalysis } = require('./utils/aiUtils');

async function testForensicAnalysis() {
  try {
    console.log('Testing forensic analysis...');
    
    // Test with a sample PDF file (you would replace this with actual document data)
    const samplePDFPath = path.join(__dirname, 'test-files', 'sample-document.pdf');
    
    // Create test directory if it doesn't exist
    const testDir = path.join(__dirname, 'test-files');
    if (!fs.existsSync(testDir)) {
      fs.mkdirSync(testDir);
    }
    
    // Create a sample document buffer (in real implementation, this would be the actual file)
    const sampleBuffer = Buffer.from('This is a sample document for testing forensic analysis capabilities. It contains text that would be analyzed for authenticity.', 'utf8');
    
    // Test forensic analysis
    const result = await performForensicAnalysis(
      sampleBuffer,
      'sample-document.pdf',
      'legal-document'
    );
    
    console.log('Forensic Analysis Result:');
    console.log('========================');
    console.log(`Score: ${result.score}/100`);
    console.log(`Verdict: ${result.verdict}`);
    console.log('Reasons:');
    result.reasons.forEach((reason, index) => {
      console.log(`  ${index + 1}. ${reason}`);
    });
    
    if (result.recommendations && result.recommendations.length > 0) {
      console.log('Recommendations:');
      result.recommendations.forEach((rec, index) => {
        console.log(`  ${index + 1}. ${rec}`);
      });
    }
    
    console.log('\nNote: This test used fallback analysis due to missing API key.');
    console.log('In production, with a valid GEMINI_API_KEY, the analysis would be more comprehensive.');
    
    console.log('Test completed successfully');
  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

// Run the test
testForensicAnalysis();