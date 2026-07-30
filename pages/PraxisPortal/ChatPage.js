// @ts-check
import { BasePage } from './BasePage.js';

/**
 * ChatPage — /chat
 * AI Chat / Copilot interface (Praxis AI assistant).
 *
 * IMPORTANT — never actually send a message in tests. Doing so is a real,
 * billable LLM call (frontend/app/chat/page.tsx `handleSend` POSTs to
 * `/api/v1/chat/send`). Only static chrome (input box, buttons, sidebar,
 * empty-state copy) should ever be asserted.
 *
 * Confirmed live against the real component:
 *   - No `<h1>` anywhere on this page. The sidebar's own "AI Chat" label
 *     is plain text (AntD `Typography.Text`) and — worse — is IDENTICAL to
 *     the sidebar nav item's text ("AI Chat", `role="menuitem"`), so a bare
 *     text locator for it would be ambiguous. `goto()`/`expectChatPageVisible()`
 *     key off `messageInput` instead, which is unique.
 *   - The input is an AntD `<Input.TextArea>` with placeholder "Ask about
 *     incidents, security posture, agents, cases..." (not "message"/"Ask"
 *     substring games needed — matched by role instead).
 *   - The send control is an icon-only AntD `<Button>` (no visible text) —
 *     matched via its default AntD-injected icon `aria-label="send"`.
 *   - "New" (not "New Chat"/"Clear") starts a fresh conversation.
 *   - Message bubbles have NO distinguishing classNames at all (no
 *     "chat-message"/"message-bubble"/"user-message"/"assistant-message"/
 *     "praxis-message" anywhere) — every message is a plain styled div.
 *     These getters are kept only as documented best-effort/unused, since
 *     this suite never sends a message that would populate them.
 */
export class ChatPage extends BasePage {
  static URL = '/chat';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get messageInput()      { return this.page.getByPlaceholder(/Ask about incidents/i); }
  get sendButton()         { return this.page.locator('button:has([aria-label="send"])'); }
  get newChatButton()      { return this.page.getByRole('button', { name: 'New', exact: true }); }
  get suggestionChips()    { return this.page.getByText('What are the current open incidents?'); }
  get disclaimerText()     { return this.page.getByText(/Conversations are private to your account/i); }
  get emptyStateHeading()  { return this.page.getByText('Praxis AI Assistant', { exact: true }); }
  // NOTE: no distinguishing classNames exist for message bubbles in this
  // build — see file header comment. Kept only for API-compat; unused here.
  get loadingIndicator()  { return this.page.locator('.ant-spin'); }
  get chatMessages()      { return this.page.locator('[class*="chat-message"], [class*="message-bubble"]'); }
  get userMessages()      { return this.page.locator('[class*="user-message"]'); }
  get assistantMessages() { return this.page.locator('[class*="assistant-message"], [class*="praxis-message"]'); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(ChatPage.URL);
    await this.messageInput.waitFor({ state: 'visible' });
  }

  async sendMessage(text) {
    await this.messageInput.fill(text);
    await this.sendButton.click();
    await this.loadingIndicator.waitFor({ state: 'hidden', timeout: 30_000 });
  }

  async sendMessageWithEnter(text) {
    await this.messageInput.fill(text);
    await this.page.keyboard.press('Enter');
    await this.loadingIndicator.waitFor({ state: 'hidden', timeout: 30_000 });
  }

  async startNewChat() {
    await this.newChatButton.click();
  }

  async getLastAssistantMessage() {
    const messages = this.assistantMessages;
    return messages.last().textContent();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectChatPageVisible() {
    await this.messageInput.waitFor({ state: 'visible' });
  }

  async expectResponseReceived() {
    await this.assistantMessages.first().waitFor({ state: 'visible', timeout: 30_000 });
  }

  async expectMessageCount(count) {
    await this.page.waitForFunction(
      (n) => document.querySelectorAll('[class*="chat-message"], [class*="message-bubble"]').length >= n,
      count,
      { timeout: 30_000 }
    );
  }
}
