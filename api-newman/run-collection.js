// Runs the API Gateway collection against a real target (local .env for dev
// machines, process env vars as set by CI/Bitbucket pipeline variables).
'use strict';

const path = require('path');
const dotenv = require('dotenv');
const newman = require('newman');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Environment variable ${name} is required to run the API Gateway collection`);
  }
  return value;
}

function optional(name, fallback = '') {
  return process.env[name] || fallback;
}

const collectionPath = path.join(__dirname, 'api-gateway-redentials.postman_collection.json');
const reportsDir = path.join(__dirname, 'reports');

const envVar = [
  { key: 'baseUrl', value: required('API_GATEWAY_BASE_URL') },
  { key: 'acme_email', value: required('API_GATEWAY_ACME_EMAIL') },
  { key: 'acme_password', value: required('API_GATEWAY_ACME_PASSWORD') },
  { key: 'admin_email', value: required('API_GATEWAY_ADMIN_EMAIL') },
  { key: 'admin_password', value: required('API_GATEWAY_ADMIN_PASSWORD') },
  { key: 'credential_id', value: optional('API_GATEWAY_CREDENTIAL_ID') },
  { key: 'credential_id_validate', value: optional('API_GATEWAY_CREDENTIAL_ID_VALIDATE') },
  { key: 'credential_id_other', value: optional('API_GATEWAY_CREDENTIAL_ID_OTHER') },
  { key: 'credential_id_invalid', value: optional('API_GATEWAY_CREDENTIAL_ID_INVALID') },
  { key: 'credential_id_wef', value: optional('API_GATEWAY_CREDENTIAL_ID_WEF') },
  // Fallback matches the collection's own default (a placeholder, not a real
  // fixture) — must NOT default to '', or an unset env var would blank out the
  // collection's baked-in value for a real run.
  { key: 'credential_id_wef_other_account', value: optional('API_GATEWAY_CREDENTIAL_ID_WEF_OTHER_ACCOUNT', '4') },
  { key: 'office365_test_organization_id', value: optional('API_GATEWAY_OFFICE365_ORG_ID') },
  { key: 'office365_test_client_id', value: optional('API_GATEWAY_OFFICE365_CLIENT_ID') },
  { key: 'office365_test_client_secret', value: optional('API_GATEWAY_OFFICE365_CLIENT_SECRET') },
  { key: 'okta_test_subdomain', value: optional('API_GATEWAY_OKTA_SUBDOMAIN') },
  { key: 'okta_test_client_secret', value: optional('API_GATEWAY_OKTA_CLIENT_SECRET') },
  { key: 'mimecast_test_client_id', value: optional('API_GATEWAY_MIMECAST_CLIENT_ID') },
  { key: 'mimecast_test_client_secret', value: optional('API_GATEWAY_MIMECAST_CLIENT_SECRET') },
];

newman.run(
  {
    collection: collectionPath,
    envVar,
    reporters: ['cli', 'htmlextra', 'json'],
    reporter: {
      htmlextra: { export: path.join(reportsDir, 'report.html') },
      json: { export: path.join(reportsDir, 'report.json') },
    },
  },
  (err, summary) => {
    if (err) {
      console.error(err);
      process.exit(1);
    }
    process.exit(summary.run.failures.length ? 1 : 0);
  }
);
