import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTestId, parseTestListQuery } from '../utils/testQuery.js';

test('test listing query uses safe defaults and trims search', () => {
  assert.deepEqual(parseTestListQuery({ search: '  CBC  ' }), {
    search: 'CBC',
    category: null,
    page: 1,
    limit: 12,
  });
});

test('test listing query accepts valid pagination and category filters', () => {
  assert.deepEqual(parseTestListQuery({
    search: 'thyroid',
    category: '3',
    page: '2',
    limit: '25',
  }), {
    search: 'thyroid',
    category: 3,
    page: 2,
    limit: 25,
  });
});

test('test listing query rejects malformed and excessive values', () => {
  for (const query of [
    { page: '0' },
    { page: '1.5' },
    { limit: '51' },
    { category: '-1' },
    { search: 'x'.repeat(101) },
    { search: ['CBC'] },
  ]) {
    assert.throws(() => parseTestListQuery(query), { statusCode: 400 });
  }
});

test('test id accepts only positive safe integers', () => {
  assert.equal(parseTestId('12'), 12);
  assert.throws(() => parseTestId('0'), { statusCode: 400 });
  assert.throws(() => parseTestId('1abc'), { statusCode: 400 });
  assert.throws(() => parseTestId('9007199254740992'), { statusCode: 400 });
});
