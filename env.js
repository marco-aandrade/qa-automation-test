import dotenv from 'dotenv';

dotenv.config();

function required(value, name) {
  if (!value) {
    throw new Error(`Environment variable ${name} is required`);
  }
  return value;
}

export const ENV_CONFIG = {
  base_url: {
        partner_portal: required(process.env.LEGACY_BASE_URL,'LEGACY_BASE_URL'),
        revamp_portal: required(process.env.REVAMP_BASE_URL,'REVAMP_BASE_URL')
    },

  auth: {
    vijilan_admin: required(process.env.VIJILAN_ADMIN,'VIJILAN_ADMIN'),
    vijilan_partner: required(process.env.VIJILAN_PARTNER,'VIJILAN_PARTNER'),
    vijilan_admin_password: required(process.env.VIJILAN_ADMIN_PASSWORD,'VIJILAN_ADMIN_PASSWORD'),
    vijilan_partner_password: required(process.env.VIJILAN_PARTNER_PASSWORD, 'VIJILAN_PARTNER_PASSWORD'),
  },

  office365: {
    tenant_id: required(process.env.OFFICE365_TENANT_ID,'OFFICE365_TENANT_ID'), 
    application_id: required(process.env.OFFICE365_APPLICATION_ID,'OFFICE365_APPLICATION_ID'),
    secret_key: required(process.env.OFFICE365_SECRET_KEY,'OFFICE365_SECRET_KEY')
  },

  defender: {
    tenant_id: required(process.env.DEFENDER_TENANT_ID, 'DEFENDER_TENANT_ID'),
    application_id: required(process.env.DEFENDER_APPLICATION_ID, 'DEFENDER_APPLICATION_ID'),
    secret_key: required(process.env.DEFENDER_SECRET_KEY,'DEFENDER_SECRET_KEY')
  },

  entraid: {
    tenant_id: required(process.env.ENTRAID_TENANT_ID, 'ENTRAID_TENANT_ID'),
    application_id: required(process.env.ENTRAID_APPLICATION_ID, 'ENTRAID_APPLICATION_ID'),
    secret_key: required(process.env.ENTRAID_SECRET_KEY, 'ENTRAID_SECRET_KEY')
  },

  sentinelone: {
    auth_url: required(process.env.SENTINELONE_URL, 'SENTINELONE_URL'),
    secret_key: required(process.env.SENTINELONE_KEY, 'SENTINELONE_KEY')
  }, 
  
  netdocuments: {
    repository_id: required(process.env.NETDOCUMENTS_REPOSITORY_ID, 'NETDOCUMENTS_REPOSITORY_ID'),
    application_id: required(process.env.NETDOCUMENTS_APPLICATION_ID, 'NETDOCUMENTS_APPLICATION_ID'),
    secret_key: required(process.env.NETDOCUMENTS_SECRET_KEY, 'NETDOCUMENTS_SECRET_KEY')
  },   

  google_workspace: {
    refresh_token: required(process.env.GOOGLE_WORKSPACE_REFRESH_TOKEN, 'GOOGLE_WORKSPACE_REFRESH_TOKEN'),
    secret_key: required(process.env.GOOGLE_WORKSPACE_KEY, 'GOOGLE_WORKSPACE_KEY')
  },    
};
