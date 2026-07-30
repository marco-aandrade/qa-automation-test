class MyProfilePage {
  constructor(page) {
    this.page = page;

    // Tabs
    this.basicInformationTab = page.getByRole('tab', { name: /basic information/i });
    this.notificationsTab = page.getByRole('tab', { name: /notifications/i });
    this.passwordTab = page.getByRole('tab', { name: /password/i });

    // Basic Information Tab
    this.firstNameInput = page.getByLabel(/first name/i);
    this.lastNameInput = page.getByLabel(/last name/i);
    this.emailInput = page.getByLabel(/email/i);
    this.phoneInput = page.getByLabel(/phone/i);
    this.saveProfileButton = page.getByRole('button', { name: /save/i }).first();

    // Notifications Tab
    this.notificationToggles = page.locator('.MuiSwitch-input');
    this.saveNotificationsButton = page.getByRole('button', { name: /save/i });

    // Password Tab
    this.currentPasswordInput = page.getByLabel(/current password/i);
    this.newPasswordInput = page.getByLabel(/new password/i);
    this.confirmPasswordInput = page.getByLabel(/confirm password/i);
    this.savePasswordButton = page.getByRole('button', { name: /save|change password/i });
  }

  async goto() {
    await this.page.goto('/my-profile');
  }

  async switchToBasicInformation() {
    await this.basicInformationTab.click();
  }

  async switchToNotifications() {
    await this.notificationsTab.click();
  }

  async switchToPassword() {
    await this.passwordTab.click();
  }

  async updateProfile(data) {
    if (data.firstName) await this.firstNameInput.fill(data.firstName);
    if (data.lastName) await this.lastNameInput.fill(data.lastName);
    if (data.phone) await this.phoneInput.fill(data.phone);
    await this.saveProfileButton.click();
  }

  async changePassword(currentPassword, newPassword, confirmPassword) {
    await this.switchToPassword();
    await this.currentPasswordInput.fill(currentPassword);
    await this.newPasswordInput.fill(newPassword);
    await this.confirmPasswordInput.fill(confirmPassword);
    await this.savePasswordButton.click();
  }
}

module.exports = { MyProfilePage };