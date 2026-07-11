// Quick test script - run with: node test.js
import { runInvestmentAgent } from './agent/workflow.js';
import dotenv from 'dotenv';
dotenv.config();

console.log('Testing with Apple...');
console.log('Model: gemini-2.0-flash-lite\n');

try {
  const result = await runInvestmentAgent('Apple', (step) => {
    console.log('✅ Step done:', step.label);
  });

  console.log('\n=== RESULT ===');
  console.log('Company:', result.company);
  console.log('Recommendation:', result.recommendation);
  console.log('Confidence:', result.confidenceScore + '%');
  console.log('Decision:', result.decision);
  console.log('\nBull Case:', result.bullCase);
  console.log('Bear Case:', result.bearCase);
  console.log('\n--- Research ---');
  console.log(result.research?.slice(0, 500) + '...');
} catch (err) {
  console.error('ERROR:', err.message);
}
