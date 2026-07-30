class CreateCredentialsPage {
    constructor(page) {
        this.page = page;
        
        // Company and Product Locators
        this.companyDropdown = page.locator('a').filter({ hasText: 'Click to select the Company' });
        this.companyDropdownInput = page.locator('#edit_subscriber_chosen').getByRole('textbox');
        this.companyDropdownSelector = page.locator('#edit_subscriber_chosen');
        this.productDropdown = page.locator('a').filter({ hasText: 'Click to select the product' });
        this.productDropdownInput = page.locator('#edit_service__2_chosen').getByRole('textbox');
        this.productDropdownSelector = page.locator('#edit_service__2_chosen');

        // Credetial inputs fields
        this.credentialTitleInput = page.locator('#title');
        this.tenantIdInput = page.locator('#organization_id');
        this.applicationIdInput = page.locator('#client_id');
        this.secretKeyInput = page.locator('#client_secret');
        this.expirationDateInput = page.locator('#expiration_date');
        // Cloud type values selectors
        this.cloudTypeDropdown = page.locator('a').filter({ hasText: 'Enterprise' });
        this.cloudTypeEnterprise = page.getByRole('listitem').filter({ hasText: 'Enterprise' });
        this.cloudTypeGCC = page.locator('#edit_resource_type_chosen').getByText('GCC', { exact: true });
        this.cloudTypeGCCHigh = page.locator('#edit_resource_type_chosen').getByText('GCC High');
        this.cloudTypeDOD = page.locator('#edit_resource_type_chosen').getByText('DOD');

        // Azure Application Scope
        this.applicationScopeClearDefault = page.locator('.search-choice-close');
        this.applicationScopeSelector = page.locator('#edit_application_scope_chosen');
        this.applicationScopeClean = page.locator('.search-field > .chosen-search-input');

        //buttons
        this.saveButton = page.getByRole('button', { name: 'Save' });
        this.cancelButton = page.getByRole('link', { name: 'Cancel' });
        this.successMessage = page.getByText('Status message Office365');
        this.errorMessage = page.getByText('Error message Credential');
        this.validateButton = page.locator('[data-testid="validate-button"]');
        this.validationModal = page.locator('[data-testid="validation-modal"]');
    }

    async navigate() {
        await this.page.goto('http://partner.dev.msp.vijilantest.com:8000/operations/credentials/create', { waitUntil : 'load'});
        await this.page.waitForLoadState('load');
    }

    // Generic Company and Product fillers
    async selectCompanyInput(company){
        await this.companyDropdown.click();
        await this.companyDropdownInput.fill(company);
        await this.companyDropdownSelector.getByText(company).click();
        await this.page.waitForLoadState('networkidle');
    }
    async selectProductInput(product){
        await this.productDropdown.click();
        await this.productDropdownInput.fill(product);
        await this.companyDropdownSelector.getByText(product).click();
        await this.page.waitForLoadState('networkidle');
    } 

    // Credentials information Fillers
    async fillCredentialTitle(title) {
        await this.credentialTitleInput.click();
        await this.credentialTitleInput.fill(title);
    }  
    async fillTenantId(organization_id) {
        await this.tenantIdInput.click();
        await this.tenantIdInput.fill(organization_id);
    }        
    async fillApplicationId(applicationId) {
        await this.applicationIdInput.click();
        await this.applicationIdInput.fill(applicationId);
    }
    async fillSecretKey(secret) {
        await this.secretKeyInput.click();
        await this.secretKeyInput.fill(secret);
    } 
    async fillExpirationDate(date) {
        await this.expirationDateInput.click();
        await this.secretKeyInput.fill(date);
        await this.page.locator('#unknown').click();
    }        

    // Azure Selectors
    async selectAzureCompany() {
        await this.companyDropdown.click();
        await this.companyDropdownInput.fill('ACME Shield');
        await this.companyDropdownSelector.getByText('ACME Shield').click();
        await this.page.waitForLoadState('networkidle');
    }
    async selectAzureProduct() {
        await this.productDropdown.click();
        await this.page.waitForLoadState('networkidle');
        await this.productDropdownInput.fill('Office');
        await this.productDropdownSelector.getByText('Office 365 & Defender').click();
        await this.page.waitForLoadState('networkidle');
    }
    async selectAzureCloudType(cloud){
        await this.cloudTypeDropdown.click();

        switch (cloud) {
            case 'Enterprise':
                this.cloudTypeEnterprise.click();
                console.log('Cloud Type: Enterprise');
            break;
            case 'GCC':
                this.cloudTypeGCC.click();
                console.log('Cloud Type: GCC');
            break;
            case 'GCC High':
                this.cloudTypeGCCHigh.click();
                console.log('Cloud Type: GCC High');
            break;
            case 'DOD':
                this.cloudTypeDOD.click();
                console.log('Cloud Type: DOD');
            break;            
            default:
                console.log('Cloud Type: NOT FOUND');   
        }
    }     
    async selectAzureApplicationScope(scope) {
        await this.applicationScopeClearDefault.click();
        await this.applicationScopeSelector.click();
        
        switch (scope) {
            case 'Office365':
                this.applicationScopeSelector.getByText('Office').click();
                console.log('Application Scope: Microsoft Office365');
            break;
            case 'Defender':
                this.applicationScopeSelector.getByText('Microsoft Defender').click();
                console.log('Application Scope: Microsoft Defender');
            break;
            case 'EntraID':
                this.applicationScopeSelector.getByText('Microsoft Entra ID').click();
                console.log('Application Scope: Microsoft Entra ID');
            break;
            default:
                console.log('Application Scope: NOT FOUND');   
        }

    }

    async saveCredentials() {
        await this.saveButton.click();
    }
    async cancelCredentials() {
        await this.cancelButton.click();
    }
}

module.exports = { CreateCredentialsPage };
