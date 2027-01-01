import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'

test('makers and hunters can interact across distinct browser sessions', async (t) => {
  process.env.WIMT_DB = ':memory:'
  const server = await createServer({ server: { port: 0, host: '127.0.0.1', open: false } })
  await server.listen()
  t.after(() => server.close())
  const browser = await chromium.launch({
    executablePath: existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined,
  })
  t.after(() => browser.close())
  const author = await browser.newPage()
  const visitor = await browser.newPage({ viewport: { width: 375, height: 780 } })
  for (const page of [author, visitor]) page.setDefaultTimeout(4500)
  const click = (page, name) => page.getByRole('button', { name, exact: true }).click()
  const close = (page) => click(page, 'Close')
  const publish = async (page, title, hunter = false) => {
    await page.locator('.submit').click()
    if (hunter) {
      await click(page, 'I found this')
      await page.locator('[name=maker]').fill('The Design Team')
    }
    await page.locator('[name=title]').fill(title)
    await page.locator('textarea[name=description]').fill('Try an AI side project')
    await page.locator('[name=category]').selectOption('Design')
    await page.locator('[name=url]').fill('https://example.com')
    await page.locator('[name=image]').setInputFiles('public/lake.jpg')
    await page.locator('dialog .primary').click()
    await page.locator('dialog h2').getByText(title, { exact: true }).waitFor()
    await page.waitForFunction(() => document.querySelector('dialog .art img')?.naturalWidth > 0)
  }
  await author.goto(server.resolvedUrls.local[0])
  await click(author, 'Newest')
  await author.keyboard.press('Tab')
  await author.keyboard.press('Enter')
  const selected = author.getByRole('button', { name: 'Most upvoted', pressed: true })
  assert.equal(await selected.evaluate((el) => getComputedStyle(el).outlineStyle), 'solid')
  await author.keyboard.press('Tab')
  assert.equal(await selected.evaluate((el) => getComputedStyle(el).outlineStyle), 'none')
  for (const name of ['Discover', 'Most upvoted', 'Grid view']) {
    const active = author.getByRole('button', { name, pressed: true })
    assert.match(await active.evaluate((el) => getComputedStyle(el).boxShadow), /inset/)
  }
  await click(author, 'My profile')
  await author.locator('[name=displayName]').fill('Sample Author')
  await click(author, 'Save changes')
  await publish(author, 'Demo')
  await visitor.goto(author.url())
  await visitor.getByText('Sample Author', { exact: true }).first().waitFor()
  await visitor.locator('dialog .vote').click()
  await visitor.locator('dialog .vote[aria-pressed=true]').waitFor()
  assert.equal(await visitor.getByRole('button', { name: /support/i }).count(), 0)
  await click(visitor, '+ Follow')
  await visitor.locator('.creator').getByText('Following').waitFor()
  await visitor.locator('dialog [aria-label="Save Demo"]').click()
  await visitor.locator('dialog [aria-label="Unsave Demo"]').waitFor()
  await visitor.getByLabel('Your comment').fill('Nice work!')
  await click(visitor, 'Post comment')
  await visitor.locator('.reply').getByText('Nice work!').waitFor()
  await click(visitor, 'Share project')
  assert.equal(await visitor.locator('.share input').inputValue(), author.url())
  await close(visitor)
  for (const section of ['Following', 'Saved']) {
    await click(visitor, section)
    assert.equal(await visitor.locator('article').count(), 1)
  }
  await click(visitor, 'List view')
  assert.ok(await visitor.evaluate(() => document.body.scrollWidth <= innerWidth))
  await author.reload()
  await author.locator('.reply').getByText('Nice work!').waitFor()
  assert.equal(await author.locator('dialog .vote').textContent(), '1')
  assert.equal(await author.locator('dialog .vote').getAttribute('aria-pressed'), 'false')
  await publish(visitor, 'Hunted project', true)
  await visitor.getByText('Made by The Design Team').waitFor()
  await close(visitor)
  await visitor.getByLabel('Search projects').fill('The Design Team')
  assert.equal(await visitor.locator('article').count(), 1)
  await visitor.locator('article .art').click({ force: true })
  await visitor.locator('dialog h2').getByText('Hunted project').waitFor()
})
