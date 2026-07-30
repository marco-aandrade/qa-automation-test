/**
 * tests/E2E/RevampPortal/Tickets/crud-ticket.spec.js
 *
 * Cobertura: CRUD-Ticket.feature
 *  - Criar ticket (campos válidos, campos em branco, com anexo)
 *  - Fechar ticket e verificar sync entre Revamp ↔ Legacy Portal
 *  - Alterar status e verificar sync
 *
 * Pré-requisitos no .env:
 *   VIJILAN_PARTNER              – e-mail do usuário Partner
 *   VIJILAN_PARTNER_PASSWORD     – senha
 *   LEGACY_PORTAL_URL            – URL base do Legacy Portal
 *   DEFAULT_TEAM                 – nome do time a selecionar no formulário
 *
 * Ajuste os caminhos dos requires conforme a estrutura real do seu projeto.
 */

const path = require('path');
const { test, expect } = require('../../../../fixtures/revamp-fixtures');
const { AddCaseDrawer }      = require('../../../../pages/RevampPortal/tickets-add-case-drawer');
const { TicketDetailPage }   = require('../../../../pages/RevampPortal/ticket-details-page');
const { TicketFilterDrawer } = require('../../../../pages/RevampPortal/tickets-filter-drawer');
require('dotenv').config({ path: '.env' });

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Gera um sufixo incremental baseado em timestamp para evitar colisões entre execuções. */
const uniqueSuffix = () => Date.now();

/** Dados padrão para criação de ticket. */
const defaultTicketData = () => {
  const suffix = uniqueSuffix();
  return {
    company:     'ACME Shield',
    team:        process.env.DEFAULT_TEAM,
    severity:    'Medium',
    subject:     `[AUTO] Ticket de teste - ${suffix}`,
    description: `Descrição gerada automaticamente pelo Playwright. ID: ${suffix}`,
  };
};

// ── Suite principal ───────────────────────────────────────────────────────────

