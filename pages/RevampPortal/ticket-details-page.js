class TicketDetailPage {
  constructor(page) {
    this.page = page;

    // Header
    this.breadcrumb = page.locator('[data-testid="breadcrumb"], nav[aria-label="breadcrumb"]');
    this.ticketTitle = page.locator('[data-testid="ticket-title"]').or(page.getByRole('heading').first());
    this.severityBadge = page.locator('[data-testid="severity-badge"]');
    this.statusInfo = page.locator('[data-testid="status-info"]');
    this.bookmarkButton = page.getByRole('button', { name: /bookmark/i });
    this.assignButton = page.getByRole('button', { name: /assign/i });
    this.closeTicketButton = page.getByRole('button', { name: /close ticket/i });
    this.reopenTicketButton = page.getByRole('button', { name: /reopen/i });
    this.resyncButton = page.getByRole('button', { name: /resync/i });
    this.communicationPlanButton = page.getByRole('button', { name: /communication plan/i });

    // Details
    this.casesCard = page.locator('[data-testid="cases-card"]');
    this.investigationAccordion = page.getByRole('button', { name: /investigation/i });
    this.incidentAccordion = page.getByRole('button', { name: /incident/i });
    this.detectionsToggle = page.getByRole('checkbox').or(page.locator('.MuiSwitch-input'));

    // Chat / Notes
    this.notesTextArea = page.getByRole('textbox', { name: /note|message/i });
    this.addNoteButton = page.getByRole('button', { name: /add note|send/i });
    this.addAttachmentButton = page.getByRole('button', { name: /attach/i });
    this.messageList = page.locator('[data-testid="message-list"]');

    // Drawers
    this.relatedDrawer = page.getByRole('presentation').filter({ hasText: /related/i });
    this.communicationPlanDrawer = page.getByRole('presentation').filter({ hasText: /communication plan/i });
  }

  async goto(ticketId) {
    await this.page.goto(`/tickets/${ticketId}`);
  }

  async addNote(note) {
    await this.notesTextArea.fill(note);
    await this.addNoteButton.click();
  }

  async closeTicket() {
    await this.closeTicketButton.click();
  }

  async reopenTicket() {
    await this.reopenTicketButton.click();
  }

  async bookmarkTicket() {
    await this.bookmarkButton.click();
  }

  async openRelatedDrawer() {
    await this.page.getByRole('button', { name: /related/i }).click();
  }

  async openCommunicationPlan() {
    await this.communicationPlanButton.click();
  }

  async toggleDetections() {
    await this.detectionsToggle.click();
  }
}

module.exports = { TicketDetailPage };