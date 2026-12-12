/*
 * Copyright Astrivant contributors.
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Flatten bounded JSON-compatible values for legacy parameter annotations.
 * Null-prototype output preserves literal property names without prototype writes.
 * @param {object} values Root Helm mapping, owned by the caller.
 * @returns {object} Leaf paths using dots and bracketed array indices.
 * @throws {Error} For cycles, ambiguous paths, unsupported values or traversal exhaustion.
 */
export function flattenValues(values) {
  const result = Object.create(null);
  let visited = 0;

  function visit(value, path, ancestors, depth) {
    visited += 1;
    if (visited > 100000 || depth > 64) throw new Error('Values exceed annotation traversal bounds');
    if (value && typeof value === 'object' && ancestors.has(value)) {
      throw new Error('Cyclic YAML exceeds the JSON values domain');
    }
    if (typeof value === 'number' && !Number.isFinite(value)) {
      throw new Error('Nonfinite YAML exceeds the JSON values domain');
    }
    const object = value && typeof value === 'object';
    if (object && !Array.isArray(value)
        && Object.getPrototypeOf(value) !== Object.prototype
        && Object.getPrototypeOf(value) !== null) {
      throw new Error('Unsupported non-JSON annotation value');
    }
    const entries = object ? Object.entries(value) : [];
    if (entries.length) {
      const next = new Set(ancestors);
      next.add(value);
      for (const [key, child] of entries) {
        const childPath = Array.isArray(value) ? `${path}[${key}]` : path ? `${path}.${key}` : key;
        visit(child, childPath, next, depth + 1);
      }
    } else if (path) {
      if (Object.hasOwn(result, path)) throw new Error(`Ambiguous annotation path: ${path}`);
      result[path] = value;
    }
  }

  if (!values || Array.isArray(values) || typeof values !== 'object') {
    throw new Error('Helm values require an object root');
  }
  visit(values, '', new Set(), 0);
  return result;
}
