import fs from 'fs';

let content = fs.readFileSync('src/server/paymentService.ts', 'utf8');

// Remove import Razorpay from 'razorpay';
content = content.replace(/import Razorpay from 'razorpay';\n/, '');

// Remove all Razorpay instance and properties
content = content.replace(/  private razorpayInstance: .*;\n/, '');
content = content.replace(/  private currentKeyId: .*;\n/, '');
content = content.replace(/  private currentKeySecret: .*;\n/, '');

// We will just rewrite the class completely for Cashfree ONLY.
