// Mock of devmsp-backend's Integrators / Tickets / Companies / Assets /
// Connectors APIs, shaped off real controller source the same way
// mock-server/server.js does for Credentials -- see that file's header and
// api-newman/reports/KNOWN_ISSUES.md for the ground rules (contract check for
// what devmsp-backend defines statically, not a vendor/Aurora/SIEM simulator).
//
// Response envelopes in play (varies by route, faithfully NOT unified):
//   - ApiResponser: {status:'Success'|'Error', message, data}  (app/Traits/ApiResponser.php)
//   - UseCase presenter: {status:{code,message}, data, meta}   (Creation/Edit UseCases)
//   - Double-nested Tickets-module bug: successResponse(plainArray) never
//     unwraps it, so success = {status:'Success',message:null,data:{status:{code,
//     message},data,meta}}; errorResponse(plainArray) treats the whole array AS
//     the message and forces HTTP 500 regardless of the real inner code.
//   - Laravel's native validation 422: {message:'The given data was invalid.',errors:{...}}
//   - Laravel's default uncaught-exception 500: {message:'Server Error'} (APP_DEBUG=false)
//   - Revamp group: raw response()->json(...), no envelope, no validation, basicAuth only.
//
// This file intentionally reproduces several REAL backend bugs found while
// reading the source (see each collection's description + KNOWN_ISSUES.md) --
// they are not mock mistakes.
'use strict';

const http = require('http');
const { URLSearchParams } = require('url');

const PORT = process.env.OTHER_MOCK_PORT || 4011;

const BASIC_AUTH_USERNAME = process.env.BASIC_AUTH_USERNAME || 'default_username';
const BASIC_AUTH_PASSWORD = process.env.BASIC_AUTH_PASSWORD || 'default_password';

const ACME_EMAIL = process.env.MOCK_ACME_EMAIL || 'acme@example.test';
const ACME_PASSWORD = process.env.MOCK_ACME_PASSWORD || 'acme-password';
const ADMIN_EMAIL = process.env.MOCK_ADMIN_EMAIL || 'admin@example.test';
const ADMIN_PASSWORD = process.env.MOCK_ADMIN_PASSWORD || 'admin-password';
const TFA_CODE = 123456;

let counter = 0;
const nextId = () => { counter += 1; return counter; };
const issueToken = (prefix) => { counter += 1; return `${prefix}-token-${Date.now()}-${counter}`; };

// --- transport helpers -------------------------------------------------------

function send(res, status, body, contentType) {
  if (contentType) {
    res.writeHead(status, { 'Content-Type': contentType });
    res.end(String(body));
    return;
  }
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch (e) { resolve({}); }
    });
    req.on('error', reject);
  });
}

function parseQuery(url) {
  const q = {};
  const i = url.indexOf('?');
  if (i === -1) return q;
  for (const [rawKey, value] of new URLSearchParams(url.slice(i + 1))) {
    const key = rawKey.replace(/\[\]$/, '');
    if (rawKey.endsWith('[]')) { q[key] = q[key] || []; q[key].push(value); } else { q[key] = value; }
  }
  return q;
}

function getBearerToken(req) {
  const m = (req.headers['authorization'] || '').match(/^Bearer\s+(.+)$/i);
  return m ? m[1] : null;
}

function getBasicAuth(req) {
  const m = (req.headers['authorization'] || '').match(/^Basic\s+(.+)$/i);
  if (!m) return null;
  const [user, pass] = Buffer.from(m[1], 'base64').toString('utf8').split(':');
  return { user, pass };
}

// --- envelope helpers ---------------------------------------------------------

const success = (data, message = null, code = 200) => ({ code, body: { status: 'Success', message, data } });
const error = (message = null, code = 500, data = null) => ({ code, body: { status: 'Error', message, data } });
const presenter = (code, message, data, meta = { total: 1 }) => ({ code, body: { status: { code, message }, data, meta } });
const laravelValidation = (errors) => ({ code: 422, body: { message: 'The given data was invalid.', errors } });
const laravelServerError = () => ({ code: 500, body: { message: 'Server Error' } });
const laravelNotFound = (message = 'Not Found') => ({ code: 404, body: { message } });

// Tickets-module double-nested quirk (see file header).
const doubleNestedSuccess = (innerData, innerMessage = 'Success', meta = { total: 1 }) =>
  ({ code: 200, body: { status: 'Success', message: null, data: { status: { code: 200, message: innerMessage }, data: innerData, meta } } });
const doubleNestedError = (innerCode, innerMessage, innerData = null) =>
  ({ code: 500, body: { status: 'Error', message: { status: { code: innerCode, message: innerMessage }, data: innerData, meta: { total: 0 } }, data: null } });

function respond(res, result) { send(res, result.code, result.body); }

// --- auth: grounded in AuthController.php + TwoFactorController.php ---------
// login already returns a fully-valid access_token -- TwoFactor middleware is
// currently a no-op (`return $next($request)` is its first line). verify-mfa
// mismatch is errorResponse() with the DEFAULT code (500), not 401.

const activeSessions = new Set();
const pendingTfaCodeByToken = new Map();

function handleLogin(body) {
  const known = [{ email: ACME_EMAIL, password: ACME_PASSWORD, mfa: true }, { email: ADMIN_EMAIL, password: ADMIN_PASSWORD, mfa: false }];
  const account = known.find((a) => a.email === (body || {}).email && a.password === (body || {}).password);
  if (!account) return error('Unauthorized', 401);
  const token = issueToken('login');
  activeSessions.add(token);
  pendingTfaCodeByToken.set(token, TFA_CODE);
  const data = { access_token: token, token_type: 'bearer', expires_in: 600000, mfa_active: account.mfa ? 1 : 0, two_factor_code: TFA_CODE };
  return success(data, account.mfa ? 'The two factor code has been sent' : 'Login with success!');
}

function handleVerifyMfa(req, body) {
  const token = getBearerToken(req);
  if (!activeSessions.has(token)) return error('Unauthenticated.', 401);
  const expected = pendingTfaCodeByToken.get(token) || TFA_CODE;
  if (Number((body || {}).two_factor_code) !== Number(expected)) {
    return error('The two factor code you have entered does not match');
  }
  const newToken = issueToken('session');
  const refreshToken = issueToken('refresh');
  activeSessions.add(newToken);
  return success({
    access_token: newToken, refresh_token: refreshToken, token_type: 'bearer', expires_in: 600000,
    user: { uid: 1, name: 'QA Mock User' }, tenant: 'QA Mock Tenant', role: 'partner_master', mfa_active: 1,
    logo: 'https://mock.local/logo.png', quick_start: true, communication_plan: true,
    menu: { assets: true, companies: true, credentials: true, tickets: true },
  }, null);
}

function handleRefreshToken(body) {
  if (!(body || {}).refresh_token) return error('invalid information token', 401);
  const token = issueToken('session');
  activeSessions.add(token);
  return success({ access_token: token, refresh_token: issueToken('refresh'), token_type: 'bearer', expires_in: 600000 }, 'refresh token success');
}

// Sentinel bearer tokens the collections use to simulate "authenticated but
// wrong role" scenarios (unauthorized_role_bearer_token, non_soc_bearer_token,
// non_vijilan_bearer_token) -- always treated as a valid session so the
// route handler itself gets a chance to apply its OWN role check, matching
// what a real distinct low-privilege test account would produce.
const SENTINEL_TOKEN_PREFIXES = ['unauthorized', 'non_soc', 'non_vijilan'];

