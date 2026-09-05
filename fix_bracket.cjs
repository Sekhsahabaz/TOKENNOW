const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// The botched mark-failed endpoint probably looks like this:
// // Mark Payment as explicitly Failed (User cancelled or gateway dropped)
// app.post('/api/payments/mark-failed', (req, res) => {
// ...
//     if (order.status === 'CAPTURED') {
//       return res.status(400).json({ error: 'Cannot mark an already captured payment order as failed.' });

const startIndex = code.indexOf('// Mark Payment as explicitly Failed');
const nextEndpoint = code.indexOf('// Patient Personal Payment History & Receipts', startIndex);

if (startIndex !== -1 && nextEndpoint !== -1) {
  const goodMarkFailed = `// Mark Payment as explicitly Failed (User cancelled or gateway dropped)
app.post('/api/payments/mark-failed', (req, res) => {
  const { paymentOrderId, tokenId, reason } = req.body;
  const authReq = req as AuthenticatedRequest;
  const db = readDb();

  const order = db.paymentOrders.find(o => o.id === paymentOrderId || (tokenId && o.tokenId === tokenId));
  if (order) {
    if (order.status === 'CAPTURED') {
      return res.status(400).json({ error: 'Cannot mark an already captured payment order as failed.' });
    }

    if (authReq.user && normalizeRole(authReq.user.role) !== 'ADMIN') {
      const isOwner = (order.patientUserId && order.patientUserId === authReq.user.id) ||
                      (order.patientPhone && authReq.user.phone && order.patientPhone.replace(/\\D/g, '').slice(-10) === authReq.user.phone.replace(/\\D/g, '').slice(-10));
      if (!isOwner) {
        return res.status(403).json({ error: 'Access Denied: You do not own this payment order.' });
      }
    }

    order.status = 'FAILED';
    order.failureReason = reason || 'PAYMENT_FAILED_BY_USER';
    order.updatedAt = new Date().toISOString();
    writeDb(db);
  }

  res.json({ success: true, message: 'Payment marked as failed' });
});

`;
  code = code.substring(0, startIndex) + goodMarkFailed + code.substring(nextEndpoint);
}

// Remove the extra '}' at the end of the file
code = code.replace(/}\n$/, '');

fs.writeFileSync('server.ts', code, 'utf8');

