const { test, expect } = require('@playwright/test');
const { CreateCredentialsPage } = require('../../../../pages/LegacyPortal/Credentials/create-credentials-page');
const { LoginLegacyPage } = require('../../../../pages/LegacyPortal/login-page');
const env = require('dotenv').config({path: '.env'});

const azureDataset = [
  {
    name: 'Microsoft 365',
    short_name: 'Office365',
    row: 35,
    tenant_id: process.env.OFFICE365_TENANT_ID,
    application_id: process.env.OFFICE365_APPLICATION_ID,
    secret_key: process.env.OFFICE365_SECRET_KEY,
    cloud: 'GCC'
  },
  {
    name: 'Microsoft Defender',
    short_name: 'Defender',
    row: 39,
    tenant_id: process.env.DEFENDER_TENANT_ID,
    application_id: process.env.DEFENDER_APPLICATION_ID,
    secret_key: process.env.DEFENDER_SECRET_KEY,
    cloud: 'DOD'
  },
  {
    name: 'Microsoft Entra ID',
    short_name: 'EntraID',
    row: 36,
    tenant_id: process.env.ENTRAID_TENANT_ID,
    application_id: process.env.ENTRAID_APPLICATION_ID,
    secret_key: process.env.ENTRAID_SECRET_KEY,
    cloud: 'GCC High'
  }
];

test.describe('CREATE Microsoft Credentials - Azure Application Credentials - Entra ID, Office365 and Microsoft Defender', () =>{
   let createCredentialsPage;
   let loginPage;  
   
   test.beforeEach(async ({page}) => {
        loginPage = new LoginLegacyPage(page);

        await loginPage.login(
            process.env.VIJILAN_PARTNER,
            process.env.VIJILAN_PARTNER_PASSWORD
        ); 
   });

   for (const data of azureDataset){
      
      test(`Scenario Outline: Credentials forms for Microsoft Products (Azure) - Create Credentials: ${data.name}`, async ({page}) => {
        createCredentialsPage = new CreateCredentialsPage(page);
        await createCredentialsPage.navigate();
        
        await createCredentialsPage.selectAzureCompany();
        await createCredentialsPage.selectAzureProduct();

        await createCredentialsPage.fillCredentialTitle(`Automation Create - ${data.short_name}`);
        await createCredentialsPage.fillTenantId(data.tenant_id);
        await createCredentialsPage.fillApplicationId(data.application_id);
        await createCredentialsPage.fillSecretKey(data.secret_key);

        await createCredentialsPage.selectAzureCloudType(data.cloud);
        await createCredentialsPage.selectAzureApplicationScope(data.short_name);

        await createCredentialsPage.fillExpirationDate('2027-12-12');

        await createCredentialsPage.saveCredentials();
        //await expect(createCredentialsPage.successMessage).isVisible();

      });
   }
});    