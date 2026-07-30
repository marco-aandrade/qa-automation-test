// Mock of the Aurora Core API Gateway "Credentials" service, shaped directly off
// devmsp-backend's real response envelopes and business rules — NOT generic stubs.
//
// Response envelopes mirror app/Traits/ApiResponser.php exactly:
//   successResponse/errorResponse -> { status: 'Success'|'Error', message, data }
// Create/Edit go through the UseCase presenters instead (their controllers return
// $useCase->getResponse()->getPresenter()->toArray() directly, bypassing ApiResponser):
//   -> { status: { code, message }, data, meta }
// (core/Modules/Credentials/Credential/{Creation,Edit}/Presenters/Responses/ResponsePresenter.php)
//
// Validation rules for POST /credentials are copied from
// app/Http/Controllers/v1/CredentialsController.php::createCredential — company_id/
// credential_type/credential_title are 'required', everything else is 'sometimes'
// with a type rule, which Laravel auto-renders as 422 with a per-field message array.
// That's genuine backend behavior, not a guess.
//
// What this deliberately does NOT reproduce: real vendor validation (okta/mimecast/
// office365/etc. call out to the actual vendor API in devmsp-backend) and the live
// CW-6868 bug's exact (gateway-level, non-JSON) failure mode. Those are hardcoded to
// the values the collection's own assertions expect, documented per-case below and
// in ../reports/KNOWN_ISSUES.md — treat this mock as a contract/regression check for
// the parts of the API devmsp-backend defines statically, not a vendor simulator.
'use strict';

const http = require('http');

const PORT = process.env.MOCK_PORT || 4010;

const ACME_EMAIL = process.env.MOCK_ACME_EMAIL || 'acme@example.test';
const ACME_PASSWORD = process.env.MOCK_ACME_PASSWORD || 'acme-password';
const ADMIN_EMAIL = process.env.MOCK_ADMIN_EMAIL || 'admin@example.test';
const ADMIN_PASSWORD = process.env.MOCK_ADMIN_PASSWORD || 'admin-password';

const TFA_CODE = 123456;
let requestCounter = 0;

function issueToken(prefix) {
  requestCounter += 1;
  return `${prefix}-token-${Date.now()}-${requestCounter}`;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => { raw += chunk; });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        // Mirrors Laravel: an unparseable JSON body is treated as an empty payload,
        // not a hard error (see "Missing Request Body", which sends a deliberately
        // invalid /* ... */-wrapped body to exercise exactly this path).
        resolve({});
      }
    });
    req.on('error', reject);
  });
}

function send(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(payload);
}

// ApiResponser::successResponse / errorResponse — see app/Traits/ApiResponser.php
function success(data, message = null, code = 200) {
  return { code, body: { status: 'Success', message, data } };
}
function error(message = null, code = 500, data = null) {
  return { code, body: { status: 'Error', message, data } };
}
// Creation/Edit UseCase presenter shape — see core/Modules/Credentials/Credential/
// {Creation,Edit}/Presenters/Responses/ResponsePresenter.php
function presenter(code, message, data, meta = {}) {
  return { code, body: { status: { code, message }, data, meta } };
}
// Laravel's own 500 rendering for an uncaught TypeError (non-numeric route param
// bound to `int $credentialId`) — no 'status'/'data' keys, unlike the controller's
// own errorResponse() shape. Tests that hit this only assert the status code.
function laravelServerError() {
  return { code: 500, body: { message: 'Server Error' } };
}
function laravelMethodNotAllowed() {
  return { code: 405, body: { message: 'The GET method is not supported for this route. Supported methods: POST.' } };
}

function getBearerToken(req) {
  const header = req.headers['authorization'] || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1] : null;
}

// Tokens issued by /users/login, pending MFA verification.
const pendingLogins = new Map(); // access_token -> { email, tfaCode }
// Tokens considered fully authenticated (post-MFA, or MFA-exempt accounts).
const activeSessions = new Set();