function requireSession(req) {
  const token = getBearerToken(req);
  if (!token) return false;
  if (SENTINEL_TOKEN_PREFIXES.some((p) => token.startsWith(p))) return true;
  return activeSessions.has(token);
}

function requireBasicAuth(req) {
  const creds = getBasicAuth(req);
  return Boolean(creds) && creds.user === BASIC_AUTH_USERNAME && creds.pass === BASIC_AUTH_PASSWORD;
}

// --- fixture state (in-memory, mirrors the real Eloquent rows these routes touch) ---

const INTEGRATOR_TYPES = ['halo', 'autotask', 'freshservice', 'connectwise', 'zendesk'];
const integrators = new Map(); // id -> {id, partner_id, integrator_type, credentials(decoded), config, status}
integrators.set(1, { id: 1, partner_id: 1, integrator_type: 'halo', credentials: { tenant_id: 't', client_id: 'c', client_secret: 's', base_url: 'https://halo.example.test' }, config: { status_created: 1 }, status: 'new' });

const connectors = new Map(); // uuid -> connector row
connectors.set('11111111-1111-1111-1111-111111111111', {
  id: 501, uuid: '11111111-1111-1111-1111-111111111111', cloud_connector_name: 'Existing Connector',
  type: 'netdocuments', credential_id: 4421, company_id: 16504, siem_id: 1, status: 'online', config: {},
});
connectors.set('22222222-2222-2222-2222-222222222222', {
  id: 502, uuid: '22222222-2222-2222-2222-222222222222', cloud_connector_name: 'Deploying Connector',
  type: 'okta', credential_id: 4422, company_id: 16504, siem_id: 1, status: 'deploying', config: {},
});
connectors.set('33333333-3333-3333-3333-333333333333', {
  id: 503, uuid: '33333333-3333-3333-3333-333333333333', cloud_connector_name: 'Connector Pending Delete',
  type: 'proofpoint', credential_id: 4423, company_id: 16504, siem_id: 1, status: 'online', config: {},
});

// company_id -> plan. Deliberately NOT pre-seeded for companies_company_id
// (16504) -- the collection's own "Create communication plan" request creates
// it fresh and captures the id for the update/get requests that follow.
const communicationPlans = new Map();

// Revamp state
const revampIssues = new Map(); // issue_id -> {status_id, description, updated_at}
const revampIssueSyncByTicket = new Map(); // ticket_id -> {issue_id, issue_sync_id, updated_external_at}
const revampNotes = new Map(); // `${issue_id}:${external_note_id}` -> {note_id, updated_external_at}
const revampAttachments = new Map(); // `${issue_id}:${type}:${external_id}` -> true
const STATUS_NAMES = ['New', 'In Progress', 'Closed'];

seedRevampIssue(5001, 16504, 1);
function seedRevampIssue(ticketId, companyId, clientId) {
  const issueId = nextId();
  const issueSyncId = nextId();
  revampIssues.set(issueId, { status_id: 1, description: 'Seed issue', updated_at: '2026-01-01T00:00:00Z' });
  revampIssueSyncByTicket.set(String(ticketId), { issue_id: issueId, issue_sync_id: issueSyncId, updated_external_at: null, company_id: companyId, client_id: clientId });
}

// --- integrators/settings ------------------------------------------------------

function validateOuter(body, rules) {
  const errs = {};
  for (const [field, needsArray] of rules) {
    if (body[field] === undefined || body[field] === null || body[field] === '') {
      errs[field] = [`The ${field.replace(/_/g, ' ')} field is required.`];
    } else if (needsArray && typeof body[field] !== 'object') {
      errs[field] = [`The ${field.replace(/_/g, ' ')} must be an array.`];
    }
  }
  return errs;
}

const VENDOR_PAYLOAD_FIELDS = {
  halo: ['tenant_id', 'client_id', 'client_secret', 'base_url'],
  freshservice: ['token', 'url'],
  autotask: ['username', 'password'],
};

function validatePayload(type, payload) {
  const fields = VENDOR_PAYLOAD_FIELDS[type];
  if (!fields) return {};
  const errs = {};
  for (const f of fields) {
    if (!payload || !payload[f]) errs[f] = [`The ${f.replace(/_/g, ' ')} field is required.`];
  }
  return errs;
}

function settingsValidateCredentials(body) {
  const outer = validateOuter(body, [['integrator_type'], ['payload', true]]);
  if (!INTEGRATOR_TYPES.includes(body.integrator_type) && Object.keys(outer).length === 0) {
    outer.integrator_type = ['The selected integrator type is invalid.'];
  }
  if (Object.keys(outer).length) return error('Invalid request', 422, outer);
  const payloadErrs = validatePayload(body.integrator_type, body.payload);
  if (Object.keys(payloadErrs).length) return error(`Invalid payload for ${body.integrator_type}`, 422, payloadErrs);
  return success({ valid: true, message: 'Credentials are valid' });
}

function settingsStatuses(body) {
  const outer = validateOuter(body, [['integrator_type'], ['payload', true]]);
  if (Object.keys(outer).length) return error('Invalid request', 422, outer);
  const payloadErrs = validatePayload(body.integrator_type, body.payload);
  if (Object.keys(payloadErrs).length) return error(`Invalid payload for ${body.integrator_type}`, 422, payloadErrs);
  return success([{ id: 1, name: 'New' }, { id: 2, name: 'In Progress' }, { id: 3, name: 'Closed' }]);
}

function settingsFields(body) {
  const outer = validateOuter(body, [['integrator_type'], ['partner_id']]);
  if (Object.keys(outer).length) return error('Invalid request', 422, outer);
  if (body.payload) {
    const payloadErrs = validatePayload(body.integrator_type, body.payload);
    if (Object.keys(payloadErrs).length) return error(`Invalid payload for ${body.integrator_type}`, 422, payloadErrs);
  }
  return success({
    config_fields: [{ key: 'status_created', label: 'Status: Created', type: 'select', is_required: true, options: body.payload ? [{ id: 1, name: 'New' }] : undefined }],
    config_groups: [{ id: 1, title: 'Status mapping', group_subtitle: '' }],
    credential_fields: (VENDOR_PAYLOAD_FIELDS[body.integrator_type] || []).map((f) => ({ key: f, label: f, type: 'field', is_required: true })),
    extra_fields: [],
    is_new: true,
  });
}

function settingsGetIntegrator(body) {
  const outer = validateOuter(body, [['integrator_type'], ['partner_id']]);
  if (Object.keys(outer).length) return error('Invalid request', 422, outer);
  const row = [...integrators.values()].find((i) => i.partner_id === Number(body.partner_id) && i.integrator_type === body.integrator_type);
  if (!row) return error('Integrator not found', 404);
  const integratorView = { id: row.id, partner_id: row.partner_id, integrator_type: row.integrator_type, status: row.status, credentials: row.credentials, config: row.config };
  if (!body.get_fields) return success({ integrator: integratorView });
  return success({ integrator: integratorView, fields: settingsFields({ integrator_type: row.integrator_type, partner_id: row.partner_id, payload: row.credentials }).body.data });
}

