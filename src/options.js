// Shared check for the options object of render() and renderTerminal(). null and undefined mean
// no options. Anything else must be a plain object, and unknown keys are rejected so a typo such
// as "detects" fails loudly instead of being ignored.
export function readOptions(options, fnName, allowed) {
  if (options == null) return {};
  if (typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError(`${fnName}(markdown, options): options must be an object`);
  }
  for (const key of Object.keys(options)) {
    if (!allowed.includes(key)) throw new TypeError(`${fnName}(markdown, options): unknown option "${key}"`);
  }
  return options;
}
