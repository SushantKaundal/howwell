import { expect, test } from '@playwright/test';

/** Set E2E_SCREENSHOTS=1 to save full-page screenshots for visual review. */
async function shot(page, name, testInfo) {
  if (process.env.E2E_SCREENSHOTS) await page.screenshot({ path: `test-results/screens/${testInfo.project.name}-${name}.png`, fullPage: true });
}

async function expectNoHorizontalScroll(page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test('create → share → friend plays → leaderboard → friend creates → owner manages & deletes', async ({ page, browser }, testInfo) => {
  // ---------- Creator ----------
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('How well do you know me?');
  await expectNoHorizontalScroll(page);
  await shot(page, '1-home', testInfo);
  await page.getByRole('link', { name: 'Create your quiz' }).click();

  await page.getByLabel('Your name').fill('Asha');
  await page.getByRole('button', { name: /choose topics/ }).click();

  // Topics: multi-select, nothing chosen yet so we can't continue.
  await expect(page.getByRole('heading', { name: /Hi Asha! What’s your quiz about\?/ })).toBeVisible();
  const createBtn = page.getByRole('button', { name: /Create my quiz/ });
  await expect(createBtn).toBeDisabled();
  await page.getByRole('checkbox', { name: /Friendship/ }).check({ force: true });
  await page.getByRole('checkbox', { name: /Funny situations/ }).check({ force: true });
  await page.getByRole('checkbox', { name: /Food & travel/ }).check({ force: true });
  await expect(page.getByText('3 topics')).toBeVisible();
  await expectNoHorizontalScroll(page);
  await shot(page, '1b-topics', testInfo);
  await createBtn.click();
  await expect(page.getByRole('progressbar', { name: 'Question 1 of 10' })).toBeVisible();
  await expectNoHorizontalScroll(page);

  await shot(page, '2-create-question', testInfo);
  // Next is disabled until an answer is chosen.
  await expect(page.getByRole('button', { name: 'Next' })).toBeDisabled();

  // Skip / replace the first question.
  const firstLegend = await page.locator('legend').innerText();
  await page.getByRole('button', { name: /Skip \/ replace/ }).click();
  await expect(page.locator('legend')).not.toHaveText(firstLegend);

  for (let i = 1; i <= 9; i += 1) {
    await page.getByRole('radio').nth(1).check({ force: true }); // creator always picks option B
    await page.getByRole('button', { name: 'Next' }).click();
  }

  // Question 10: write a custom question.
  await expect(page.getByRole('progressbar', { name: 'Question 10 of 10' })).toBeVisible();
  await page.getByRole('button', { name: /Write my own/ }).click();
  await page.getByLabel('Question', { exact: true }).fill('Which snack would I pick at the cinema?');
  await page.getByLabel('Option 1', { exact: true }).fill('Popcorn');
  await page.getByLabel('Option 2', { exact: true }).fill('Nachos');
  await page.getByLabel('Option 3 (optional)').fill('Chocolate');
  await page.getByLabel('Option 2 is my answer').check();
  await shot(page, '3-custom-question', testInfo);
  await page.getByRole('button', { name: 'Save question' }).click();
  await expect(page.locator('legend')).toHaveText('Which snack would I pick at the cinema?');
  await page.getByRole('button', { name: 'Preview' }).click();

  // Draft survives a reload.
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Preview your quiz' })).toBeVisible();
  await expect(page.getByText('Nachos')).toBeVisible();

  await shot(page, '4-preview', testInfo);
  await page.getByRole('button', { name: 'Publish quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Your quiz is live!' })).toBeVisible();
  await expectNoHorizontalScroll(page);
  await shot(page, '5-published', testInfo);
  const shareUrl = (await page.getByTestId('share-url').innerText()).trim();
  const manageUrl = (await page.getByTestId('manage-url').innerText()).trim();
  expect(shareUrl).toMatch(/\/q\/[A-Za-z0-9_-]{12}$/);
  expect(manageUrl).toMatch(/\/manage\/[A-Za-z0-9_-]{12}#token=/);
  await expect(page.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute('href', /wa\.me/);

  // ---------- Friend (separate browser context = separate phone) ----------
  const friendCtx = await browser.newContext(testInfo.project.use);
  const friend = await friendCtx.newPage();
  await friend.goto(shareUrl);
  await expect(friend.getByRole('heading', { level: 1 })).toContainText('How well do you know Asha?');
  await expectNoHorizontalScroll(friend);
  await shot(friend, '6-take-intro', testInfo);
  await friend.getByLabel('Your nickname').fill('Ravi');
  await friend.getByRole('button', { name: 'Start quiz' }).click();

  // Friend picks B for questions 1-5 and C for 6-10. Creator picked B for 1-9 and "Nachos" (B) for 10.
  for (let i = 0; i < 10; i += 1) {
    await expect(friend.getByRole('progressbar', { name: `Question ${i + 1} of 10` })).toBeVisible();
    await friend.getByRole('radio').nth(i < 5 ? 1 : 2).check({ force: true });
    if (i < 9) await friend.getByRole('button', { name: 'Next' }).click();
  }
  // Back/next keeps answers.
  await friend.getByRole('button', { name: 'Back' }).click();
  await expect(friend.getByRole('progressbar', { name: 'Question 9 of 10' })).toBeVisible();
  await friend.getByRole('button', { name: 'Next' }).click();

  const submit = friend.getByRole('button', { name: 'Submit answers' });
  await submit.dblclick(); // accidental double tap must not create two attempts
  await expect(friend).toHaveURL(/\/result\//);
  await expect(friend.getByTestId('score')).toContainText('5/10');
  await expect(friend.getByText('50%')).toBeVisible();
  await expect(friend.getByRole('heading', { name: 'You know me pretty well!' })).toBeVisible();
  const board = friend.getByRole('list', { name: 'Leaderboard' });
  await expect(board.getByRole('listitem')).toHaveCount(1);
  await expect(board).toContainText('Ravi');
  await expectNoHorizontalScroll(friend);
  await shot(friend, '7-result', testInfo);

  // Score card download works.
  const [download] = await Promise.all([friend.waitForEvent('download'), friend.getByRole('button', { name: 'Download score card' }).click()]);
  expect(download.suggestedFilename()).toMatch(/\.png$/);

  // Full leaderboard page.
  await friend.getByRole('link', { name: 'See all' }).click();
  await expect(friend.getByRole('heading', { name: 'Asha’s leaderboard' })).toBeVisible();
  await expect(friend.getByText('1 player so far')).toBeVisible();

  // Friend creates their own quiz (viral loop).
  await friend.getByRole('link', { name: 'Create your own quiz' }).click();
  await expect(friend).toHaveURL(/\/create$/);
  await expect(friend.getByRole('heading', { name: 'Let’s make your quiz' })).toBeVisible();
  await friendCtx.close();

  // ---------- Creator management ----------
  const ownerCtx = await browser.newContext(testInfo.project.use);
  const owner = await ownerCtx.newPage();
  await owner.goto(manageUrl);
  await expect(owner.getByRole('heading', { name: 'Asha’s quiz' })).toBeVisible();
  await expect(owner).not.toHaveURL(/#token=/); // token removed from address bar
  await expect(owner.getByRole('cell', { name: 'Ravi' })).toBeVisible();
  await expect(owner.getByRole('cell', { name: '5/10' })).toBeVisible();
  await expectNoHorizontalScroll(owner);
  await shot(owner, '8-manage', testInfo);
  await owner.getByRole('button', { name: 'Delete this quiz' }).click();
  await owner.getByRole('button', { name: 'Yes, delete' }).click();
  await expect(owner.getByRole('heading', { name: 'Quiz deleted' })).toBeVisible();

  await owner.goto(shareUrl);
  await expect(owner.getByRole('heading', { name: 'Quiz not found' })).toBeVisible();
  await ownerCtx.close();
});

test('invalid quiz link and wrong manage key show friendly errors', async ({ page }) => {
  await page.goto('/q/doesNotExist12');
  await expect(page.getByRole('heading', { name: 'Quiz not found' })).toBeVisible();
  await page.goto('/manage/doesNotExist12#token=not-a-real-token-value-123456');
  await expect(page.getByRole('heading', { name: 'Quiz not found' })).toBeVisible();
  await page.goto('/some/unknown/page');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  for (const path of ['/privacy', '/terms', '/couple-quiz']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
});
