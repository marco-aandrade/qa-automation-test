
import { test, expect } from '@playwright/test';

const BASE_URL = process.env.API_URL;

const tenantA = {
  token: 'TOKEN_A',
  id: '1'
};

const tenantB = {
  token: 'TOKEN_B',
  id: '2'
};

// Contract validation example
test('Get tenant usage', async ({ request }) => {
  const response = await request.get(`${BASE_URL}/tenants/1/usage`);
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body).toHaveProperty('tenant_id');
  expect(body).toHaveProperty('usage');
});

// Resilience test
test('Handles API failure gracefully', async ({ request }) => {
  const response = await request.get(`${BASE_URL}/invalid-endpoint`);
  expect(response.status()).toBeGreaterThanOrEqual(400);
});

test('Tenant isolation - cannot access another tenant', async ({ request }) => {
  const response = await request.get(
    `${BASE_URL}/tenants/${tenantB.id}/usage`,
    {
      headers: {
        Authorization: `Bearer ${tenantA.token}`
      }
    }
  );

  expect([403, 404]).toContain(response.status());
});

test('Tenant-specific data consistency', async ({ request }) => {
  const resA = await request.get(`${BASE_URL}/tenants/${tenantA.id}/usage`, {
    headers: { Authorization: `Bearer ${tenantA.token}` }
  });

  const resB = await request.get(`${BASE_URL}/tenants/${tenantB.id}/usage`, {
    headers: { Authorization: `Bearer ${tenantB.token}` }
  });

  const dataA = await resA.json();
  const dataB = await resB.json();

  expect(dataA.tenant_id).not.toBe(dataB.tenant_id);
});

test('Cache isolation test', async ({ request }) => {
  const resA = await request.get(`${BASE_URL}/tenants/${tenantA.id}/usage`);
  const resB = await request.get(`${BASE_URL}/tenants/${tenantB.id}/usage`);

  const dataA = await resA.json();
  const dataB = await resB.json();

  expect(dataA).not.toEqual(dataB);
});