import { describe, expect, it } from 'vitest';
import { canonicalJson } from '../index.js';

describe('canonicalJson', () => {
  it('anahtarları sıralar, undefined atlar, dizideki undefined null olur', () => {
    expect(
      canonicalJson({ b: 1, a: { d: undefined, c: [1, undefined, 'x'] }, e: null, f: true }),
    ).toBe('{"a":{"c":[1,null,"x"]},"b":1,"e":null,"f":true}');
    expect(canonicalJson(undefined)).toBe('null');
  });
  it('sonlu olmayan sayı ve desteklenmeyen tip için hata verir', () => {
    expect(() => canonicalJson({ a: Number.NaN })).toThrow('CANONICAL_NON_FINITE');
    expect(() => canonicalJson({ a: () => 1 })).toThrow('CANONICAL_UNSUPPORTED');
  });
});
