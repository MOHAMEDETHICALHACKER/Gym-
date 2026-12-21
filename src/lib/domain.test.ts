import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysToDateKey,
  buildRenewalReminderTemplate,
  calculateFeeUpdate,
  canMemberCheckIn,
  daysUntilExpiry,
  enquirySchema,
  generateInvoiceNumber,
  generateMemberCode,
  hasPermission,
  isSafeHttpUrl,
  sanitizeCsvCell,
} from './domain';

test('generateMemberCode produces uppercase VFC formatted IDs', () => {
  assert.equal(generateMemberCode(2026, '42'), 'VFC-2026-0042');
  assert.equal(generateMemberCode(2026, 'ab12cd99'), 'VFC-2026-12CD99');
});

test('generateInvoiceNumber formats date and suffix cleanly', () => {
  assert.equal(generateInvoiceNumber('2026-12-20', 'x9a1'), 'INV-20261220-X9A1');
});

test('addDaysToDateKey and daysUntilExpiry stay UTC-accurate', () => {
  assert.equal(addDaysToDateKey('2026-12-20', 30), '2027-01-19');
  assert.equal(daysUntilExpiry('2026-12-27', '2026-12-20'), 7);
  assert.equal(daysUntilExpiry('2026-12-19', '2026-12-20'), -1);
});

test('canMemberCheckIn enforces active status, expiry, and duplicate prevention', () => {
  assert.equal(
    canMemberCheckIn({ status: 'ACTIVE', expiryDate: '2027-01-10' }, false, '2026-12-20').allowed,
    true
  );
  assert.equal(
    canMemberCheckIn({ status: 'ACTIVE', expiryDate: '2027-01-10' }, true, '2026-12-20').allowed,
    false
  );
  assert.equal(
    canMemberCheckIn({ status: 'SUSPENDED', expiryDate: '2027-01-10' }, false, '2026-12-20').allowed,
    false
  );
  assert.equal(
    canMemberCheckIn({ status: 'ACTIVE', expiryDate: '2026-12-01' }, false, '2026-12-20').allowed,
    false
  );
});

test('calculateFeeUpdate updates totalPaid and pendingFee accurately', () => {
  assert.deepEqual(calculateFeeUpdate(1000, 2000, 1500, 'PARTIAL'), {
    totalPaid: 2500,
    pendingFee: 500,
  });
  assert.deepEqual(calculateFeeUpdate(2500, 500, 500, 'REFUND'), {
    totalPaid: 2000,
    pendingFee: 1000,
  });
  assert.deepEqual(calculateFeeUpdate(1000, 500, 1200, 'PAYMENT'), {
    totalPaid: 2200,
    pendingFee: 0,
  });
});

test('buildRenewalReminderTemplate returns appropriate lifecycle templates', () => {
  assert.equal(buildRenewalReminderTemplate('Asha', 'Annual', '2026-12-27', 7).label, 'Expires in 7 Days');
  assert.equal(buildRenewalReminderTemplate('Asha', 'Annual', '2026-12-23', 3).label, 'Expires in 3 Days');
  assert.equal(buildRenewalReminderTemplate('Asha', 'Annual', '2026-12-21', 1).label, 'Expires Tomorrow');
  assert.equal(buildRenewalReminderTemplate('Asha', 'Annual', '2026-12-19', -1).label, 'Membership Expired');
});

test('hasPermission enforces strict RBAC boundaries', () => {
  assert.equal(hasPermission('ADMIN', 'staff:manage'), true);
  assert.equal(hasPermission('RECEPTIONIST', 'staff:manage'), false);
  assert.equal(hasPermission('RECEPTIONIST', 'attendance:manage'), true);
  assert.equal(hasPermission('TRAINER', 'workouts:manage'), true);
  assert.equal(hasPermission('TRAINER', 'payments:manage'), false);
  assert.equal(hasPermission('MEMBER', 'member:portal'), true);
  assert.equal(hasPermission('MEMBER', 'members:manage'), false);
});

test('sanitizeCsvCell prevents formula injection', () => {
  assert.equal(sanitizeCsvCell('=SUM(A1:A2)'), `"'=SUM(A1:A2)"`);
  assert.equal(sanitizeCsvCell('Hello "World"'), '"Hello ""World"""');
});

test('isSafeHttpUrl rejects javascript and data protocols', () => {
  assert.equal(isSafeHttpUrl('https://example.com'), true);
  assert.equal(isSafeHttpUrl('/src/assets/images/logo.jpg'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeHttpUrl('//evil.com'), false);
});

test('enquirySchema validates required fields and rejects malformed input', () => {
  assert.equal(
    enquirySchema.safeParse({ fullName: 'Ravi Kumar', mobile: '+91 9876543210', email: 'ravi@example.com' }).success,
    true
  );
  assert.equal(
    enquirySchema.safeParse({ fullName: 'R', mobile: '12', email: 'bad-email' }).success,
    false
  );
});
