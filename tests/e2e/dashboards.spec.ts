import { test, expect } from '@playwright/test';

test.setTimeout(120_000);
const roles = [
  ['admin', 'PLATFORM ADMIN'],
  ['instructor', 'INSTRUCTOR'],
  ['learner1', 'LEARNER'],
  ['evaluator', 'EVALUATOR'],
] as const;

for (const [name, role] of roles) {
  test(`${role} dashboard and access boundaries`, async ({ page }) => {
    const password = process.env.DEMO_PASSWORD;
    if (!password) throw new Error('Set DEMO_PASSWORD for isolated seeded database');
    await page.goto('/login');
    await page.getByLabel('Email').fill(`${name}@demo.invalid`);
    await page.getByLabel('Password',{exact:true}).fill(password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByRole('heading', { name: new RegExp(`^${role} dashboard$`, "i") })).toBeVisible({ timeout: 45000 });
    if (name === 'instructor') await expect(page.getByRole('heading',{name:'Course management'})).toBeVisible();
    if (name === 'learner1') {
      await page.getByText('Browse courses').click();
      const sample = page.getByRole('article').filter({ hasText: 'Python Foundations' });
      await expect(sample).toBeVisible({ timeout: 30000 });
      await expect(sample.locator('button, a')).toHaveCount(1);
      await expect(sample.locator('button, a')).toHaveText(/^(Enroll|Open enrolled course)$/);
    }
    if (name === 'evaluator') await expect(page.getByRole('link', { name: 'Python Foundations' })).toBeVisible();
    await page.goto('/admin');
    const heading = page.getByRole('heading', { name: 'Administration', exact: true });
    if (name === 'admin') await expect(heading).toBeVisible();
    else {
      await expect(heading).not.toBeVisible();
      await expect(page.getByText('This page could not be found.')).toBeVisible();
    }
    await page.goto('/dashboard');
    await page.getByRole('button', { name: 'Sign out',exact:true }).click();
    await expect(page).toHaveURL(/login/, { timeout: 15000 });
  });
}
test('anonymous protected page redirects', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/login/);
});
