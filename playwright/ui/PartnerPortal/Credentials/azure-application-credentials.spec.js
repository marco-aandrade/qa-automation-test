import { test, expect } from '@playwright/test';
const { ListCredentialsPage } = require('../../../../pages/LegacyPortal/Credentials/list-credentials-page');
const { LoginLegacyPage } = require('../../../../pages/LegacyPortal/login-page');
const env = require('dotenv').config({path: '.env'});

const azureDataset = [
  {
    name: 'Microsoft 365',
    short_name: 'Office365',
    row: 35,
    permissions: [
      'ActivityFeed.Read:',
      'ActivityFeed.ReadDlp:',
      'Directory.Read.All:',
      'SecurityEvents.Read.All:',
      'User.Read.All:'
    ]
  },
  {
    name: 'Microsoft Defender',
    short_name: 'Defender',
    row: 39,
    cloud: 'DOD',
    permissions: [
      'SecurityAlert.Read.All:',
      'SecurityEvents.Read.All:',
      'SecurityIncident.Read.All:'
    ]
  },
  {
    name: 'Microsoft Entra ID',
    short_name: 'EntraID',
    row: 36,
    cloud: 'GCC High',
    permissions: [
      'Directory.Read.All:',
      'AuditLog.Read.All:'
    ]
  }
];

test.describe('LIST Microsoft Credentials - Azure Application Credentials - Entra ID, Office365 and Microsoft Defender', () => {
   let listCredentialsPage;
   let loginPage;  

     test.beforeEach(async ({page}) => {
        loginPage = new LoginLegacyPage(page);

        await loginPage.login(
            process.env.VIJILAN_PARTNER,
            process.env.VIJILAN_PARTNER_PASSWORD
        ); 
   });

   for (const data of azureDataset){
      test(`View Credentials - ${data.name}`, async ({page}) => {
        listCredentialsPage = new ListCredentialsPage(page);
        await listCredentialsPage.navigate(); 
        await listCredentialsPage.filterAcmeSubscriber();
        await page.pause();
        await listCredentialsPage.viewAcmeOfficeCredentials(data.short_name);
        expect(page.getByRole('heading', { name: 'Azure Application Credentials' })).toBeVisible();
      });
   }

   for (const data of azureDataset){
      test(`Audit Credentials - ${data.name}`, async ({page}) => {
        listCredentialsPage = new ListCredentialsPage(page);
        await listCredentialsPage.navigate(); 
        await listCredentialsPage.filterAcmeSubscriber();

        switch(data.short_name){
          case 'Office365':
            await listCredentialsPage.auditAcmeOfficeCredentials(data.short_name);
            expect(page.getByRole('heading', { name: 'Audit (Office365_Credentials)'})).toBeVisible();
          break;
          case 'Defender':
            await listCredentialsPage.auditAcmeOfficeCredentials(data.short_name);
            expect(page.getByRole('heading', { name: 'Audit (Defender_Credentials)'})).toBeVisible();
          break;   
          case 'EntraID':
            await listCredentialsPage.auditAcmeOfficeCredentials(data.short_name);
            expect(page.getByRole('heading', { name: 'Audit (EntraId_Credentials)'})).toBeVisible();
          break;                 
        }
        
      });
   }  

    for (const data of azureDataset){
      test(`Validate Credentials - ${data.name}`, async ({page}) => {
        listCredentialsPage = new ListCredentialsPage(page);
        await listCredentialsPage.navigate(); 
        await listCredentialsPage.filterAcmeSubscriber();
        switch(data.short_name){
          case 'Office365':
            await listCredentialsPage.validateAcmeOfficeCredentials(data.short_name);
            expect(page.getByRole('heading', { name: 'MICROSOFT 365' })).toBeVisible();
            expect(page.getByRole('heading', { name: 'MANAGEMENT ACTIVITY API' })).toBeVisible();
            expect(page.getByText('Authentication:').first()).toBeVisible();
            expect(page.getByText('ActivityFeed.Read:')).toBeVisible();
            expect(page.getByText('ActivityFeed.ReadDlp:')).toBeVisible();

            expect(page.getByRole('heading', { name: 'MICROSOFT GRAPH API' })).toBeVisible();
            expect(page.getByText('Authentication:').nth(1)).toBeVisible();
            expect(page.getByText('Directory.Read.All:')).toBeVisible();
            expect(page.getByText('SecurityEvents.Read.All:')).toBeVisible();
            expect(page.getByText('User.Read.All:')).toBeVisible();
          break;
          case 'Defender':
            await listCredentialsPage.validateAcmeOfficeCredentials(data.short_name);
            expect(page.getByRole('heading', { name: 'MICROSOFT DEFENDER' })).toBeVisible();
            expect(page.getByRole('heading', { name: 'ENDPOINT API' })).toBeVisible();
            expect(page.getByText('Authentication:')).toBeVisible();
            expect(page.getByText('SecurityAlert.Read.All:')).toBeVisible();
            expect(page.getByText('SecurityEvents.Read.All:')).toBeVisible();
            expect(page.getByText('SecurityIncident.Read.All:')).toBeVisible();
          break;          
          case 'EntraID':
            await listCredentialsPage.validateAcmeOfficeCredentials(data.short_name);
            expect(page.getByRole('heading', { name: 'MICROSOFT ENTRA ID' })).toBeVisible();
            expect(page.getByRole('heading', { name: 'ENDPOINT API' })).toBeVisible();
            expect(page.getByText('Authentication:')).toBeVisible();
            expect(page.getByText('Directory.Read.All')).toBeVisible();
            expect(page.getByText('AuditLog.Read.All:')).toBeVisible();
          break;
          default:
              console.log("Validate not found");          
        }                
      });
   }   
});

