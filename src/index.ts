const maxSubAuthorities = 15;
const maxSidLength = 'S-1-0xFFFFFFFFFFFF'.length + maxSubAuthorities * 11;

export function sidBufferToString(buf: Buffer): string {
  if (!Buffer.isBuffer(buf) || buf.length < 8 || buf[0] !== 1) {
    throw new Error('Invalid SID header');
  }
  const count = buf[1];
  if (count < 1 || count > maxSubAuthorities || buf.length !== 8 + 4 * count) {
    throw new Error('Invalid SID subauthority count or buffer length');
  }
  const identifierAuthorityValue = buf.readUIntBE(2, 6);
  const identifierAuthority =
    identifierAuthorityValue < 2 ** 32
      ? identifierAuthorityValue.toString(10)
      : `0x${buf.toString('hex', 2, 8).toUpperCase()}`;
  const subAuthorities: number[] = [];
  for (let i = 0; i < count; i++) {
    subAuthorities.push(buf.readUInt32LE(8 + 4 * i));
  }
  return `S-1-${identifierAuthority}-${subAuthorities.join('-')}`;
}

function parseDecimal(field: string): number {
  if (!/^(0|[1-9][0-9]{0,9})$/.test(field) || Number(field) >= 2 ** 32) {
    throw new Error('Invalid decimal SID component');
  }
  return Number(field);
}

function parseAuthority(field: string): number {
  if (/^0x[0-9a-f]{12}$/i.test(field)) {
    const value = Number(field);
    if (value < 2 ** 32) {
      throw new Error('Small SID authorities must be decimal');
    }
    return value;
  }
  return parseDecimal(field);
}

export function sidStringToBuffer(sid: string): Buffer {
  if (
    typeof sid !== 'string' ||
    sid.length > maxSidLength ||
    !/^S-1-/i.test(sid)
  ) {
    throw new Error('Invalid SID string');
  }
  const [authority, ...fields] = sid.slice(4).split('-');
  if (fields.length < 1 || fields.length > maxSubAuthorities) {
    throw new Error('Invalid SID subauthority count');
  }
  const identifierAuthority = parseAuthority(authority);
  const subAuthorities = fields.map(parseDecimal);
  const buf = Buffer.alloc(8 + 4 * subAuthorities.length);
  buf.writeUInt8(1, 0);
  buf.writeUInt8(subAuthorities.length, 1);
  buf.writeUIntBE(identifierAuthority, 2, 6);
  for (let i = 0; i < subAuthorities.length; i++) {
    buf.writeUInt32LE(subAuthorities[i], 8 + i * 4);
  }
  return buf;
}
