const fs = require('fs');

let file;

// 1. TokenReservationModal.tsx
file = 'src/components/patient/TokenReservationModal.tsx';
let code = fs.readFileSync(file, 'utf8');
code = code.replace(/ \/ Razorpay/g, '');
fs.writeFileSync(file, code, 'utf8');

// 2. SuperAdminDashboard.tsx
file = 'src/components/admin/SuperAdminDashboard.tsx';
code = fs.readFileSync(file, 'utf8');
code = code.replace(/Razorpay vs Internal Ledger/g, 'Cashfree vs Internal Ledger');
code = code.replace(/Every Razorpay captured/g, 'Every Cashfree captured');
code = code.replace(/with Razorpay reference/g, 'with Cashfree reference');
fs.writeFileSync(file, code, 'utf8');

// 3. types/index.ts
file = 'src/types/index.ts';
code = fs.readFileSync(file, 'utf8');
code = code.replace(/'razorpay' \| /g, '');
fs.writeFileSync(file, code, 'utf8');

