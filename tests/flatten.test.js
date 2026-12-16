import { flattenValues } from '../lib/flatten.js';

test('retains leaf arrays, nested indices, empty containers and null values', () => {
  expect({ ...flattenValues({ a: [{ b: 2 }], empty: {}, list: [], nil: null }) }).toEqual({
    'a[0].b': 2, empty: {}, list: [], nil: null,
  });
});

test('preserves literal prototype-related keys without changing object prototypes', () => {
  const values = JSON.parse('{"__proto__":{"polluted":true},"constructor":{"prototype":{"example":1}}}');
  const before = structuredClone(values);
  const result = flattenValues(values);
  expect(Object.getPrototypeOf(result)).toBeNull();
  expect(result['__proto__.polluted']).toBe(true);
  expect(Object.prototype.polluted).toBeUndefined();
  expect(values).toEqual(before);
});

test('rejects cyclic and ambiguous paths with explicit diagnostics', () => {
  const cycle = {};
  cycle.self = cycle;
  expect(() => flattenValues(cycle)).toThrow(/Cyclic/);
  expect(() => flattenValues({ 'a.b': 1, a: { b: 2 } })).toThrow(/Ambiguous/);
});
