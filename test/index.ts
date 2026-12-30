import test from 'ava';
import { sidBufferToString, sidStringToBuffer } from '../src';

test('sidBufferToString', (t) => {
  const sidBuffer = Buffer.from(
    '010500000000000515000000A065CF7E784B9B5FE77C8770091C0100',
    'hex',
  );
  const sidString = 'S-1-5-21-2127521184-1604012920-1887927527-72713';
  t.is(sidBufferToString(sidBuffer), sidString);
});

test('sidBufferToString with identity authority > 2 ** 32', (t) => {
  const sidBuffer = Buffer.from(
    '010500010000000015000000A065CF7E784B9B5FE77C8770091C0100',
    'hex',
  );
  const sidString =
    'S-1-0x000100000000-21-2127521184-1604012920-1887927527-72713';
  t.is(sidBufferToString(sidBuffer), sidString);
});

test('sidStringToBuffer', (t) => {
  const sidString = 'S-1-5-21-2127521184-1604012920-1887927527-72713';
  const sidBuffer = Buffer.from(
    '010500000000000515000000A065CF7E784B9B5FE77C8770091C0100',
    'hex',
  );
  t.deepEqual(sidStringToBuffer(sidString), sidBuffer);
});

test('sidStringToBuffer with hex identity authority', (t) => {
  const sidString =
    'S-1-0x000100000000-21-2127521184-1604012920-1887927527-72713';
  const sidBuffer = Buffer.from(
    '010500010000000015000000A065CF7E784B9B5FE77C8770091C0100',
    'hex',
  );
  t.deepEqual(sidStringToBuffer(sidString), sidBuffer);
});

test('preserves SID bytes at authority and subauthority boundaries', (t) => {
  const vectors = [
    ['S-1-0-0', '010100000000000000000000'],
    ['S-1-5-32-544', '01020000000000052000000020020000'],
    ['S-1-4294967295-4294967295', '01010000ffffffffffffffff'],
    ['S-1-0x000100000000-1', '010100010000000001000000'],
    ['S-1-0xFFFFFFFFFFFF' + '-4294967295'.repeat(15), '010f' + 'ff'.repeat(66)],
  ];
  for (const [sid, hex] of vectors) {
    const bytes = Buffer.from(hex, 'hex');
    t.deepEqual(sidStringToBuffer(sid), bytes);
    t.is(sidBufferToString(bytes), sid);
  }
  t.is(
    sidBufferToString(sidStringToBuffer('s-1-0xabcdef123456-1')),
    'S-1-0xABCDEF123456-1',
  );
});

test('rejects malformed SID strings without coercing numeric fields', (t) => {
  for (const sid of [
    'X-1-5-1',
    'S-2-5-1',
    'S-1-5',
    'S-1-5-',
    'S-1--1',
    'S-1-012-1',
    'S-1-5-01',
    'S-1-5-example',
    'S-1-5-1abc',
    'S-1-5-1\n',
    'S-1-5-+1',
    'S-1-5-1.5',
    'S-1-5--1',
    'S-1-4294967296-1',
    'S-1-5-4294967296',
    'S-1-0x000000000005-1',
    'S-1-0x100000000-1',
    'S-1-0xFFFFFFFFFFFFF-1',
    'S-1-0xFFFFFFFFFFFZ-1',
    'S-1-5' + '-1'.repeat(16),
    'S-1-5-' + '1'.repeat(200),
  ]) {
    t.throws(() => sidStringToBuffer(sid), { message: /SID/ }, sid);
  }
});

test('rejects invalid headers, counts, truncation and extra bytes', (t) => {
  for (const hex of [
    '',
    '0101',
    '020100000000000501000000',
    '0100000000000005',
    '0110000000000005' + '01000000'.repeat(16),
    '0101000000000005010000',
    '01010000000000050100000000',
    '010200000000000501000000',
  ]) {
    t.throws(
      () => sidBufferToString(Buffer.from(hex, 'hex')),
      { message: /SID/ },
      hex,
    );
  }
});