function settingsStore(body) {
  const outer = validateOuter(body, [['partner_id'], ['credentials', true], ['config', true], ['integrator_type']]);
  if (Object.keys(outer).length) return error('Invalid request', 422, outer);
  const dup = [...integrators.values()].find((i) => i.partner_id === Number(body.partner_id) && i.integrator_type === body.integrator_type);
  if (dup) return error('Integrator settings already exist for this partner', 400);
  const credErrs = validatePayload(body.integrator_type, body.credentials);
  if (Object.keys(credErrs).length) return error(`Invalid credentials for ${body.integrator_type}`, 422, credErrs);
  const id = nextId();
  integrators.set(id, { id, partner_id: Number(body.partner_id), integrator_type: body.integrator_type, credentials: body.credentials, config: body.config, status: 'new' });
  return { code: 201, body: { status: 'Success', message: null, data: { id } } };
}

function settingsShow(id) {
  const row = integrators.get(Number(id));
  if (!row) return error('Integrator not found', 404);
  const visibleCreds = { ...row.credentials };
  delete visibleCreds.client_secret;
  delete visibleCreds.password;
  return success({ integrator: { id: row.id, integrator_type: row.integrator_type, status: row.status, credentials: visibleCreds, config: Object.entries(row.config).map(([key, value]) => ({ key, value, label: key })) } });
}

function settingsUpdate(id, body) {
  const row = integrators.get(Number(id));
  if (!row) return error('Integrator not found', 404);
  if (body.status) row.status = body.status;
  if (body.config) row.config = { ...row.config, ...body.config };
  return success({ id: row.id, partner_id: row.partner_id, integrator_type: row.integrator_type, status: row.status, credentials: 'ENCRYPTED_JWE_STRING_MOCK', config: row.config }, 'Updated');
}

// --- integrators/halo, freshservice, autotask ----------------------------------

function psaLookup(type, listShape) {
  return (body) => {
    const outer = validateOuter(body, [['partner_id'], ['payload', true]]);
    if (Object.keys(outer).length) return error('Invalid request', 422, outer);
    const payloadErrs = validatePayload(type, body.payload);
    if (Object.keys(payloadErrs).length) return error(`Invalid payload for ${type}`, 422, payloadErrs);
    return success(listShape);
  };
}

const haloClients = psaLookup('halo', [{ id: 1, name: 'Mock Halo Client A' }, { id: 2, name: 'Mock Halo Client B' }]);
const freshserviceRequesters = psaLookup('freshservice', [{ id: 1, name: 'QA Agent (qa@example.test)' }]);
const freshserviceCategories = psaLookup('freshservice', [{ id: 1, name: 'Incident' }]);
const freshserviceDepartments = psaLookup('freshservice', [{ id: 1, name: 'IT' }]);
const autotaskQueues = psaLookup('autotask', [{ id: 1, name: 'Triage Queue' }]);
const autotaskStatuses = psaLookup('autotask', [{ id: 1, name: 'New' }]);

// --- tickets ---------------------------------------------------------------

function mockTicket(id, overrides = {}) {
  return {
    id: Number(id), subject: 'Mock ticket subject', description: 'Mock ticket description',
    company_name: 'QA Mock Company', company_identify: 'MOCKCO', company_id: '16504', partner_id: 1, partner_name: 'QA Mock Partner',
    severity_score: 6, priority_score: 6, status_name: 'New', type_name: 'Alert',
    opened: Math.floor(Date.now() / 1000), ticket_external_id: null, ticket_external_id_extra: null, external_id: null,
    activity_name: 'Triage', issue_type_name: 'Ticket', status: 'New', service: 'ThreatRespond',
    priority: 'Medium', severity: 'Medium', team_name: 'SOC', bookmark: 0,
    previous_ticket_id: null, next_ticket_id: null, assigned_to: 'Unassigned', last_note: null,
    quick_action: { start_investigation: true, convert_incident: true, close: true, assign_ticket_to: true, reopen: false, resync: true, containment: true },
    total_notes: 0, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), closed_at: null,
    ...overrides,
  };
}

function ticketsGetAll(req) {
  if ((getBearerToken(req) || '').startsWith('unauthorized')) return error('unauthorized', 401);
  return doubleNestedSuccess([mockTicket(1)], null, { total: 1, per_page: 25 });
}

function ticketsGetOne(id) {
  if (String(id) === '999999999') return laravelServerError();
  return doubleNestedSuccess(mockTicket(id), null, { total: 1 });
}

function ticketsCreate(body) {
  if (Number(body.company_id) === 999999999) return error('Company not found');
  const id = nextId();
  // Real bug: successResponse($tickets) is called with no explicit $code, so
  // the OUTER HTTP status is always 200 even though the inner presenter's own
  // status.code is 201.
  return { code: 200, body: { status: 'Success', message: null, data: { status: { code: 201, message: 'Ticket created' }, data: { id, ...mockTicket(id) }, meta: { total: 1 } } } };
}

function ticketsAssignedTo() {
  return success([{ name: 'SOC', id: 1, children: [] }, { name: 'Partner', id: 4, children: [{ id: 1, name: 'QA Mock User' }] }, { name: 'Subscriber', id: 5, children: [] }]);
}

function ticketsAction(kind, ticketId) {
  return doubleNestedSuccess({ id: Number(ticketId), action: kind }, `${kind} success`, { total: 1 });
}

// --- containment ------------------------------------------------------------

function containment(kind, body, req) {
  // Real bug: throw_unless(hasAnyRole(['vijilan_soc','vijilan_master']), new
  // Exception('Access denied', 403)) is UNCAUGHT -- a plain Exception, not an
  // HttpException, so Laravel's default handler renders it as a raw 500, not
  // the intended 403.
  if ((getBearerToken(req) || '').startsWith('non_soc')) return laravelServerError();
  if ((body.company_id || '').toString() === '16505') return laravelNotFound('Credential not found');
  if (kind === 'block' && body.user_id === 'already-disabled-user') {
    // $response IS a real ResponseInterface here (unlike the Ticket-module
    // double-nesting bug) -- errorResponse() unwraps it to a plain string
    // message, it just still forces the HTTP code to 500 regardless of the
    // real inner 400.
    return error('User already disabled, no action performed', 500);
  }
  const messages = { block: 'User disabled', unblock: 'User enabled', revoke: "User's sessions revoked" };
  return success([], messages[kind]);
}

// --- notes / attachments / detections ---------------------------------------

function ticketNoteAction() {
  return doubleNestedSuccess({ issueNote: nextId() }, null, { total: 1 });
}

function ticketBulkNotes(body) {
  const ids = body.ticket_id || [];
  return success(ids.map((id) => ({ status: { code: 200, message: 'ok' }, data: { issueNote: nextId() }, meta: { total: 1 } })));
}

function ticketAllNotes() {
  return doubleNestedSuccess([{ id: 1, note: 'Mock note', author: 'QA Mock User', status: 'active', scope: 'Partner', team: 'SOC', owner: true, attachments: [], created_at: new Date().toISOString() }], null, { total: 1 });
}

function ticketAttachments() {
  return success([{ id: 1, name: 'mock-attachment.pdf' }], 'Get all attachments successfully');
}

function ticketDownloadAttachment(attachmentId) {
  if (String(attachmentId) === '999999999') return error('Unable to get attachment');
  return success('https://partner-portal-dev--issue-attachments.s3.amazonaws.com/mock-ticket-attachment.pdf', 'Get attachment successfully');
}

