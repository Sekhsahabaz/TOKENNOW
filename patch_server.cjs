const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Remove Razorpay headers
code = code.replace(/'x-razorpay-signature', 'x-razorpay-event-id', /g, '');

// We want to slice out lines from `// Create / Retrieve Gateway Payment Order for a reserved token`
// down to the end of `app.post(['/api/webhooks/razorpay', '/api/webhooks/payment']...});`

const startIndex = code.indexOf('// Create / Retrieve Gateway Payment Order for a reserved token');
if (startIndex !== -1) {
    const endStr = `app.post(['/api/webhooks/razorpay', '/api/webhooks/payment']`;
    let endIndex = code.indexOf(endStr, startIndex);
    if (endIndex !== -1) {
        // Find the closing brace for the webhook
        // We know the webhook ends right before `// Patient Personal Payment History & Receipts`
        const nextEndpointIndex = code.indexOf('// Patient Personal Payment History & Receipts', endIndex);
        if (nextEndpointIndex !== -1) {
             const pre = code.substring(0, startIndex);
             const post = code.substring(nextEndpointIndex);
             
             // BUT we need to keep `mark-failed` endpoint which is between them!
             // Ah actually I can just extract mark-failed.
             
             let toReplace = code.substring(startIndex, nextEndpointIndex);
             const markFailedRegex = /\/\/ Mark Payment as explicitly Failed.*?\}\);\n/s;
             const markFailedMatch = toReplace.match(markFailedRegex);
             
             let markFailedCode = markFailedMatch ? markFailedMatch[0] : '';
             
             code = pre + '\n' + markFailedCode + '\n' + post;
        }
    }
}

// Remove test payment simulate logic in Cashfree verify endpoint
// It is around `if (!cfStatus.isPaid && req.body.simulateTestPayment && paymentService.getCashfreeEnv() === 'TEST') {`
const testPaymentRegex = /if \(!cfStatus\.isPaid && req\.body\.simulateTestPayment && paymentService\.getCashfreeEnv\(\) === 'TEST'\) \{[\s\S]*?\}\n/;
code = code.replace(testPaymentRegex, '');

fs.writeFileSync('server.ts', code, 'utf8');
