// Convert a value into a finite number.
function numberOrZero(value) {
  const number = Number(value);

  return Number.isFinite(number) ? number : 0;
}
// Return an array or an empty array.
function safeArray(value) {
  return Array.isArray(value) ? value : [];
}
// Return the current ISO timestamp.
function now() {
  return new Date().toISOString();
}
// Unwrap nested data envelopes.
function deepUnwrap(payload) {
  let data = payload;

  for (let i = 0; i < 5; i++) {
    if (
      data &&
      typeof data === "object" &&
      !Array.isArray(data) &&
      data.data &&
      typeof data.data === "object"
    ) {
      data = data.data;
    } else {
      break;
    }
  }

  return data || {};
}
// Pick the first useful value.
function firstValue(...values) {
  for (const value of values) {
    if (value !== undefined && value !== null && value !== "") {
      return value;
    }
  }

  return null;
}

export { safeArray, numberOrZero, now, deepUnwrap, firstValue };
