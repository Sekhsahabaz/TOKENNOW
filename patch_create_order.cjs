const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(/const \{ paymentOrder \} = await paymentService\.createGatewayOrder\(\{/g, 'const { paymentOrder } = await paymentService.createCashfreeOrder({');

code = code.replace(/keyId: paymentService\.getPublicKey\(\),/g, "keyId: 'cashfree_only_no_key',");

fs.writeFileSync('server.ts', code, 'utf8');