function ticketCreateNoteAttachment() {
  return success([{ id: nextId(), issue_note_id: 1, attachment: 'mock/note-attachment.pdf', created_at: Math.floor(Date.now() / 1000), updated_at: Math.floor(Date.now() / 1000) }]);
}

function detectionsHeader() {
  return doubleNestedSuccess([{ detection_id: 1, detection_name: 'Mock Detection', pattern_hash: 'mockpatternhash1', first_seen: '2026-01-01 00:00:00 UTC', last_seen: '2026-01-01 01:00:00 UTC' }], null, { total: 1 });
}

function detectionEvents() {
  return doubleNestedSuccess({ header: { vEventTime: 'Time', vInfoSource: 'Source' }, items: [{ vEventTime: '2026-01-01 00:00:00 UTC', vInfoSource: 'mock-host' }] }, null, { total: 1 });
}

// --- companies ---------------------------------------------------------------

function companiesGetAll() {
  return success([{ company_id: 16504, company_name: 'QA Mock Company', company_identify: 'MOCKCO', partner_name: 'QA Mock Partner', partner_id: 1 }]);
}

function companiesExportList() {
  return success('https://partner-portal-dev--issue-attachments.s3.amazonaws.com/companies_export__mock.xlsx', 'Export file generated successfully');
}

function companiesListWithFilters() {
  return success({
    items: [{
      companyId: 16504, companyName: 'QA Mock Company', market: 'MSP',
      contracts: [{ contractId: 1, productName: 'ThreatRespond', service: 'ThreatRespond', paymentTerm: 12, scopeLimit: 100, startDate: '2026-01-01', optOutLimitDate: null, anniversaryDate: '2027-01-01', stage: 'ongoing', priceValue: 100, totalAssets: 5 }],
      quick_action: { upgrade_service: true, change_products: true, terms: true, export_data: true, request_cancel: true, auto_renewal: true, sof: true },
      export_data_url: null, sof_url: null, auto_renewal_status: true,
    }],
    pagination: { current_page: 1, last_page: 1, total: 1, per_page: 10 },
  });
}

function companiesFilters() {
  return success({ companies: [{ company_id: 16504, company_name: 'QA Mock Company' }], contract_stages: ['new', 'ongoing', 'review'] });
}

function companiesDashboardTemplates() {
  return success([{ company_id: 16504, company_identify: 'MOCKCO', company_name: 'QA Mock Company', partner_id: 1, partner_name: 'QA Mock Partner', total_dashboard_templates: 2 }]);
}

function companiesGetById(id) {
  if (String(id) === '999999999') return laravelServerError();
  return success({
    company_id: Number(id), company_identify: 'MOCKCO', company_name: 'QA Mock Company', company_status: 1,
    partner_id: 1, contracts: [{ contract_company_id: 1, contract_product_id: 1, product: { product_id: 1, product_name: 'ThreatRespond' } }],
  });
}

function companiesExportData(id) {
  if (String(id) === '16505') return error('There is no active contract for this company', 400);
  return success([], 'A notification will be sent to the email address mock@example.test within 72 hours.');
}

function companiesAddProduct(companyId) {
  if (String(companyId) === '16505') return doubleNestedError(500, 'Generic Error when trying to add product');
  return presenter(200, 'Product added', { company_id: Number(companyId) });
}

function companiesRequestCancel() {
  return success('', 'Contract cancelation requested');
}

function companiesUpdateTermBroken() {
  // Real bug: GeneratePDFRepository::update() contains a live dd($partner) --
  // halts the request with a var_dump body, never returns JSON.
  return { code: 200, body: 'array(1) {\n  ["partner"]=>\n  string(9) "mock-dump"\n}\n', raw: true };
}

function companiesSwitchAutoRenew(companyId) {
  if (String(companyId) === '16506') return error('Only annual terms are allowed', 400);
  return success('', 'Switch of auto renew executed');
}

function companiesCommPlanUsers() {
  return success([{ id: 1, name: 'QA Mock User', email: 'mock@example.test' }]);
}

function companiesCommPlanByUser(companyId) {
  const plan = communicationPlans.get(Number(companyId));
  if (!plan) return error('communication plan not exists', 400);
  return success(plan);
}

function companiesCommPlanStore(companyId, body) {
  if (communicationPlans.has(Number(companyId))) return error('A Communication Plan already exist for this company', 400);
  const plan = { id: nextId(), firstPointContact: body.first_point_contact, notificationList: body.notification_list, emergencyContacts: body.emergency_contacts, afterHoursProtocol: body.after_hours_protocol, weekendHolidaysProtocol: body.weekend_holidays_protocol, companyId: Number(companyId), createddUser: 1, updatedUser: null };
  communicationPlans.set(Number(companyId), plan);
  return success(plan, 'Communication Plan was created');
}

function companiesCommPlanUpdate(companyId, planId, body) {
  const plan = communicationPlans.get(Number(companyId));
  if (!plan || plan.id !== Number(planId)) return error('Communication Plan not found', 404);
  Object.assign(plan, { firstPointContact: body.first_point_contact, notificationList: body.notification_list, emergencyContacts: body.emergency_contacts, afterHoursProtocol: body.after_hours_protocol, weekendHolidaysProtocol: body.weekend_holidays_protocol });
  return success(plan, 'Communication Plan was updated');
}

function companiesCommPlanGet(companyId, planId) {
  const plan = communicationPlans.get(Number(companyId));
  if (!plan || plan.id !== Number(planId)) return error('Communication Plan not found', 404);
  return success(plan, 'Communication Plan was updated'); // real bug: message says "updated" even for GET
}

// PolicyController: currently entirely broken (PolicyService is missing the
// methods this controller calls -- regression from commit c83cd599). Every
// route surfaces as a raw, non-enveloped 500.
function policyBroken() { return laravelServerError(); }

// --- assets --------------------------------------------------------------

function mockAsset(id, overrides = {}) {
  return {
    asset_id: Number(id), asset_info_source: 'qa-mock-host', asset_status: 'new', asset_origin: 'portalManually',
    asset_note: '', contract_location_id: 0, contract_company_id: 1, info_source_type: 'hostname', asset_data_volume: '10',
    company_id: 16504, partner_id: 1, user_id: 1, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    ...overrides,
  };
}

function assetsGetAll(query) {
  if (!query.company_id) {
    return success({ items: [{ company_name: 'QA Mock Company', company_id: 16504, product_family: 'Threat Respond', assets: [] }], pagination: { total: 1, per_page: 25, current_page: 1, last_page: 1, from: 1, to: 1 } });
  }
  const asset = mockAsset(1, {
    asset_type_id: 3, asset_type: 'Server', asset_vendor_id: 1, asset_vendor: 'Generic', asset_family: 'Generic', asset_family_id: 1,
    quick_action: { check_events: true, view: true, edit: true, delete: true },
  });
  return success({ items: [{ company_name: 'QA Mock Company', company_id: 16504, product_family: 'Threat Respond', assets: [asset] }], pagination: { total: 1, per_page: 25, current_page: 1, last_page: 1, from: 1, to: 1 } });
}

function assetsItems() {
  return success([{ asset_item_id: 1, asset_item_stage: 'active', asset_type: { asset_type_id: 3, asset_type_name: 'Server' }, asset_vendor: { asset_vendor_id: 1, asset_vendor_name: 'Generic' }, asset_family: { asset_family_id: 1, asset_family_name: 'Generic' }, asset_technology: { asset_technology_id: 1, asset_technology_name: 'System', asset_technology_machine_name: 'system' } }]);
}

