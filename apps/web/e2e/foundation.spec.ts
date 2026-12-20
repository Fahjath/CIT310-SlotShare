import {test,expect} from '@playwright/test';
test('same-origin API succeeds and page identifies synthetic preview',async({page})=>{
 await page.goto('/');
 await expect(page.getByRole('heading',{name:'Specialist appointment services',exact:true})).toBeVisible();
 await expect(page.getByRole('status')).toHaveText('Application connected');
 await expect(page.getByText('Development preview — synthetic data only')).toBeVisible();
 await expect(page.getByRole('button',{name:'Check connection'})).toBeEnabled();
});
test('Tamil preference persists across reload with identical live status',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'தமிழ்'}).click();
 await expect(page.locator('html')).toHaveAttribute('lang','ta');
 await expect(page.getByRole('status')).toHaveText('செயலி இணைக்கப்பட்டுள்ளது');
 await page.reload();
 await expect(page.locator('html')).toHaveAttribute('lang','ta');
 await expect(page.getByRole('button',{name:'தமிழ்'})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'English'}).click();
 await expect(page.locator('html')).toHaveAttribute('lang','en');
});
test('offline indication is actionable and retry recovers',async({page})=>{
 await page.route('**/api/v1/health/live',r=>r.abort());
 await page.goto('/');
 await expect(page.getByRole('status')).toHaveText('Application unavailable');
 await page.unroute('**/api/v1/health/live');
 await page.getByRole('button',{name:'Check connection'}).click();
 await expect(page.getByRole('status')).toHaveText('Application connected');
});
test('mobile viewport has no horizontal overflow in either locale',async({page})=>{
 await page.setViewportSize({width:375,height:812});
 await page.goto('/');
 await expect(page.getByRole('status')).toHaveText('Application connected');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole('button',{name:'தமிழ்'}).click();
 await expect(page.locator('html')).toHaveAttribute('lang','ta');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
