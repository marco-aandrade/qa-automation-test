/**
 * pages/RevampPortal/add-case-drawer.js
 *
 * Page Object para o drawer de criação de ticket ("Add Case").
 * Instancie passando a `page` do Playwright.
 *
 * ⚠️  Os seletores abaixo são aproximações baseadas em padrões MUI.
 *     Valide cada um inspecionando o DOM real da aplicação e ajuste conforme necessário.
 */

class AddCaseDrawer {
  constructor(page) {
    this.page = page;

    // Container principal do drawer
    this.drawer = page.getByRole('presentation').filter({ hasText: /add case/i });

    // ── Campos do formulário ──────────────────────────────────────────────────
    // Dropdowns (MUI Select / Autocomplete)
    this.companyDropdown  = this.drawer.locator('[data-testid="company-select"], #company-select').or(
                             this.drawer.getByLabel(/company/i));
    this.teamDropdown     = this.drawer.locator('[data-testid="team-select"], #team-select').or(
                             this.drawer.getByLabel(/team/i));
    this.severityDropdown = this.drawer.locator('[data-testid="severity-select"], #severity-select').or(
                             this.drawer.getByLabel(/severity/i));

    // Inputs de texto
    this.subjectInput     = this.drawer.getByRole('textbox', { name: /subject/i });
    this.descriptionInput = this.drawer.getByRole('textbox', { name: /description/i });

    // Upload de arquivo
    this.attachmentInput  = this.drawer.locator('input[type="file"]');

    // Botões de ação
    this.submitButton     = this.drawer.getByRole('button', { name: /add ticket|add case|confirm|submit/i });
    this.cancelButton     = this.drawer.getByRole('button', { name: /cancel/i });

    // Mensagens de erro de validação (MUI helper text)
    this.companyError     = this.drawer.locator('[data-testid="company-error"], #company-select-helper-text');
    this.teamError        = this.drawer.locator('[data-testid="team-error"],    #team-select-helper-text');
    this.severityError    = this.drawer.locator('[data-testid="severity-error"], #severity-select-helper-text');
    this.subjectError     = this.drawer.locator('[data-testid="subject-error"]').or(
                             this.drawer.locator('.MuiFormHelperText-root').filter({ hasText: /subject/i }));
    this.descriptionError = this.drawer.locator('[data-testid="description-error"]').or(
                             this.drawer.locator('.MuiFormHelperText-root').filter({ hasText: /description/i }));
  }

  // ── Helpers de interação ──────────────────────────────────────────────────

  /** Seleciona uma opção em um dropdown MUI (clica no trigger e escolhe a opção pelo texto). */
  async _selectOption(dropdownLocator, optionText) {
    await dropdownLocator.click();
    await this.page.getByRole('option', { name: optionText }).click();
  }

  // ── Métodos públicos ──────────────────────────────────────────────────────

  async selectCompany(companyName = 'ACME Shield') {
    await this._selectOption(this.companyDropdown, companyName);
  }

  async selectTeam(teamName) {
    await this._selectOption(this.teamDropdown, teamName);
  }

  async selectSeverity(severity = 'Medium') {
    await this._selectOption(this.severityDropdown, severity);
  }

  async fillSubject(subject) {
    await this.subjectInput.fill(subject);
  }

  async fillDescription(description) {
    await this.descriptionInput.fill(description);
  }

  /**
   * @param {string} filePath – caminho absoluto ou relativo ao arquivo de teste.
   *   Ex.: path.join(__dirname, '../../fixtures/files/sample.pdf')
   */
  async uploadAttachment(filePath) {
    await this.attachmentInput.setInputFiles(filePath);
  }

  async submit() {
    await this.submitButton.click();
  }

  async cancel() {
    await this.cancelButton.click();
  }

  /**
   * Preenche todos os campos obrigatórios de uma vez.
   * Omita `team` se não houver seleção padrão disponível.
   */
  async fillRequiredFields({
    company     = 'ACME Shield',
    team        = null,
    severity    = 'Medium',
    subject,
    description,
  } = {}) {
    await this.selectCompany(company);
    if (team) await this.selectTeam(team);
    await this.selectSeverity(severity);
    await this.fillSubject(subject);
    await this.fillDescription(description);
  }

  /**
   * Retorna o locator da mensagem de erro para um campo pelo nome.
   * Útil nos testes de validação de campo obrigatório.
   *
   * @param {'Company Name'|'Team'|'Severity'|'Subject'|'Description'} fieldName
   */
  errorFor(fieldName) {
    const map = {
      'Company Name': this.companyError,
      'Team':         this.teamError,
      'Severity':     this.severityError,
      'Subject':      this.subjectError,
      'Description':  this.descriptionError,
    };
    return map[fieldName];
  }
}

module.exports = { AddCaseDrawer };