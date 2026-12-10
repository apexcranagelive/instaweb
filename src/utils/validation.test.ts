import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRequestsCsv,
  escapeCsvCell,
  findActiveDuplicateByUid,
  generateRequestId,
  isValidRequestId,
  isValidStatus,
  validateSubmission,
  validateUid,
} from './validation.ts';
import type { UnbanRequest } from '../types/unban.ts';

test('validateUid accepts valid 6 to 15 digit numeric UIDs and rejects invalid values', () => {
  assert.equal(validateUid('2849103745').valid, true);
  assert.equal(validateUid('  123456  ').cleaned, '123456');
  assert.equal(validateUid('').valid, false);
  assert.equal(validateUid('12345').valid, false);
  assert.equal(validateUid('1234567890123456').valid, false);
  assert.equal(validateUid('12345abc').valid, false);
  assert.equal(validateUid('123-456-789').valid, false);
});

test('validateSubmission rejects empty required fields and invalid selections', () => {
  const emptyResult = validateSubmission({
    uid: '',
    region: '',
    issueType: '',
  });
  assert.equal(emptyResult.valid, false);
  assert.ok(emptyResult.errors.uid);
  assert.ok(emptyResult.errors.region);
  assert.ok(emptyResult.errors.issueType);

  const validResult = validateSubmission({
    uid: '1984726351',
    nickname: 'BlazeKing',
    region: 'India',
    issueType: 'False / Mistaken Suspension',
    details: 'Account suspended after device switch.',
  });
  assert.equal(validResult.valid, true);
  assert.deepEqual(validResult.errors, {});
  assert.equal(validResult.sanitized.uid, '1984726351');
  assert.equal(validResult.sanitized.nickname, 'BlazeKing');
});

test('generateRequestId produces valid FFU-YYYY-XXXXXX identifiers', () => {
  const bytes = new Uint8Array([0, 1, 2, 3, 4, 5]);
  const generated = generateRequestId(new Date('2026-12-10T00:00:00Z'), bytes);
  assert.equal(isValidRequestId(generated), true);
  assert.ok(generated.startsWith('FFU-2026-'));
  assert.equal(isValidRequestId('INVALID-123'), false);
});

test('findActiveDuplicateByUid blocks Pending/Under Review duplicates but allows re-submission after Rejected', () => {
  const sampleRequests: UnbanRequest[] = [
    {
      id: '1',
      requestId: 'FFU-2026-AB12CD',
      uid: '9988776655',
      nickname: 'Alpha',
      region: 'Brazil',
      issueType: 'False / Mistaken Suspension',
      details: '',
      status: 'Pending',
      adminNote: '',
      createdAt: '2026-12-01T10:00:00Z',
      updatedAt: '2026-12-01T10:00:00Z',
    },
    {
      id: '2',
      requestId: 'FFU-2026-EF34GH',
      uid: '1122334455',
      nickname: 'Beta',
      region: 'India',
      issueType: 'Hacked or Compromised Account',
      details: '',
      status: 'Rejected',
      adminNote: 'Insufficient evidence',
      createdAt: '2026-12-01T10:00:00Z',
      updatedAt: '2026-12-02T10:00:00Z',
    },
  ];

  assert.equal(findActiveDuplicateByUid(sampleRequests, '9988776655')?.requestId, 'FFU-2026-AB12CD');
  assert.equal(findActiveDuplicateByUid(sampleRequests, '1122334455'), undefined);
});

test('escapeCsvCell neutralizes spreadsheet formula injection and properly quotes commas/quotes', () => {
  assert.equal(escapeCsvCell('=CMD|"/C calc"!A0'), `"'=CMD|""/C calc""!A0"`);
  assert.equal(escapeCsvCell('+1+1'), `'+1+1`);
  assert.equal(escapeCsvCell('Hello, "Player"'), `"Hello, ""Player"""`);
  assert.equal(escapeCsvCell('NormalText'), 'NormalText');
});

test('buildRequestsCsv builds headers and rows cleanly', () => {
  const csv = buildRequestsCsv([
    {
      id: '1',
      requestId: 'FFU-2026-XY98ZW',
      uid: '7744112233',
      nickname: 'Viper',
      region: 'MENA',
      issueType: 'False / Mistaken Suspension',
      details: 'Clean account, never used mods.',
      status: 'Approved',
      adminNote: 'Verified ownership',
      createdAt: '2026-12-09T12:00:00Z',
      updatedAt: '2026-12-10T01:00:00Z',
    },
  ]);

  const lines = csv.split('\r\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[0].startsWith('Request ID,Free Fire UID,'));
  assert.ok(lines[1].includes('FFU-2026-XY98ZW,7744112233,Viper,MENA'));
});

test('isValidStatus accepts only the four allowed request statuses', () => {
  assert.equal(isValidStatus('Pending'), true);
  assert.equal(isValidStatus('Under Review'), true);
  assert.equal(isValidStatus('Approved'), true);
  assert.equal(isValidStatus('Rejected'), true);
  assert.equal(isValidStatus('Unbanned'), false);
});
