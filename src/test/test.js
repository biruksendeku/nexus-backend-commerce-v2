const assert = require('node:assert/strict');
const { describe, it } = require('mocha');
const { formatName, getFirstName } = require('../utils/string/formatName');

describe('email adapter configuration', () => {
  it('loads the SendGrid-backed adapter', () => {
    const previousApiKey = process.env.SENDGRID_API_KEY;
    process.env.SENDGRID_API_KEY = previousApiKey || 'SG.test-module-load-key';

    try {
      assert.equal(typeof require('../services/emailAdapter'), 'function');
    } finally {
      if (previousApiKey === undefined) {
        delete process.env.SENDGRID_API_KEY;
      } else {
        process.env.SENDGRID_API_KEY = previousApiKey;
      }
    }
  });
});

describe('name formatting', () => {
  it('capitalizes each name and normalizes whitespace', () => {
    assert.equal(formatName('  jOhN   mICHAEL doe '), 'John Michael Doe');
  });

  it('returns an empty string for blank names', () => {
    assert.equal(formatName('   '), '');
    assert.equal(getFirstName('   '), '');
  });

  it('returns the formatted first name', () => {
    assert.equal(getFirstName('jOhN mICHAEL doe'), 'John');
  });
});
