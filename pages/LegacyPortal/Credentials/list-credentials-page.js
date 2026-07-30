class ListCredentialsPage {
    constructor(page) {
        this.page = page;
        
        // inputs fields
        this.subscriberInput = page.locator('#filter_subscriber_chosen');

 
        //buttons
        this.saveButton = page.getByRole('button', { name: 'Save' });
        this.searchButton = page.getByRole('button', { name: ' search' });
        this.editButton = page.getByRole('link', { name: ' edit' });
        this.deleteButton = page.getByRole('link', { name: 'delete' }); 
        this.validateButton = page.getByRole('link', { name: 'validate' });
        this.viewButton = page.getByRole('link', { name: 'view' });
        this.validationModal = page.locator('[data-testid="validation-modal"]');
    }

    async navigate() {
        await this.page.goto('http://partner.dev.msp.vijilantest.com:8000//operations/credentials', { waitUntil : 'load'});
        await this.page.waitForLoadState('load');
    }

    async filterSubscriber (subscriber){
        await this.subscriberInput.getByRole('textbox').click();
        await this.subscriberInput.getByRole('textbox').fill(subscriber);
        await this.subscriberInput.getByText(subscriber).click();
    }
    async filterAcmeSubscriber (){
        await this.subscriberInput.getByRole('textbox').click();
        await this.subscriberInput.getByRole('textbox').fill('shield');
        await this.subscriberInput.getByText('ACME Shield').click();
    }
    
    // AUdit Acme Azure Credentials    
    async auditAcmeOfficeCredentials (scope){
        switch (scope){
            case 'Office365':
                console.log('Office365 - Audit Credentials');
                await this.page.getByRole('link', { name: 'Office365_Credentials ' }).click();
                await this.page.getByRole('heading', { name: 'Audit (Office365_Credentials)' }).click();
            break;
            case 'Defender':
                console.log('Defender - Audit Credentials');
                await this.page.getByRole('link', { name: 'Defender_Credentials ' }).click();
                await this.page.getByRole('heading', { name: 'Audit (Defender_Credentials)' }).click();
            break;    
            case 'EntraID':
                console.log('Entra ID - Audit Credentials');
                await this.page.getByRole('link', { name: 'EntraId_Credentials ' }).click();
                await this.page.getByRole('heading', { name: 'Audit (EntraId_Credentials)' }).click();
            break;     
            default:
                console.log('Credentials NOT FOUND');                  
        }
    }  

    // View Acme Azure Credentials
    async viewAcmeOfficeCredentials (scope){
        switch (scope){
            case 'Office365':
                console.log('Office365 - View Credentials');
                await this.page.getByRole('link', { name: 'view' }).first().click();
                await this.page.getByText('Name: Office365_Credentials').click();
            break;
            case 'Defender':
                console.log('Defender - View Credentials');
                await this.page.getByRole('link', { name: 'view' }).nth(1).click();
                await this.page.getByText('Name: Defender_Credentials').click();
            break;    
            case 'EntraID':
                console.log('Entra ID - View Credentials');
                await this.page.getByRole('link', { name: 'view' }).nth(2).click();
                await this.page.getByText('Name: EntraId_Credentials').click();
            break;     
            default:
                console.log('Credentials NOT FOUND');                  
        }
    }  

    // Validate Acme Azure Credentials
    async validateAcmeOfficeCredentials (scope){
        switch (scope){
            case 'Office365':
                console.log('Office365 - Validate Credentials');
                await this.validateButton.first().click();
                await this.page.getByRole('heading', { name: 'MICROSOFT 365' }).click();
            break;
            case 'Defender':
                console.log('Defender - View Credentials');
                await this.validateButton.nth(1).click();
                await this.page.getByRole('heading', { name: 'MICROSOFT DEFENDER' }).click();
            break;    
            case 'EntraID':
                console.log('Entra ID - View Credentials');
                await this.validateButton.nth(2).click();
                await this.page.getByRole('heading', { name: 'MICROSOFT ENTRA ID' }).click();
            break;     
            default:
                console.log('Credentials NOT FOUND');                  
        }
    }      

    async applyFilter(){
        await this.searchButton.click();
    }
    async validateCredentials() {
        await this.validateButton.click();
    }

    async isValidationModalOpen() {
        return await this.validationModal.isVisible();
    }

    async getValidationModalLabel() {
        const label = await this.validationModal.locator('[data-testid="modal-label"]').textContent();
        return label || '';
    }

    async getPermissionFields() {
        const permissionElements = await this.validationModal.locator('[data-testid^="permission-field-"]').all();
        const permissions = [];
        
        for (const element of permissionElements) {
            const text = await element.textContent();
            permissions.push(text || '');
        }
        
        return permissions;
    }

    async hasAuthenticationField() {
        return await this.validationModal.locator('[data-testid="authentication-field"]').isVisible();
    }

    async getApplicationScopesInModal() {
        const scopeElements = await this.validationModal.locator('[data-testid^="scope-label-"]').all();
        const scopes = [];
        
        for (const element of scopeElements) {
            const text = await element.textContent();
            scopes.push(text || '');
        }
        
        return scopes;
    }
}

module.exports = { ListCredentialsPage };


/*
test('test', async ({ page }) => {


  // delete buttons
  await this.page.getByRole('link', { name: 'delete' }).first().click();
  await this.page.locator('[id="-pp-credential-delete-confirm-form"]').getByText('Office365_Credentials').click();
  await this.page.getByRole('link', { name: '' }).click();
  await this.page.getByRole('link', { name: 'delete' }).nth(1).click();
  await this.page.locator('[id="-pp-credential-delete-confirm-form"]').getByText('Defender_Credentials').click();
  await this.page.getByRole('link', { name: '' }).click();
  await this.page.getByRole('link', { name: 'delete' }).nth(2).click();
  await this.page.locator('[id="-pp-credential-delete-confirm-form"]').getByText('EntraId_Credentials').click();
  await this.page.getByRole('link', { name: 'Cancel' }).click();

});
*/