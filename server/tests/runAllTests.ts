import { runAllBetaCodeTests } from './betaCodeTest';
import { runAllSMSTests } from './smsRetryTest';
import { runAllStripeTests } from './stripeWebhookTest';

interface TestSuiteResult {
  name: string;
  passed: boolean;
  error?: string;
}

async function runTestSuite(
  name: string,
  testFn: () => Promise<void>
): Promise<TestSuiteResult> {
  try {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`Running: ${name}`);
    console.log('='.repeat(60));
    
    await testFn();
    
    return {
      name,
      passed: true
    };
  } catch (error: any) {
    return {
      name,
      passed: false,
      error: error.message
    };
  }
}

async function main() {
  console.log('╔═══════════════════════════════════════════════════════════╗');
  console.log('║       PARDNA WEEK 1-2 ROLLOUT TEST SUITE                 ║');
  console.log('║                                                            ║');
  console.log('║  Running comprehensive tests for production readiness     ║');
  console.log('╚═══════════════════════════════════════════════════════════╝\n');
  
  console.log('📋 Test Plan:');
  console.log('   1. Beta Code Redemption (validation, race conditions)');
  console.log('   2. SMS Retry Mechanism (exponential backoff)');
  console.log('   3. Stripe Webhook Validation (payment success/failure)\n');
  
  const results: TestSuiteResult[] = [];
  
  // Run all test suites
  const betaCodeResult = await runTestSuite(
    'Beta Code Redemption Tests',
    runAllBetaCodeTests
  );
  results.push(betaCodeResult);
  
  const smsResult = await runTestSuite(
    'SMS Retry Mechanism Tests',
    runAllSMSTests
  );
  results.push(smsResult);
  
  const stripeResult = await runTestSuite(
    'Stripe Webhook Tests',
    runAllStripeTests
  );
  results.push(stripeResult);
  
  // Print final summary
  console.log('\n\n' + '╔' + '═'.repeat(68) + '╗');
  console.log('║' + ' '.repeat(22) + 'FINAL TEST SUMMARY' + ' '.repeat(28) + '║');
  console.log('╚' + '═'.repeat(68) + '╝\n');
  
  let totalPassed = 0;
  let totalFailed = 0;
  
  results.forEach(result => {
    const icon = result.passed ? '✅' : '❌';
    console.log(`${icon} ${result.name}`);
    if (result.error) {
      console.log(`   Error: ${result.error}`);
    }
    
    if (result.passed) totalPassed++;
    else totalFailed++;
  });
  
  console.log('\n' + '═'.repeat(70));
  console.log(`Total Suites: ${results.length} | Passed: ${totalPassed} | Failed: ${totalFailed}`);
  console.log('═'.repeat(70) + '\n');
  
  if (totalFailed > 0) {
    console.log('❌ WEEK 1-2 ROLLOUT: NOT READY');
    console.log('   Fix failing tests before deploying to production.');
    console.log('   Review test output above for details.\n');
    process.exit(1);
  } else {
    console.log('✅ WEEK 1-2 ROLLOUT: READY FOR PRODUCTION');
    console.log('   All critical bug fixes validated.');
    console.log('   Proceed with beta user invitations.\n');
    
    console.log('📊 Next Steps:');
    console.log('   1. Generate beta invite codes via Admin Dashboard');
    console.log('   2. Distribute codes to 10-50 beta users');
    console.log('   3. Monitor metrics via WEEK_1-2_METRICS.md guide');
    console.log('   4. Review daily analytics at /admin dashboard\n');
    
    process.exit(0);
  }
}

// Run all tests
main().catch(error => {
  console.error('Fatal error running test suite:', error);
  process.exit(1);
});
