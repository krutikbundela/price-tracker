const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
module.exports = (request, options) => {
  // Jest 29 executes transformed CJS; consume the actual declared emitted ESM entry.
  if (
    [
      '@price-tracker/contracts',
      '@price-tracker/api-client',
      '@price-tracker/design-tokens',
    ].includes(request)
  ) {
    const directory = resolve(__dirname, '../../packages', request.slice(15));
    const manifest = JSON.parse(readFileSync(resolve(directory, 'package.json'), 'utf8'));
    return options.defaultResolver(resolve(directory, manifest.exports['.'].import), options);
  }
  return options.defaultResolver(request, options);
};