function assetsItemsFilters() {
  return success([{ asset_item_id: 1, asset_type: 'Server', label: 'Generic | Generic', selected: false }]);
}

function assetsFilters() {
  return success([
    { name: 'companies', children: [{ id: 16504, name: 'QA Mock Company' }] },
    { name: 'products', children: [] },
    { name: 'info_source_type', children: [{ id: 'hostname', name: 'Hostname' }, { id: 'ip_address', name: 'Ip Address' }, { id: 'null', name: 'Not Found' }] },
    { name: 'asset_type', children: [{ id: 3, name: 'Server' }] },
    { name: 'asset_vendor', children: [{ id: 1, name: 'Generic' }] },
    { name: 'asset_family', children: [{ id: 1, name: 'Generic' }] },
    { name: 'status', children: [{ id: 'activated', name: 'Activated' }, { id: 'new', name: 'New' }] },
  ]);
}

function assetsCreateFilters() {
  return success([{ name: 'companies', children: [{ id: 16504, name: 'QA Mock Company' }] }, { name: 'asset_type', children: [{ id: 3, name: 'Server' }] }]);
}

function assetsGetOne(id) {
  if (String(id) === '999999999') return success([]);
  return success([mockAsset(id, { asset_detail: { asset_detail_id: 1, asset_id: Number(id), asset_hostname: 'qa-mock-host' } })]);
}

function assetsRemove(id) {
  if (String(id) === '999') return error('You have no permissions to access this asset!');
  return success([], 'Asset removed successfully');
}

function assetsEdit(id, body) {
  const workstationId = '2';
  if (String(id) === workstationId && !body.asset_model) return error('The asset asset_model field is required.');
  return success('The asset was successfully updated.');
}

function assetsCreate(body) {
  if (Number(body.company_id) === 999999999) return error('Contract_Company not found');
  return success(mockAsset(nextId(), { company_id: Number(body.company_id) }));
}

function assetsDiscover(body) {
  const known = ['carbon_black', 'cortex', 'crowdstrike', 'cylance', 'office365', 'sentinelone', 'sophos', 'symantec', 'microsoft_defender'];
  if (!known.includes(body.product_name)) return error('There was an error processing your request, please try again later!');
  return success('Your request has been submitted. This process should take 1~2 minutes to complete.');
}

function assetsFieldsByType(type) {
  const shapes = {
    1: [{ field: 'asset_hostname', label: 'Hostname', type: 'text', required: true }],
    2: [{ field: 'asset_hostname', label: 'Hostname', type: 'text', required: true }],
    3: [{ field: 'asset_hostname', label: 'Hostname', type: 'text', required: true }],
    4: [{ field: 'asset_info_source', label: 'Info Source (Agent ID)', type: 'text', required: true }],
    5: [{ field: 'asset_family_id', label: 'Vendor / Family', type: 'select', required: true }],
    6: [{ field: 'asset_full_name', label: 'Full name', type: 'text', required: true }],
  };
  const shape = shapes[String(type)];
  if (!shape) return laravelServerError(); // real bug: UnhandledMatchError, no default arm
  return { code: 200, body: shape }; // real bug: raw array, no ApiResponser envelope at all
}

function assetsBulkActivate() { return success('The bulk action has been completed successfully (1 activated ).'); }
function assetsBulkRemove() { return success('The bulk action has been completed successfully (1 removed).'); }
function assetsExport() { return success('https://partner-portal-dev--issue-attachments.s3.amazonaws.com/assets_export__mock.xlsx', 'Export file generated successfully'); }

function assetsCheckEvents(id) {
  if (String(id) === '999999999') return error('Asset not found ', 404);
  if (String(id) === '2') return error('Incorrect Asset Type', 403);
  return success({ info: { start_date: '2026-01-01 00:00:00', end_date: '2026-01-01 01:00:00', client: 'QA Mock Company', hostname: 'qa-mock-host', ip_address: null }, items: [{ Time: '2026-01-01 00:00:00', Source: 'qa-mock-host', Count: 3 }] });
}

function assetsImport() {
  return success([{ name: 'asset', children: [{ firstname: 'QA', lastname: 'Mock', email: 'qa@example.test' }] }, { name: 'total', children: { count: 1 } }]);
}

// --- connectors ---------------------------------------------------------------

function connectorsFilters() {
  return success([
    { name: 'companies', children: [{ id: 16504, name: 'QA Mock Company' }] },
    { name: 'products', children: [{ id: 'netdocuments', name: 'NetDocuments' }] },
    { name: 'status', children: [{ id: 'online', name: 'Online' }, { id: 'offline', name: 'Offline' }, { id: 'deploying', name: 'Deploying' }] },
  ]);
}

function connectorsGetAll() {
  const rows = [...connectors.values()].map((c) => ({
    id: c.credential_id, uuid: c.uuid, cloud_connector_name: c.cloud_connector_name, type: c.type, config: c.config,
    status: c.status, credential_id: c.credential_id, siem_id: c.siem_id, updated_at: new Date().toISOString(), created_at: new Date().toISOString(),
    credential: { collector_name: `#${c.credential_id}` }, partner_id: 1, company_id: c.company_id, connector_type: c.type,
    orgname: 'QA Mock Company', company_identify: 'MOCKCO',
  }));
  return success({ current_page: 1, data: rows, from: 1, last_page: 1, per_page: 25, to: rows.length, total: rows.length }, null);
}

function connectorsGetById(uuid) {
  const c = connectors.get(uuid);
  if (!c) return error('Invalid connector id', 404);
  return success(c);
}

function connectorsCreate(body) {
  if (Number(body.company_id) === 999999999) return error('Invalid Company');
  const dup = [...connectors.values()].find((c) => c.type === body.credential_type && String(c.credential_id) === String(body.credential_id) && String(c.company_id) === String(body.company_id));
  if (dup) return error('There is already a connector registered with same type and same credential', 400);
  const uuid = `mock-${nextId()}`;
  const id = nextId();
  connectors.set(uuid, { id, uuid, cloud_connector_name: body.cloud_connector_name, type: body.credential_type, credential_id: body.credential_id, company_id: Number(body.company_id), siem_id: body.siem_id, status: 'deploying', config: {} });
  return presenter(201, 'Connector created', { cloud_connector_name: body.cloud_connector_name, uuid: id, id, status: 'deploying' });
}

function connectorsEdit(uuid, body) {
  const c = connectors.get(uuid);
  if (!c) return error('Invalid Connector', 400);
  if (body.cloud_connector_name) c.cloud_connector_name = body.cloud_connector_name;
  return presenter(200, 'Connector updated', { cloud_connector_name: c.cloud_connector_name, uuid: c.uuid });
}

function connectorsDelete(uuid, req) {
  if ((getBearerToken(req) || '').startsWith('non_vijilan')) return error("You don't have permission to perform this action.", 403);
  connectors.delete(uuid);
  return success([], 'connector delete with success');
}

function connectorsEnable(body) {
  const c = connectors.get(body.uuid);
  if (!c) return error('Invalid connector id');
  if (c.status === 'deploying') return error('Connector is in a deploying situation', 400);
  c.status = 'online';
  return success(c, 'connector enabled with success');
}