function handleLogin(body) {
  const { email, password } = body || {};
  const knownAccounts = [
    { email: ACME_EMAIL, password: ACME_PASSWORD },
    { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  ];
  const account = knownAccounts.find((a) => a.email === email && a.password === password);
  if (!account) {
    return { status: 401, body: { status: 'Error', message: 'Invalid credentials' } };
  }

  const accessToken = issueToken('login');
  pendingLogins.set(accessToken, { email, tfaCode: TFA_CODE });

  return {
    status: 200,
    body: {
      status: 'Success',
      message: 'Login successful',
      data: {
        access_token: accessToken,
        token_type: 'bearer',
        expires_in: 3600,
        mfa_active: 1,
        two_factor_code: TFA_CODE,
      },
    },
  };
}

function handleVerifyMfa(req, body) {
  const token = getBearerToken(req);
  const pending = token && pendingLogins.get(token);
  const submittedCode = Number(body && body.two_factor_code);

  if (!pending) {
    return { status: 401, body: { status: 'Error', message: 'Unknown or expired session' } };
  }
  if (submittedCode !== pending.tfaCode) {
    return { status: 401, body: { status: 'Error', message: 'Invalid MFA code' } };
  }

  const finalToken = issueToken('session');
  const refreshToken = issueToken('refresh');
  activeSessions.add(finalToken);
  pendingLogins.delete(token);

  return {
    status: 200,
    body: {
      status: 'Success',
      message: 'MFA verification successful',
      data: {
        access_token: finalToken,
        refresh_token: refreshToken,
        token_type: 'bearer',
        expires_in: 3600,
        mfa_active: 1,
        user: {
          uid: 1,
          name: 'QA Mock User',
          mail: pending.email,
          email: pending.email,
          uuid: 'mock-uuid-0001',
          roles: ['partner'],
        },
      },
    },
  };
}

function hasSession(req) {
  const token = getBearerToken(req);
  return Boolean(token) && (activeSessions.has(token) || pendingLogins.has(token));
}

// --- Credentials domain: shaped off core/Modules/Credentials/Credential/Enum/CredentialsTypeEnum.php ---

const CREDENTIAL_TYPES = [
  'akamai', 'aws_cloudtrail', 'azure_audit_logs', 'carbon_black', 'cisco_duo',
  'cisco_umbrella', 'cortex_xdr', 'crowdstrike', 'generic', 'google_audit_log',
  'google_workspace', 'netdocuments', 'mimecast', 'proofpoint', 'office365', 'okta',
  'sentinelone', 'sharefile', 'sophos_edr', 'wef_certificate',
];

// CredentialFormatter::formatCredentialByTypeInner('okta'|'sentinelone', ...) — the
// only vendor shape that's exactly 3 fields (name, url, client_secret), matching
// what "Get credential by ID" asserts at fixed indices 0/1/2.
function mockCredentialFieldsForDisplay() {
  return [
    { name: 'name', display_name: 'Name', value: 'QA Mock Credential', copy: true },
    { name: 'url', display_name: 'URL', value: 'https://mock.okta.com', copy: true },
    { name: 'client_secret', display_name: 'Key', value: '••••••••', copy: false },
  ];
}

function credentialListItem(id) {
  return {
    id: Number(id),
    title: `MOCK${String(id).padStart(3, '0')}`,
    type: 'okta',
    type_display_name: 'Okta',
    company_id: 16504,
    company_name: 'QA Mock Company',
    expiration_date: '2030-01-01T00:00:00.000000Z',
    status: 'valid',
    quick_action: { validate: true, edit: true, download: false, delete: true },
    credential: mockCredentialFieldsForDisplay(),
  };
}

// --- Validate: literal-ID fixtures matching the collection's connector/error-scenario
//     tests exactly. Real devmsp-backend calls out to the actual vendor API for this
//     (validateCredential() -> UseCaseConsultFactory -> per-vendor Validate UseCase),
//     so there's no static source of truth to derive these from — they're pinned to
//     what each test already asserts. See KNOWN_ISSUES.md.
const VALIDATE_FIXTURES = {
  4238: () => success({ status: { code: 200, message: 'Credential validate with success' } }, 'Credential is valid'),
  4244: () => success({ status: { code: 200, message: 'Credential validation completed successfully' } }, 'Credential is valid'),
  4245: () => success({
    status: { code: 200, message: 'Credential validation completed successfully' },
    data: { telephony: 'Success', administrator: 'Success', authentication: 'Success', activity: 'Success', offline_enrollment: 'Success' },
  }, 'Credential is valid'),
  4246: () => success({
    status: { code: 200, message: 'Credential validation completed successfully' },
    data: { activity: 'Success' },
  }, 'Credential is valid'),
  4268: () => success({ status: { code: 200, message: 'Credential validate with success' } }, 'Credential is valid'),
  4399: () => success({ status: { code: 200, message: 'Credential validate with success' } }, 'Credential is valid'),
  4271: () => success({
    status: { code: 200, message: 'Credential validation completed successfully' },
    data: { activity: 'Success', data_access: 'Success', system_event: 'Success', policy: 'Success', vpc_flows: 'Success', gcs_bucket: 'Success' },
  }, 'Credential is valid'),
  4338: () => success({
    data: {
      entra_id: {
        authentication: true,
        permissions: { 'Directory.Read.All': true, 'AuditLog.Read.All': true },
      },
    },
  }, 'Credential is valid'),
  4346: () => success({
    data: {
      office365: {
        management_activity_api: { authentication: true, permissions: { 'ActivityFeed.Read': true, 'ActivityFeed.ReadDlp': true } },
        graph_api: {
          authentication: true,
          permissions: { 'Directory.Read.All': true, 'SecurityEvents.Read.All': true, 'User.Read.All': true },
        },
      },
    },
  }, 'Credential is valid'),
  4344: () => success({
    data: {
      defender: {
        authentication: true,
        permissions: { 'SecurityAlert.Read.All': true, 'SecurityEvents.Read.All': true, 'SecurityIncident.Read.All': true },
      },
    },
  }, 'Credential is valid'),
  4294: () => error('Invalid Credentials', 400, {
    status: { code: 400, message: 'Credential validate with error' },
  }),
  4328: () => error('Invalid Credentials', 400, {
    status: { code: 400, message: 'Credential validate exception error' },
    data: { authentication: 'failed', message: 'Access Token Error, unable to  validate credential connection x' },
  }),
};

function validateCredential(id) {
  const fixture = VALIDATE_FIXTURES[Number(id)];
  if (fixture) return fixture();
  // {{credential_id_validate}} and any other id: generic happy path.
  return success({ status: { code: 200, message: 'Credential validate with success' } }, 'Credential is valid');
}

// --- Create: real Laravel validation rules from createCredential(), see
//     CredentialsController.php. company_id/credential_type/credential_title are
//     'required'; everything else below is 'sometimes' with a type rule.
function validateCreatePayload(body) {
  const errors = {};
  const push = (field, msg) => {
    errors[field] = errors[field] || [];
    errors[field].push(msg);
  };
  const fieldLabel = (field) => field.replace(/_/g, ' ');
  // Laravel's 'sometimes' rule runs whenever the key is present in the input at
  // all — including an explicit null — it just skips validation when the key is
  // absent entirely. Distinct from 'required', which also rejects null/''.
  const hasField = (field) => Object.prototype.hasOwnProperty.call(body, field);
  const isBlank = (v) => v === undefined || v === null || v === '';

  if (isBlank(body.company_id)) {
    push('company_id', `The ${fieldLabel('company_id')} field is required.`);
  } else if (!Number.isInteger(body.company_id) && !/^\d+$/.test(String(body.company_id))) {
    push('company_id', `The ${fieldLabel('company_id')} must be an integer`);
  }

  if (isBlank(body.credential_type)) {
    push('credential_type', `The ${fieldLabel('credential_type')} field is required.`);
  } else if (typeof body.credential_type !== 'string') {
    push('credential_type', `The ${fieldLabel('credential_type')} must be a string.`);
  }

  if (isBlank(body.credential_title)) {
    push('credential_title', `The ${fieldLabel('credential_title')} field is required.`);
  } else if (typeof body.credential_title !== 'string') {
    push('credential_title', `The ${fieldLabel('credential_title')} must be a string.`);
  }

  for (const field of ['client_id', 'code', 'app_key', 'org_id', 'access_key', 'integration_key', 'url', 'client_secret', 'organization_id', 'note', 'account_id', 'access_key_id', 'secret_access_key', 'region', 'bucket', 'subdomain', 'client_email']) {
    if (hasField(field) && typeof body[field] !== 'string') {
      push(field, `The ${fieldLabel(field)} must be a string.`);
    }
  }

  if (hasField('expiration_date')) {
    const isValidDate = typeof body.expiration_date === 'string' && !Number.isNaN(Date.parse(body.expiration_date));
    if (!isValidDate) {
      push('expiration_date', `The ${fieldLabel('expiration_date')} is not a valid date.`);
    }
  }

  return errors;
}

function createCredential(body) {
  const errors = validateCreatePayload(body);
  if (Object.keys(errors).length > 0) {
    return { code: 422, body: errors };
  }

  // [CW-6868]: netdocuments requires client_id/client_secret/org_id downstream even
  // though Laravel's own rules mark them 'sometimes' — devmsp-backend's real bug is
  // that this fails with a raw gateway/HTML 500, not clean JSON. We reproduce the
  // *controller's own* failure branch instead (errorResponse('Invalid Credentials'),
  // default code 500) since that's what's actually grounded in the source; the live
  // HTML-shell response is an infra/gateway artifact this mock can't faithfully
  // reproduce. See KNOWN_ISSUES.md — this specific test stays red against the mock
  // by design until CW-6868 ships a real fix.
  if (body.credential_type === 'netdocuments' && (!body.client_id || !body.client_secret || !body.org_id)) {
    return error('Invalid Credentials', 500);
  }

  const companyId = Number(body.company_id);
  const data = {
    credential_type: body.credential_type,
    status: 'new',
    company_id: companyId,
    partner_id: 1,
    permission: true,
    contract_company_id: companyId,
    company_name: 'QA Mock Company',
    expire_at: body.expiration_date || null,
  };
  return presenter(201, 'Credential created', data, { total: 1 });
}

// --- Edit / Delete / Get: editCredentialById / deleteCredentialById / getCredentialsById ---
// "Not found" fixtures are ids the mock doesn't recognize as existing — mirrors the
// real DeviceCredential::where('id', $id)->first() returning null.
const KNOWN_FIXTURE_IDS = new Set([4835]); // "credential id from other user" — belongs to a different partner
const NOT_EXIST_IDS = new Set([10000]); // credential_id_not_exist
const OTHER_ACCOUNT_WEF_IDS = new Set([4]); // credential_id_wef_other_account default

function isNumeric(v) {
  return /^\d+$/.test(String(v));
}

function editCredential(id) {
  if (!isNumeric(id)) return laravelServerError();
  if (NOT_EXIST_IDS.has(Number(id))) return error('Invalid credential id', 500);
  return presenter(200, 'Credential updated', { id: Number(id) }, { total: 1 });
}

function deleteCredential(id) {
  if (!isNumeric(id)) return error(null, 500); // generic 500, no message guarantee (malformed id)
  if (NOT_EXIST_IDS.has(Number(id))) return error('Invalid credential id', 500);
  return success([], 'Credential deleted successfully');
}

function getCredentialById(id) {
  if (!isNumeric(id)) return laravelServerError();
  if (KNOWN_FIXTURE_IDS.has(Number(id))) return error('Invalid credential id', 400);
  return success([credentialListItem(id)], 'success');
}

function downloadCredential(id, isOtherAccount) {
  if (!isNumeric(id)) return laravelServerError();
  if (isOtherAccount) return error('Unable to download credential');
  return success(
    'https://partner-portal-dev--wef-certificates.s3.amazonaws.com/mock-tenant/wef_certificates.zip',
    'Download credential'
  );
}

function listCredentials(query) {
  const invalidEnumValue = (values, allowed) =>
    values.some((v) => v === '' || v === 'null' || !allowed.includes(v));

  const products = toArray(query.products);
  const status = toArray(query.status);
  if ((products.length && invalidEnumValue(products, CREDENTIAL_TYPES)) ||
      (status.length && invalidEnumValue(status, ['valid', 'expired']))) {
    // Mirrors getCredentialsByTenants(): $this->validate() throws inside the same
    // try block, caught by `catch (Throwable $ex)` -> generic message (note the
    // trailing space — copied verbatim from the controller).
    return error('Generic error occurred ', 500);
  }

  return success({
    items: [{
      company_name: 'QA Mock Company',
      company_id: 16504,
      credentials: [credentialListItem(4238)],
    }],
    meta: { total: 1 },
  }, null);
}

function exportCredentials(query) {
  const invalidEnumValue = (values, allowed) =>
    values.some((v) => v === '' || !allowed.includes(v));
  const products = toArray(query.products);
  const companies = toArray(query.companies);
  if ((products.length && invalidEnumValue(products, CREDENTIAL_TYPES)) ||
      (companies.length && companies.some((v) => v === '' || !/^\d+$/.test(v)))) {
    // export() has its own catch(Throwable) branch — no trailing space here,
    // copied verbatim from the controller.
    return error('Generic error occurred', 500);
  }
  return success(
    'https://partner-portal-dev--issue-attachments.s3.amazonaws.com/credentials_export__mock-uid.xlsx',
    'Export file generated successfully'
  );
}

function toArray(v) {
  if (v === undefined) return [];
  return Array.isArray(v) ? v : [v];
}

function parseQuery(path) {
  const qIndex = path.indexOf('?');
  const query = {};
  if (qIndex === -1) return query;
  const params = new URLSearchParams(path.slice(qIndex + 1));
  for (const [rawKey, value] of params) {
    const key = rawKey.replace(/\[\]$/, '');
    if (rawKey.endsWith('[]')) {
      query[key] = query[key] || [];
      query[key].push(value);
    } else {
      query[key] = value;
    }
  }
  return query;
}

function credentialsRouter(req, res, method, fullPath) {
  const path = fullPath.split('?')[0];
  const query = parseQuery(fullPath);

  if (!hasSession(req)) {
    return send(res, 401, { status: 'Error', message: 'This token expired. Please Login' });
  }

  let m;
  if (method === 'GET' && path === '/credentials/filters') {
    return respond(res, success([
      { name: 'companies', children: [{ id: 16504, name: 'QA Mock Company' }] },
      { name: 'products', children: CREDENTIAL_TYPES.map((id) => ({ id, name: id })) },
      { name: 'status', children: [{ id: 'valid', name: 'Valid' }, { id: 'expired', name: 'Expired' }] },
    ]));
  }
  if (method === 'GET' && path === '/credentials/fields') {
    return respond(res, success([
      { name: 'companies', children: [{ id: 16504, name: 'QA Mock Company' }] },
      { name: 'products', children: CREDENTIAL_TYPES.map((id) => ({ id, name: id })) },
      { name: 'fields', children: {} },
    ]));
  }
  if (method === 'GET' && path === '/credentials/export') {
    return respond(res, exportCredentials(query));
  }
  if ((m = path.match(/^\/credentials\/([^/]+)\/validate$/)) && method === 'GET') {
    return respond(res, validateCredential(m[1]));
  }
  if ((m = path.match(/^\/credentials\/([^/]+)\/download$/))) {
    if (method !== 'GET') return respond(res, laravelMethodNotAllowed());
    return respond(res, downloadCredential(m[1], isNumeric(m[1]) && OTHER_ACCOUNT_WEF_IDS.has(Number(m[1]))));
  }
  if ((m = path.match(/^\/credentials\/([^/]+)$/)) && method === 'PATCH') {
    return respond(res, editCredential(m[1]));
  }
  if ((m = path.match(/^\/credentials\/([^/]+)$/)) && method === 'DELETE') {
    return respond(res, deleteCredential(m[1]));
  }
  if ((m = path.match(/^\/credentials\/([^/]+)$/)) && method === 'GET') {
    return respond(res, getCredentialById(m[1]));
  }
  if (method === 'GET' && path === '/credentials') {
    return respond(res, listCredentials(query));
  }

  return send(res, 404, { status: 'Error', message: 'Not found in mock' });
}

function respond(res, result) {
  return send(res, result.code, result.body);
}

const server = http.createServer(async (req, res) => {
  const path = req.url.split('?')[0];

  if (req.method === 'POST' && path === '/users/login') {
    const body = await readBody(req);
    const result = handleLogin(body);
    return send(res, result.status, result.body);
  }
  if (req.method === 'POST' && path === '/users/refresh-token') {
    const body = await readBody(req);
    const result = handleLogin(body); // same credential-based shape as /users/login
    return send(res, result.status, result.body);
  }
  if (req.method === 'POST' && path === '/users/verify-mfa') {
    const body = await readBody(req);
    const result = handleVerifyMfa(req, body);
    return send(res, result.status, result.body);
  }
  if (req.method === 'POST' && path === '/credentials') {
    if (!hasSession(req)) {
      return send(res, 401, { status: 'Error', message: 'This token expired. Please Login' });
    }
    const body = await readBody(req);
    return respond(res, createCredential(body));
  }
  if (path.startsWith('/credentials')) {
    return credentialsRouter(req, res, req.method, req.url);
  }

  return send(res, 404, { status: 'Error', message: 'Not found in mock' });
});

server.listen(PORT, () => {
  console.log(`Aurora API Gateway mock listening on http://localhost:${PORT}`);
});
