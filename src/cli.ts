import { sidBufferToString, sidStringToBuffer } from './index';

/* tslint:disable:no-console */

// Two hex digits per byte for the header and up to 15 subauthorities.
const maxSidHexLength = 2 * (8 + 15 * 4);

export function usage(exitCode = 0): never {
  console[exitCode ? 'error' : 'log'](`Usage:
    sid <sid-string ...>
    sid -h | --help
Example:
    sid S-1-5-32-544
    sid 01020000000000052000000020020000
    sid '01020000 00000005 20000000 20020000'
`);
  process.exit(exitCode);
}

export function main(args: string[]): void {
  if (args.length === 0) {
    console.error(`Missing argument: 'sid-string'`);
    usage(1);
  }
  if (args.find((arg) => ['-h', '--help'].includes(arg))) {
    usage();
  }
  for (const input of args) {
    try {
      if (/^S/i.test(input)) {
        console.log(sidStringToBuffer(input).toString('hex').toUpperCase());
      } else {
        const hex = input.replace(/\s/g, '');
        if (
          hex.length > maxSidHexLength ||
          hex.length % 2 !== 0 ||
          !/^[0-9a-f]+$/i.test(hex)
        ) {
          throw new Error('Invalid SID hex string');
        }
        console.log(sidBufferToString(Buffer.from(hex, 'hex')));
      }
    } catch (e) {
      console.error(`Error converting '${input}': ${(e as Error).message}`);
      process.exit(2);
    }
  }
}
