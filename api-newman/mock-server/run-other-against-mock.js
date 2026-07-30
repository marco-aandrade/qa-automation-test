// Local sanity-check runner: boots the "other endpoints" mock (Integrators,
// Tickets, Companies, Assets, Connectors) and runs every non-Credentials
// collection in api-newman/ against it, one after another. Used by
// `npm run test:api-newman:other:mock`.
'use strict';

const path = require('path');
const http = require('http');
const newman = require('newman');

const PORT = process.env.OTHER_MOCK_PORT || 4011;
const BASE_URL = `http://localhost:${PORT}`;

const ACME_EMAIL = 'acme@example.test';
const ACME_PASSWORD = 'acme-password';
const ADMIN_EMAIL = 'admin@example.test';
const ADMIN_PASSWORD = 'admin-password';
const BASIC_AUTH_USERNAME = 'mock-basic-user';
const BASIC_AUTH_PASSWORD = 'mock-basic-password';

process.env.MOCK_ACME_EMAIL = ACME_EMAIL;
process.env.MOCK_ACME_PASSWORD = ACME_PASSWORD;
process.env.MOCK_ADMIN_EMAIL = ADMIN_EMAIL;
process.env.MOCK_ADMIN_PASSWORD = ADMIN_PASSWORD;
process.env.BASIC_AUTH_USERNAME = BASIC_AUTH_USERNAME;
process.env.BASIC_AUTH_PASSWORD = BASIC_AUTH_PASSWORD;

const COLLECTIONS = [
  { file: 'api-gateway-integrators-settings.postman_collection.json', envVar: [] },
  { file: 'api-gateway-integrators-halo.postman_collection.json', envVar: [] },
  { file: 'api-gateway-integrators-freshservice.postman_collection.json', envVar: [] },
  { file: 'api-gateway-integrators-autotask.postman_collection.json', envVar: [] },
  {
    file: 'api-gateway-integrators-revamp.postman_collection.json',
    envVar: [
      { key: 'BASIC_AUTH_USERNAME', value: BASIC_AUTH_USERNAME },
      { key: 'BASIC_AUTH_PASSWORD', value: BASIC_AUTH_PASSWORD },
    ],
  },
  { file: 'api-gateway-tickets.postman_collection.json', envVar: [] },
  { file: 'api-gateway-companies.postman_collection.json', envVar: [] },
  { file: 'api-gateway-assets.postman_collection.json', envVar: [] },
  { file: 'api-gateway-connectors.postman_collection.json', envVar: [] },
];

const COMMON_ENV_VAR = [
  { key: 'baseUrl', value: BASE_URL },
  { key: 'login_email', value: ACME_EMAIL },
  { key: 'login_password', value: ACME_PASSWORD },
];

function waitForServer(url, attempts = 20) {
  return new Promise((resolve, reject) => {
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

function runOne(collectionFile, envVar, reportsDir) {
  return new Promise((resolve) => {
    const collectionPath = path.join(__dirname, '..', collectionFile);
    newman.run(
      {
        collection: collectionPath,
        envVar: [...COMMON_ENV_VAR, ...envVar],
        reporters: ['cli', 'json'],
        reporter: { json: { export: path.join(reportsDir, `report-mock-${collectionFile}.json`) } },
      },
      (err, summary) => {
        if (err) {
          console.error(`[${collectionFile}] runner error:`, err);
          return resolve({ collectionFile, ok: false, failures: -1 });
        }
        resolve({ collectionFile, ok: summary.run.failures.length === 0, failures: summary.run.failures.length });
      }
    );
  });
}

async function main() {
  const mockServerModule = path.join(__dirname, 'other-endpoints-server.js');
  delete require.cache[require.resolve(mockServerModule)];
  require(mockServerModule);

  await waitForServer(`${BASE_URL}/users/login`);

  const reportsDir = path.join(__dirname, '..', 'reports');
  const results = [];
  for (const { file, envVar } of COLLECTIONS) {
    console.log(`\n=== Running ${file} ===`);
    results.push(await runOne(file, envVar, reportsDir));
  }

  console.log('\n=== Summary ===');
  let anyFailed = false;
  for (const r of results) {
    console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.collectionFile}  (${r.failures} failure(s))`);
    if (!r.ok) anyFailed = true;
  }

  process.exit(anyFailed ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
