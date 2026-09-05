const fs = require('fs');
let code = fs.readFileSync('src/components/patient/TokenReservationModal.tsx', 'utf8');

const simulateButtonRegex = /\{\/\* Test Mode Instant Verification \*\/\}[\s\S]*?id="btn-simulate-test-cashfree"[\s\S]*?<\/button>\s*\)\}/g;
code = code.replace(simulateButtonRegex, '');

fs.writeFileSync('src/components/patient/TokenReservationModal.tsx', code, 'utf8');

let apiCode = fs.readFileSync('src/utils/api.ts', 'utf8');
apiCode = apiCode.replace(/simulateTestPayment\?: boolean;\n/g, '');
fs.writeFileSync('src/utils/api.ts', apiCode, 'utf8');
