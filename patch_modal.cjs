const fs = require('fs');
let code = fs.readFileSync('src/components/patient/TokenReservationModal.tsx', 'utf8');

// Remove simulateTestPayment: simulateTest, from TokenReservationModal
code = code.replace(/simulateTestPayment: simulateTest,?\n?/g, '');
// Change signature of checkCashfreeStatusDirect
code = code.replace(/const checkCashfreeStatusDirect = async \(simulateTest = false\) => \{/g, 'const checkCashfreeStatusDirect = async () => {');
// Find usages of checkCashfreeStatusDirect(true) and remove the true argument
code = code.replace(/checkCashfreeStatusDirect\(true\)/g, 'checkCashfreeStatusDirect()');

// There might be buttons for "Simulate Test Payment", let's remove them.
const simulateButtonRegex = /<Button[^>]*onClick=\{\(\) => checkCashfreeStatusDirect\(true\)\}[^>]*>[\s\S]*?<\/Button>/g;
code = code.replace(simulateButtonRegex, '');

fs.writeFileSync('src/components/patient/TokenReservationModal.tsx', code, 'utf8');