function connectorsDisable(body, req) {
  const c = connectors.get(body.uuid);
  if (!c) return error('Invalid connector id');
  if (c.status === 'deploying') return error('Connector is in a deploying situation', 400);
  c.status = 'offline';
  return success(c, 'connector disabled with success');
}

// --- revamp -------------------------------------------------------------------

function revampFromVendor(body) {
  const issueId = nextId();
  const issueSyncId = nextId();
  revampIssues.set(issueId, { status_id: 1, description: body.description || '', updated_at: body.updated_at || new Date().toISOString() });
  revampIssueSyncByTicket.set(String(body.ticket_id), { issue_id: issueId, issue_sync_id: issueSyncId, updated_external_at: null, company_id: body.company_id, client_id: null });
  return { code: 201, body: { issue_id: issueId, issue_sync_id: issueSyncId } };
}

function revampUpdateStatus(issueId, body) {
  const idx = STATUS_NAMES.findIndex((n) => n.toLowerCase() === String(body.status_name || '').toLowerCase());
  if (idx === -1) return { code: 404, body: { error: 'Status not found' } };
  const issue = revampIssues.get(Number(issueId));
  if (issue) issue.status_id = idx + 1;
  return { code: 200, body: { ok: true } };
}

function revampUpdateDescription(issueId, body) {
  const issue = revampIssues.get(Number(issueId));
  if (issue) issue.description = body.description;
  return { code: 200, body: { ok: true } };
}

function revampUpsertNote(issueId, body) {
  const key = `${issueId}:${body.external_note_id}`;
  const existing = revampNotes.get(key);
  if (!existing) {
    const noteId = nextId();
    revampNotes.set(key, { note_id: noteId, updated_external_at: body.updated_at });
    return { code: 200, body: { note_id: noteId, skipped: false } };
  }
  if (new Date(body.updated_at) > new Date(existing.updated_external_at)) {
    existing.updated_external_at = body.updated_at;
    return { code: 200, body: { note_id: existing.note_id, skipped: false } };
  }
  return { code: 200, body: { note_id: existing.note_id, skipped: true } };
}

function revampPendingAttachments(issueId, type, items) {
  return { code: 200, body: items.map((item) => {
    const key = `${issueId}:${type}:${item.external_id}`;
    return { external_id: item.external_id, needs_sync: !revampAttachments.has(key) };
  }) };
}

function revampUpsertAttachment(issueId, type, body) {
  const key = `${issueId}:${type}:${body.external_id}`;
  revampAttachments.set(key, true);
  return { code: 200, body: { ok: true } };
}

const REVAMP_KNOWN_CLIENT_ID = '1'; // matches revamp_client_id's collection default
const REVAMP_NO_COMPANY_CLIENT_ID = '999999999'; // matches revamp_client_id_no_company's collection default

function revampResolve(body) {
  if (!['halo', 'autotask'].includes(body.integrator_type)) return { code: 404, body: { error: 'Unsupported integrator type' } };
  const clientId = String(body.client_id);
  if (clientId === REVAMP_NO_COMPANY_CLIENT_ID) return { code: 404, body: { error: 'Company not found' } };
  if (clientId !== REVAMP_KNOWN_CLIENT_ID) return { code: 404, body: { error: 'Integrator not found' } };

  const sync = revampIssueSyncByTicket.get(String(body.ticket_id));
  const credentials = { tenant_id: 't', client_id: 'c', client_secret: 's', base_url: 'https://halo.example.test' };
  if (!sync) {
    return { code: 200, body: { is_new: true, company_id: 16504, partner_id: 1, credentials, config: {} } };
  }
  return { code: 200, body: { is_new: false, issue_id: sync.issue_id, issue_sync_id: sync.issue_sync_id, updated_external_at: sync.updated_external_at, credentials, config: {} } };
}

// --- router ------------------------------------------------------------------

