import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const css = readFileSync('src/styles/qabot.css', 'utf8')

it('docks the chat window over the portrait on desktop and mobile', () => {
  for (const selector of ['qa-bot-toggle', 'qa-bot-container']) {
    expect([...css.matchAll(new RegExp(`\\.${selector}\\s*\\{([^}]+)\\}`, 'g'))]
      .flatMap(([, block]) => [...block.matchAll(/\bbottom:\s*([^;]+);/g)])
      .map(([, bottom]) => bottom)).toEqual([
        'calc(var(--qa-dock-offset) + env(safe-area-inset-bottom, 0px))',
      ])
  }
  expect(css).toMatch(/\.qa-bot-container\.fullscreen\s*\{[^}]*bottom:\s*auto;/)
})
