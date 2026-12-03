function invalidQuery(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function positiveInteger(value, name, defaultValue, maximum = Number.MAX_SAFE_INTEGER) {
  if (value === undefined) return defaultValue;
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
    throw invalidQuery(`${name} must be a positive integer`);
  }

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed > maximum) {
    throw invalidQuery(`${name} must be no greater than ${maximum}`);
  }
  return parsed;
}

export function parseTestListQuery(query) {
  const search = query.search ?? '';
  if (typeof search !== 'string') {
    throw invalidQuery('search must be a string');
  }
  if (search.trim().length > 100) {
    throw invalidQuery('search must be 100 characters or fewer');
  }

  return {
    search: search.trim(),
    category: positiveInteger(query.category, 'category', null),
    page: positiveInteger(query.page, 'page', 1, 1000000),
    limit: positiveInteger(query.limit, 'limit', 12, 50),
  };
}

export function parseTestId(value) {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
    throw invalidQuery('Test id must be a positive integer');
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) {
    throw invalidQuery('Test id must be a positive integer');
  }
  return parsed;
}