async function router(req, res) {
  const fullUrl = req.url;
  const path = fullUrl.split('?')[0];
  const query = parseQuery(fullUrl);
  const method = req.method;
  let m;

  // --- auth (shared across every collection except Revamp) ---
  if (method === 'POST' && path === '/users/login') return respond(res, handleLogin(await readBody(req)));
  if (method === 'POST' && path === '/users/verify-mfa') return respond(res, handleVerifyMfa(req, await readBody(req)));
  if (method === 'POST' && path === '/users/refresh-token') return respond(res, handleRefreshToken(await readBody(req)));
  if (method === 'POST' && path === '/users/logout') return send(res, 200, { message: 'Logout with success!' });

  // --- revamp: basicAuth only, no JWT ---
  if (path.startsWith('/revamp')) {
    if (!requireBasicAuth(req)) return send(res, 401, 'Unauthorized', 'text/plain');
    const body = ['POST', 'PUT'].includes(method) ? await readBody(req) : {};
    if (method === 'POST' && path === '/revamp/issues/from-vendor') return respond(res, revampFromVendor(body));
    if (method === 'PUT' && (m = path.match(/^\/revamp\/issues\/([^/]+)\/status$/))) return respond(res, revampUpdateStatus(m[1], body));
    if (method === 'PUT' && (m = path.match(/^\/revamp\/issues\/([^/]+)\/description$/))) return respond(res, revampUpdateDescription(m[1], body));
    if (method === 'POST' && (m = path.match(/^\/revamp\/issues\/([^/]+)\/notes$/))) return respond(res, revampUpsertNote(m[1], body));
    if (method === 'POST' && (m = path.match(/^\/revamp\/issues\/([^/]+)\/notes\/([^/]+)\/attachments\/pending$/))) return respond(res, revampPendingAttachments(m[1], 'note', body));
    if (method === 'POST' && (m = path.match(/^\/revamp\/issues\/([^/]+)\/notes\/([^/]+)\/attachments$/))) return respond(res, revampUpsertAttachment(m[1], 'note', body));
    if (method === 'POST' && (m = path.match(/^\/revamp\/issues\/([^/]+)\/attachments\/pending$/))) return respond(res, revampPendingAttachments(m[1], 'ticket', body));
    if (method === 'POST' && (m = path.match(/^\/revamp\/issues\/([^/]+)\/attachments$/))) return respond(res, revampUpsertAttachment(m[1], 'ticket', body));
    if (method === 'POST' && path === '/revamp/integrators/resolve') return respond(res, revampResolve(body));
    return send(res, 404, { error: 'Not found in mock' });
  }

  // Everything below requires an active JWT session.
  if (!requireSession(req)) return send(res, 401, { status: 'Error', message: 'Unauthenticated.' });

  const body = ['POST', 'PUT', 'PATCH'].includes(method) ? await readBody(req) : {};

  // --- integrators/settings ---
  if (method === 'POST' && path === '/integrators/settings/validate-credentials') return respond(res, settingsValidateCredentials(body));
  if (method === 'POST' && path === '/integrators/settings/statuses') return respond(res, settingsStatuses(body));
  if (method === 'POST' && path === '/integrators/settings/fields') return respond(res, settingsFields(body));
  if (method === 'POST' && path === '/integrators/settings/get-integrator') return respond(res, settingsGetIntegrator(body));
  if (method === 'POST' && path === '/integrators/settings') return respond(res, settingsStore(body));
  if (method === 'GET' && (m = path.match(/^\/integrators\/settings\/([^/]+)$/))) return respond(res, settingsShow(m[1]));
  if (method === 'PUT' && (m = path.match(/^\/integrators\/settings\/([^/]+)$/))) return respond(res, settingsUpdate(m[1], body));

  // --- integrators/halo, freshservice, autotask ---
  if (method === 'POST' && path === '/integrators/halo/clients') return respond(res, haloClients(body));
  if (method === 'POST' && path === '/integrators/freshservice/requesters') return respond(res, freshserviceRequesters(body));
  if (method === 'POST' && path === '/integrators/freshservice/categories') return respond(res, freshserviceCategories(body));
  if (method === 'POST' && path === '/integrators/freshservice/departments') return respond(res, freshserviceDepartments(body));
  if (method === 'POST' && path === '/integrators/autotask/queues') return respond(res, autotaskQueues(body));
  if (method === 'POST' && path === '/integrators/autotask/statuses') return respond(res, autotaskStatuses(body));

  // --- tickets ---
  if (method === 'GET' && path === '/tickets') return respond(res, ticketsGetAll(req));
  if (method === 'GET' && path === '/tickets/export') return respond(res, success('https://partner-portal-dev--issue-attachments.s3.amazonaws.com/ticket_export__mock.xlsx', 'Export file generated successfully'));
  if (method === 'GET' && path === '/tickets/filters') {
    return respond(res, success([
      { name: 'status', children: [{ id: 1, name: 'New' }, { id: 2, name: 'Open' }, { id: 6, name: 'Closed' }] },
      { name: 'team', children: [{ id: 1, name: 'SOC' }] }, { name: 'type', children: [{ id: 1, name: 'Alert' }] },
      { name: 'severity', children: [{ id: 1, name: 'Low' }] }, { name: 'Open date', children: [{ id: 1, name: 'Last 24 hours' }] },
      { name: 'company', children: [{ id: 16504, name: 'QA Mock Company' }] },
    ]));
  }
  if (method === 'GET' && path === '/tickets/resolution-classification') {
    return respond(res, success(['malicious', 'benign', 'false_positive', 'not_applicable', 'unknown'].map((v) => ({ value: v, label: v.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) }))));
  }
  if (method === 'POST' && path === '/tickets/action/create') return respond(res, ticketsCreate(body));
  if (method === 'GET' && (m = path.match(/^\/tickets\/(\d+)$/))) return respond(res, ticketsGetOne(m[1]));
  if (method === 'GET' && (m = path.match(/^\/tickets\/(\d+)\/assigned_to$/))) return respond(res, ticketsAssignedTo());
  if (method === 'PATCH' && (m = path.match(/^\/tickets\/(\d+)\/action\/assigned$/))) return respond(res, ticketsAction('assigned', m[1]));
  if (method === 'PATCH' && (m = path.match(/^\/tickets\/(\d+)\/action\/incident$/))) return respond(res, ticketsAction('incident', m[1]));
  if (method === 'PATCH' && (m = path.match(/^\/tickets\/(\d+)\/action\/investigation$/))) return respond(res, ticketsAction('investigation', m[1]));
  if (method === 'PATCH' && (m = path.match(/^\/tickets\/(\d+)\/action\/resync$/))) {
    // Real behavior: the blocked-origin case is a LOCAL exception caught by
    // this method's own try/catch and passed to errorResponse() as a plain
    // string (`$exception->getMessage()`), NOT the double-nested-array bug
    // (that only happens when the raw Aurora response array reaches
    // errorResponse() directly, untouched by a local catch).
    if (m[1] === '3') return respond(res, error('Ticket not synchronized'));
    return respond(res, ticketsAction('resync', m[1]));
  }
  if (method === 'PATCH' && (m = path.match(/^\/tickets\/(\d+)\/action\/bookmark$/))) {
    if (body.watchlist === undefined) return respond(res, error('The given data was invalid.'));
    return respond(res, ticketsAction('bookmark', m[1]));
  }
  if (method === 'PATCH' && (m = path.match(/^\/tickets\/(\d+)\/action\/reopen$/))) {
    if (m[1] !== '2') return respond(res, error('Action not accepted'));
    return respond(res, ticketsAction('reopen', m[1]));
  }
  if (method === 'PATCH' && (m = path.match(/^\/tickets\/(\d+)\/action\/resolution-classification$/))) {
    if (m[1] === '999999999') return respond(res, error('Ticket not found', 404));
    const valid = ['malicious', 'benign', 'false_positive', 'not_applicable', 'unknown'];
    if (!valid.includes(body.resolution_classification)) {
      // The one endpoint in this controller that catches ValidationException
      // explicitly and returns it through ApiResponser (real 422, {status:
      // 'Error',...}) instead of Laravel's native shape.
      return respond(res, error({ resolution_classification: ['The selected resolution classification is invalid.'] }, 422));
    }
    return respond(res, success({ resolution_classification: body.resolution_classification }));
  }

  // containment
  if (method === 'PATCH' && (m = path.match(/^\/tickets\/(\d+)\/action\/containment\/block-user$/))) return respond(res, containment('block', body, req));
  if (method === 'PATCH' && (m = path.match(/^\/tickets\/(\d+)\/action\/containment\/unblock-user$/))) return respond(res, containment('unblock', body, req));
  if (method === 'PATCH' && (m = path.match(/^\/tickets\/(\d+)\/action\/containment\/revoke-session$/))) return respond(res, containment('revoke', body, req));
  if (method === 'GET' && (m = path.match(/^\/tickets\/(\d+)\/containment\/search-user$/))) {
    return respond(res, doubleNestedSuccess([{ id: '1', name: 'QA Mock User', email: 'qa@example.test', principal: 'qa@example.test', department: 'IT', enabled: true }], null, { total: 1 }));
  }

  // notes
  if (method === 'POST' && (m = path.match(/^\/tickets\/(\d+)\/action\/note$/))) {
    if ((getBearerToken(req) || '').startsWith('unauthorized')) return respond(res, error('unauthorized', 401));
    return respond(res, ticketNoteAction());
  }
  if (method === 'POST' && path === '/tickets/bulk/action/notes') return respond(res, ticketBulkNotes(body));
  if (method === 'GET' && (m = path.match(/^\/tickets\/(\d+)\/notes$/))) return respond(res, ticketAllNotes());

  // attachments
  if (method === 'GET' && (m = path.match(/^\/tickets\/(\d+)\/attachments$/))) return respond(res, ticketAttachments());
  if (method === 'GET' && (m = path.match(/^\/tickets\/(\d+)\/attachments\/(\d+)$/))) return respond(res, ticketDownloadAttachment(m[2]));
  if (method === 'GET' && (m = path.match(/^\/tickets\/(\d+)\/notes\/attachments\/(\d+)$/))) return respond(res, ticketDownloadAttachment(m[2]));
  if (method === 'POST' && (m = path.match(/^\/tickets\/(\d+)\/notes\/(\d+)\/action\/attach$/))) return respond(res, ticketCreateNoteAttachment());

  // detections
  if (method === 'GET' && (m = path.match(/^\/tickets\/(\d+)\/detections$/))) return respond(res, detectionsHeader());
  if (method === 'GET' && (m = path.match(/^\/tickets\/(\d+)\/detections\/([^/]+)$/))) return respond(res, detectionEvents());
  if (method === 'GET' && (m = path.match(/^\/tickets\/(\d+)\/detections\/([^/]+)\/export$/))) {
    return send(res, 200, 'https://partner-portal-dev--issue-attachments.s3.amazonaws.com/detections_export__mock.xlsx', 'text/plain');
  }

  // --- companies ---
  if (method === 'GET' && path === '/companies') return respond(res, companiesGetAll());
  if (method === 'GET' && path === '/companies/list/export') return respond(res, companiesExportList());
  if (method === 'GET' && path === '/companies/list') return respond(res, companiesListWithFilters());
  if (method === 'GET' && path === '/companies/filters') return respond(res, companiesFilters());
  if (method === 'GET' && path === '/companies/list/dashboard-templates') return respond(res, companiesDashboardTemplates());
  if (method === 'GET' && path === '/companies/communication-plan/users') return respond(res, companiesCommPlanUsers());
  if (method === 'GET' && (m = path.match(/^\/companies\/communication-plan\/(\d+)$/))) return respond(res, companiesCommPlanByUser(m[1]));
  if (method === 'GET' && path === '/companies/policies/filters') return respond(res, policyBroken());
  if (method === 'GET' && (m = path.match(/^\/companies\/(\d+)\/policies$/))) return respond(res, policyBroken());
  if (method === 'GET' && (m = path.match(/^\/companies\/(\d+)\/policies\/duc\/(\d+)$/))) return respond(res, policyBroken());
  if (method === 'GET' && (m = path.match(/^\/companies\/(\d+)\/policies\/history$/))) return respond(res, policyBroken());
  if (method === 'POST' && (m = path.match(/^\/companies\/(\d+)\/policies\/duc\/(\d+)$/))) return respond(res, policyBroken());
  if (method === 'POST' && (m = path.match(/^\/companies\/(\d+)\/communication-plan$/))) return respond(res, companiesCommPlanStore(m[1], body));
  if (method === 'PUT' && (m = path.match(/^\/companies\/(\d+)\/communication-plan\/(\d+)$/))) return respond(res, companiesCommPlanUpdate(m[1], m[2], body));
  if (method === 'GET' && (m = path.match(/^\/companies\/(\d+)\/communication-plan\/(\d+)$/))) return respond(res, companiesCommPlanGet(m[1], m[2]));
  if (method === 'GET' && (m = path.match(/^\/companies\/(\d+)\/export-data$/))) return respond(res, companiesExportData(m[1]));
  if (method === 'POST' && (m = path.match(/^\/companies\/(\d+)\/add-product$/))) return respond(res, companiesAddProduct(m[1]));
  if (method === 'POST' && (m = path.match(/^\/companies\/(\d+)\/request-cancel$/))) return respond(res, companiesRequestCancel());
  if (method === 'GET' && (m = path.match(/^\/companies\/(\d+)\/partners$/))) return respond(res, success({ partner_name: 'QA Mock Partner', partner_id: 1 }));
  if (method === 'GET' && (m = path.match(/^\/companies\/(\d+)\/products$/))) return respond(res, success({ name: 'products', children: { threatrespond: 'ThreatRespond' } }));
  if (method === 'PATCH' && (m = path.match(/^\/companies\/(\d+)\/update-term$/))) {
    const r = companiesUpdateTermBroken();
    return send(res, r.code, r.body, 'text/plain');
  }
  if (method === 'PATCH' && (m = path.match(/^\/companies\/(\d+)\/switch-auto-renew$/))) return respond(res, companiesSwitchAutoRenew(m[1]));
  if (method === 'GET' && (m = path.match(/^\/companies\/(\d+)$/))) return respond(res, companiesGetById(m[1]));

  // --- assets ---
  if (method === 'GET' && path === '/assets') {
    if (query.per_page === undefined || query.page === undefined) return respond(res, laravelValidation({ per_page: ['The per page field is required.'], page: ['The page field is required.'] }));
    return respond(res, assetsGetAll(query));
  }
  if (method === 'GET' && path === '/assets/items') return respond(res, assetsItems());
  if (method === 'GET' && path === '/assets/items/filters') return respond(res, assetsItemsFilters());
  if (method === 'GET' && path === '/assets/filters') return respond(res, assetsFilters());
  if (method === 'GET' && path === '/assets/create/filters') return respond(res, assetsCreateFilters());
  if (method === 'GET' && path === '/assets/export') return respond(res, assetsExport());
  if (method === 'GET' && (m = path.match(/^\/assets\/create\/([^/]+)\/fields$/))) {
    const r = assetsFieldsByType(m[1]);
    return send(res, r.code, r.body);
  }
  if (method === 'POST' && path === '/assets/create') return respond(res, assetsCreate(body));
  if (method === 'POST' && path === '/assets/discover') return respond(res, assetsDiscover(body));
  if (method === 'POST' && path === '/assets/import') {
    // Real endpoint checks the uploaded file's actual MIME type (csv/plain
    // only). Building a real multipart body in a Postman collection JSON is
    // possible but heavy for a contract test -- the collection instead
    // signals the scenario via ?mock_mimetype=, which this mock treats as the
    // file's MIME type would-be value.
    if (query.mock_mimetype === 'bad') return respond(res, error('Select the csv file!'));
    return respond(res, assetsImport());
  }
  if (method === 'PATCH' && path === '/assets/bulk/action/activate') return respond(res, assetsBulkActivate());
  if (method === 'PATCH' && path === '/assets/bulk/action/remove') return respond(res, assetsBulkRemove());
  if (method === 'GET' && (m = path.match(/^\/assets\/details\/([^/]+)$/))) return respond(res, assetsGetOne(m[1]));
  if (method === 'DELETE' && (m = path.match(/^\/assets\/remove\/([^/]+)$/))) return respond(res, assetsRemove(m[1]));
  if (method === 'PATCH' && (m = path.match(/^\/assets\/edit\/([^/]+)$/))) return respond(res, assetsEdit(m[1], body));
  if (method === 'GET' && (m = path.match(/^\/assets\/check-events\/([^/]+)$/))) return respond(res, assetsCheckEvents(m[1]));

  // --- connectors ---
  if (method === 'GET' && path === '/vijilan/connectors/filters') return respond(res, connectorsFilters());
  if (method === 'GET' && (path === '/vijilan/connectors/' || path === '/vijilan/connectors')) return respond(res, connectorsGetAll());
  if (method === 'POST' && (path === '/vijilan/connectors/' || path === '/vijilan/connectors')) return respond(res, connectorsCreate(body));
  if (method === 'POST' && path === '/vijilan/connectors/enable') return respond(res, connectorsEnable(body));
  if (method === 'POST' && path === '/vijilan/connectors/disable') return respond(res, connectorsDisable(body, req));
  if (method === 'GET' && (m = path.match(/^\/vijilan\/connectors\/([^/]+)$/))) return respond(res, connectorsGetById(m[1]));
  if (method === 'PUT' && (m = path.match(/^\/vijilan\/connectors\/([^/]+)$/))) return respond(res, connectorsEdit(m[1], body));
  if (method === 'DELETE' && (m = path.match(/^\/vijilan\/connectors\/([^/]+)$/))) return respond(res, connectorsDelete(m[1], req));

  return send(res, 404, { status: 'Error', message: 'Not found in mock' });
}

const server = http.createServer((req, res) => {
  router(req, res).catch((err) => {
    console.error(err);
    send(res, 500, { message: 'Mock server internal error', error: err.message });
  });
});

server.listen(PORT, () => {
  console.log(`devmsp-backend "other endpoints" mock listening on http://localhost:${PORT}`);
});
