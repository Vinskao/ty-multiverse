import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const chat = readFileSync('src/components/QABot.astro', 'utf8');

function method(name: string): string {
  return chat.split(new RegExp(`    private (?:async )?${name}\\(`))[1]?.split(/\n    private /)[0] ?? '';
}

it('does not scroll the welcome or idle messages past the top of the chat', () => {
  for (const name of ['addWelcomeMessage', 'showSaucyMessage']) {
    const source = method(name);
    expect(source).toContain('appendChild');
    expect(source).not.toContain('scrollToBottom');
  }
  expect(method('toggleChat')).toContain('focus({ preventScroll: true })');
  expect(method('reinitializeChat')).toContain('chatMessages.scrollTop = 0');
});

it('keeps scrolling for user-driven messages and loading replies', () => {
  for (const name of ['addMessage', 'addLoadingMessage']) {
    expect(method(name)).toContain('this.scrollToBottom()');
  }
});
