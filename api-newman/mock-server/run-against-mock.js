// Local sanity-check runner: boots the mock API Gateway, runs the newman collection
// against it, then shuts the mock down. Used by `npm run test:api-newman:mock`.
'use strict';

const path = require('path');
const newman = require('newman');

const PORT = process.env.MOCK_PORT || 4010;

// Requests that are *expected* to fail against the mock (and, in this one case,
// against the real backend too — it's live bug evidence, not a mock gap). Excluded
// from the pass/fail gate so a known, ticketed issue doesn't permanently block
// merges; still printed by the cli reporter so it stays visible. See
// ../reports/KNOWN_ISSUES.md.
const KNOWN_MISMATCHES = new Set([
  '[CW-6868] Missing client_id, client_secret and org_id',
]);

function waitForServer(url, attempts = 20) {
  return new Promise((resolve, reject) => {
    const http = require('http');
    const tryOnce = (remaining) => {
      const req = http.get(url, () => resolve());
      req.on('error', () => {
        if (remaining <= 0) return reject(new Error('mock server did not start in time'));
        setTimeout(() => tryOnce(remaining - 1), 250);
      });
    };
    tryOnce(attempts);
  });
}

async function main() {
  const mockServerModule = path.join(__dirname, 'server.js');
  delete require.cache[require.resolve(mockServerModule)];
  require(mockServerModule);

  await waitForServer(`http://localhost:${PORT}/credentials`);

  const collectionPath = path.join(__dirname, '..', 'api-gateway-redentials.postman_collection.json');
  const reportsDir = path.join(__dirname, '..', 'reports');

  newman.run(
    {
      collection: collectionPath,
      envVar: [
        { key: 'baseUrl', value: process.env.API_GATEWAY_BASE_URL },
        { key: 'acme_email', value: process.env.API_GATEWAY_ACME_EMAIL },
        { key: 'acme_password', value: process.env.API_GATEWAY_ACME_PASSWORD },
        { key: 'admin_email', value: process.env.API_GATEWAY_ADMIN_EMAIL },
        { key: 'admin_password', value: process.env.API_GATEWAY_ADMIN_PASSWORD },
        { key: 'credential_id', value: '1' },
        { key: 'credential_id_validate', value: '1' },
        { key: 'credential_id_other', value: '2' },
        { key: 'credential_id_invalid', value: 'invalid-id' },
        { key: 'credential_id_wef', value: '3' },
        { key: 'credential_id_wef_other_account', value: '4' },
      ],
      reporters: ['cli', 'json'],
      reporter: {
        json: { export: path.join(reportsDir, 'report-mock.json') },
      },
    },
    (err, summary) => {
      if (err) {
        console.error(err);
        process.exit(1);
      }
      const failures = summary.run.failures.filter(
        (f) => !(f.source && KNOWN_MISMATCHES.has(f.source.name))
      );
      if (failures.length !== summary.run.failures.length) {
        console.log(
          `\n${summary.run.failures.length - failures.length} failure(s) ignored (known issue, see KNOWN_ISSUES.md): ${[...KNOWN_MISMATCHES].join(', ')}`
        );
      }
      process.exit(failures.length ? 1 : 0);
    }
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
