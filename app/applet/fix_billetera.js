const fs = require('fs');
let file = 'src/components/views/BilleteraView.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content
  .replace(/\$?\$\{member\.availableBalance\.toFixed\(2\)\}\s*USD/g, '${formatCOP(member.availableBalance)}')
  .replace(/\$?\$\{payoutVal\.toFixed\(2\)\}\s*USD/g, '${formatCOP(payoutVal)}')
  .replace(/\$?\$\{remainingBal\}\s*USD/g, '${formatCOP(Number(remainingBal))}')
  .replace(/\$\{(\w+)\.availableBalance\.toFixed\(2\)\}\s*USD/g, '{formatCOP($1.availableBalance)}')
  .replace(/\$\{(\w+)\.totalEarned\.toFixed\(2\)\}\s*USD/g, '{formatCOP($1.totalEarned)}')
  .replace(/\$\{(totalWaitingPayouts|totalPendingFormalPayouts|totalPaidToVendors|todayEarnings|totalSellerBalances)\.toFixed\(2\)\}\s*USD/g, '{formatCOP($1)}')
  .replace(/\$\{(req|activeSelectedHistoryItem|selectedProcessingReq|directPayoutMember|selectedVoucherWithdrawal|deletingItem)\.amount\.toFixed\(2\)\}\s*USD/g, '{formatCOP($1.amount)}')
  .replace(/\$\{(currentMember)\.availableBalance\.toFixed\(2\)\}\s*USD/g, '{formatCOP($1.availableBalance)}')
  .replace(/\$\{(currentMember)\.totalEarned\.toFixed\(2\)\}\s*USD/g, '{formatCOP($1.totalEarned)}')
  .replace(/\$([0-9\.]+)\s*USD/g, '$$50.000 COP')
  .replace(/MONTO A RETIRAR \(USD\)/g, 'MONTO A RETIRAR (COP)')
  .replace(/MONTO A TRANSFERIR \(USD\)/g, 'MONTO A TRANSFERIR (COP)')
  .replace(/Restante tras pago:\s*\$\{\(directPayoutMember\.availableBalance\s*-\s*\(parseFloat\(directPayoutAmount\)\s*\|\|\s*0\)\)\.toFixed\(2\)\}\s*USD/g, 'Restante tras pago: {formatCOP(directPayoutMember.availableBalance - (parseFloat(directPayoutAmount) || 0))}')
  .replace(/💵 \*Monto:\*\s*\$\$\{selectedVoucherWithdrawal\.amount\.toFixed\(2\)\}\s*USD/g, '💵 *Monto:* {formatCOP(selectedVoucherWithdrawal.amount)}')
  .replace(/Saldo actual en billetera:\s*\$\{directPayoutMember\.availableBalance\.toFixed\(2\)\}\s*USD/g, 'Saldo actual en billetera: {formatCOP(directPayoutMember.availableBalance)}')
  .replace(/\[#\$\{m\.affiliateNumber\}\]\s*\{m\.name\}\s*—\s*\$\$\{m\.availableBalance\.toFixed\(2\)\}\s*USD/g, '[#{m.affiliateNumber}] {m.name} — {formatCOP(m.availableBalance)}')
  .replace(/al eliminarla el dinero\s*\(\s*\$\$\{deletingItem\.amount\.toFixed\(2\)\}\s*USD\s*\)/g, 'al eliminarla el dinero ({formatCOP(deletingItem.amount)})');

// General catch-all for remaining `$X.XX USD` patterns in BilleteraView
content = content.replace(/\$([0-9\.,]+)\s*USD/g, '$1 COP');

fs.writeFileSync(file, content, 'utf8');
console.log('BilleteraView updated successfully.');