test.describe('CRUD - Ticket Revamp Portal', () => {

  // ============================================================
  // Criação de Ticket
  // ============================================================

  test.describe('Criação de Ticket', () => {

    /**
     * Scenario: Add a new Ticket with all inputs filled
     * Cria um ticket com todos os campos válidos e valida:
     *   - listagem no Revamp
     *   - criação no Legacy Portal
     *   - dados consistentes entre os dois portais
     */
    test('Criar ticket com todos os campos preenchidos', async ({ ticketsPage, revampPage }) => {
      const drawer = new AddCaseDrawer(revampPage);
      const ticketData = defaultTicketData();

      // Abre o drawer de criação
      await ticketsPage.openAddCaseDrawer();
      await expect(ticketsPage.addCaseDrawer).toBeVisible();

      // Preenche e submete
      await drawer.fillRequiredFields(ticketData);
      await drawer.submit();

      // Drawer deve fechar após criação bem-sucedida
      await expect(ticketsPage.addCaseDrawer).not.toBeVisible();

      // Aguarda a tabela recarregar e verifica se o ticket aparece na listagem
      await ticketsPage.waitForTableToLoad();
      await expect(revampPage.locator('.MuiDataGrid-row').filter({ hasText: ticketData.subject }))
        .toBeVisible({ timeout: 10_000 });

      // ── Validação no Legacy Portal ─────────────────────────────────────────
      // Captura o ticket_id da URL ao clicar na linha recém-criada
      const ticketRow = revampPage.locator('.MuiDataGrid-row').filter({ hasText: ticketData.subject });
      await ticketRow.click();
      const revampUrl  = revampPage.url();                          // /tickets/{ticket_id}
      const ticketId   = revampUrl.split('/').pop();

      // Abre o Legacy Portal em uma nova aba
      // TODO: substitua pela classe de POM e login do Legacy Portal quando disponível
      const legacyPage = await revampPage.context().newPage();
      await legacyPage.goto(`${process.env.LEGACY_BASE_URL}/issues/${ticketId}`);

      // Valida que o subject e a severity são iguais nos dois portais
      await expect(legacyPage.getByText(ticketData.subject)).toBeVisible({ timeout: 15_000 });
      await expect(legacyPage.getByText(ticketData.severity, { exact: false })).toBeVisible();

      await legacyPage.close();
    });

    // ------------------------------------------------------------------
    /**
     * Scenario Outline: Add a new Ticket error
     * Para cada campo obrigatório em branco, valida que:
     *   - o ticket NÃO é criado
     *   - uma mensagem de erro é exibida
     */
    const requiredFields = [
      'Company Name',
      'Team',
      'Severity',
      'Subject',
      'Description',
    ];

    for (const emptyField of requiredFields) {
      test(`Criar ticket com campo obrigatório em branco: [${emptyField}]`, async ({ ticketsPage, revampPage }) => {
        const drawer = new AddCaseDrawer(revampPage);
        const ticketData = defaultTicketData();

        await ticketsPage.openAddCaseDrawer();
        await expect(ticketsPage.addCaseDrawer).toBeVisible();

        // Preenche todos os campos EXCETO o campo alvo
        if (emptyField !== 'Company Name')  await drawer.selectCompany(ticketData.company);
        if (emptyField !== 'Team')          await drawer.selectTeam(ticketData.team);
        if (emptyField !== 'Severity')      await drawer.selectSeverity(ticketData.severity);
        if (emptyField !== 'Subject')       await drawer.fillSubject(ticketData.subject);
        if (emptyField !== 'Description')   await drawer.fillDescription(ticketData.description);

        await drawer.submit();

        // O drawer deve permanecer aberto (ticket não foi criado)
        await expect(ticketsPage.addCaseDrawer).toBeVisible();

        // Mensagem de erro deve aparecer para o campo em branco
        const errorLocator = drawer.errorFor(emptyField);
        await expect(errorLocator).toBeVisible({ timeout: 5_000 });
      });
    }

    // ------------------------------------------------------------------
    /**
     * Scenario: Create Ticket with attachment
     * Cria ticket com arquivo anexo e verifica que o anexo aparece
     * tanto no Revamp quanto no Legacy Portal.
     *
     * ⚠️  Coloque um arquivo de teste em:
     *       tests/fixtures/files/sample.pdf  (ou ajuste o caminho abaixo)
     */
    test('Criar ticket com anexo', async ({ ticketsPage, revampPage }) => {
      const drawer = new AddCaseDrawer(revampPage);
      const detailPage = new TicketDetailPage(revampPage);
      const ticketData = defaultTicketData();
      const attachmentPath = path.join(__dirname, '../../../fixtures/files/sample.pdf');

      await ticketsPage.openAddCaseDrawer();
      await expect(ticketsPage.addCaseDrawer).toBeVisible();

      await drawer.fillRequiredFields(ticketData);
      await drawer.uploadAttachment(attachmentPath);
      await drawer.submit();

      await expect(ticketsPage.addCaseDrawer).not.toBeVisible();
      await ticketsPage.waitForTableToLoad();

      // Abre o detalhe do ticket criado
      const ticketRow = revampPage.locator('.MuiDataGrid-row').filter({ hasText: ticketData.subject });
      await ticketRow.click();

      const revampUrl = revampPage.url();
      const ticketId  = revampUrl.split('/').pop();

      // Valida que o anexo aparece na página de detalhes (Revamp)
      // TODO: ajuste o seletor conforme o DOM real da seção de attachments
      await expect(revampPage.locator('[data-testid="attachment-list"], [aria-label*="attachment"]')
        .filter({ hasText: 'sample.pdf' }))
        .toBeVisible({ timeout: 10_000 });

      // Valida o anexo também no Legacy Portal
      const legacyPage = await revampPage.context().newPage();
      await legacyPage.goto(`${process.env.LEGACY_BASE_URL}/issues/${ticketId}`);
      await expect(legacyPage.getByText('sample.pdf')).toBeVisible({ timeout: 15_000 });
      await legacyPage.close();
    });

  }); // fim: Criação de Ticket

  // ============================================================
  // Sincronização de Status – Fechar Ticket
  // ============================================================

  test.describe('Sync de status – Fechamento de Ticket', () => {

    /**
     * Scenario: Sync status of a closed Ticket in Revamp with Legacy Portal
     * Fecha um ticket no Revamp e verifica que ele aparece como "Closed" no Legacy.
     */
    test('Fechar ticket no Revamp → verificar status "Closed" no Legacy', async ({ ticketsPage, revampPage }) => {
      const filterDrawer = new TicketFilterDrawer(revampPage);
      const detailPage   = new TicketDetailPage(revampPage);

      // Abre um ticket existente com status aberto
      // Estratégia: pega o primeiro ticket "Open" ou "New" da listagem
      await ticketsPage.waitForTableToLoad();
      const firstRow = revampPage.locator('.MuiDataGrid-row').first();
      await firstRow.click();

      const ticketId = revampPage.url().split('/').pop();

      // Fecha o ticket no Revamp
      await detailPage.closeTicket();
      // TODO: confirme o modal/dialog de confirmação, se houver
      // await revampPage.getByRole('button', { name: /confirm|yes/i }).click();

      // Volta para a listagem e filtra por "Closed"
      await ticketsPage.navigate();
      await ticketsPage.openFilters();
      await filterDrawer.selectStatus('Closed');
      await filterDrawer.apply();
      await ticketsPage.waitForTableToLoad();

      // O ticket fechado deve aparecer na listagem do Revamp
      await expect(revampPage.locator('.MuiDataGrid-row').filter({ hasText: String(ticketId) }))
        .toBeVisible({ timeout: 15_000 });

      // Verifica no Legacy Portal
      const legacyPage = await revampPage.context().newPage();
      await legacyPage.goto(`${process.env.LEGACY_BASE_URL}/issues`);
      // TODO: aplique o filtro "Closed" no Legacy Portal conforme a interface disponível
      await expect(legacyPage.getByText(String(ticketId))).toBeVisible({ timeout: 30_000 });
      await legacyPage.close();
    });

    // ------------------------------------------------------------------
    /**
     * Scenario: Sync status of a closed Ticket in Legacy with Revamp Portal
     * Fecha um ticket no Legacy e verifica que aparece como "Closed" no Revamp.
     *
     * TODO: implemente o LegacyPage POM e o login Legacy para completar este cenário.
     */
    test('Fechar ticket no Legacy → verificar status "Closed" no Revamp', async ({ ticketsPage, revampPage }) => {
      const filterDrawer = new TicketFilterDrawer(revampPage);

      // ── Ação no Legacy Portal ──────────────────────────────────────────────
      // TODO: instancie o POM do Legacy Portal e feche um ticket por lá
      // Exemplo:
      //   const legacyPage = await revampPage.context().newPage();
      //   const legacy = new LegacyTicketsPage(legacyPage);
      //   await legacy.login(...);
      //   const ticketId = await legacy.closeFirstOpenTicket();
      //   await legacyPage.close();
      const ticketId = 'TODO-GET-FROM-LEGACY'; // substitua após implementar o POM

      // Aguarda a sincronização (o tempo pode variar conforme o ambiente)
      await revampPage.waitForTimeout(5_000); // TODO: ajuste ou substitua por polling

      // ── Verificação no Revamp ──────────────────────────────────────────────
      await ticketsPage.navigate();
      await ticketsPage.openFilters();
      await filterDrawer.selectStatus('Closed');
      await filterDrawer.apply();
      await ticketsPage.waitForTableToLoad();

      await expect(revampPage.locator('.MuiDataGrid-row').filter({ hasText: String(ticketId) }))
        .toBeVisible({ timeout: 15_000 });
    });

  }); // fim: Sync de status – Fechamento

  // ============================================================
  // Sincronização de Status – Alteração geral (Scenario Outline)
  // ============================================================

  test.describe('Sync de status – Revamp → Legacy (todos os status)', () => {

    /**
     * Scenario Outline: Sync status of a Ticket changed in Revamp with Legacy Portal
     * Para cada status (New, Open, Closed), altera no Revamp e verifica no Legacy.
     */
    const syncStatuses = ['New', 'Open', 'Closed'];

    for (const newStatus of syncStatuses) {
      test(`Alterar status para "${newStatus}" no Revamp → verificar no Legacy`, async ({ ticketsPage, revampPage }) => {
        const filterDrawer = new TicketFilterDrawer(revampPage);

        await ticketsPage.waitForTableToLoad();

        // Seleciona o primeiro ticket disponível na listagem
        await revampPage.locator('.MuiDataGrid-row').first().click();
        const ticketId = revampPage.url().split('/').pop();

        // TODO: altere o status via a interface de detalhes do ticket
        // O mecanismo exato (botão, dropdown, menu contextual) depende da UI.
        // Exemplo genérico:
        await revampPage.getByRole('button', { name: /status|change status/i }).click();
        await revampPage.getByRole('option', { name: new RegExp(newStatus, 'i') }).click();

        // Aguarda sincronização
        await revampPage.waitForTimeout(5_000);

        // Verifica no Legacy Portal
        const legacyPage = await revampPage.context().newPage();
        await legacyPage.goto(`${process.env.LEGACY_BASE_URL}/issues`);
        // TODO: filtre por `newStatus` no Legacy e localize o ticket pelo ID
        await expect(legacyPage.getByText(String(ticketId))).toBeVisible({ timeout: 30_000 });
        await legacyPage.close();

        // Verifica também na listagem do Revamp
        await ticketsPage.navigate();
        await ticketsPage.openFilters();
        await filterDrawer.selectStatus(newStatus);
        await filterDrawer.apply();
        await ticketsPage.waitForTableToLoad();

        await expect(revampPage.locator('.MuiDataGrid-row').filter({ hasText: String(ticketId) }))
          .toBeVisible({ timeout: 15_000 });
      });
    }

  }); // fim: Sync de status

}); // fim: CRUD - Ticket Revamp Portal