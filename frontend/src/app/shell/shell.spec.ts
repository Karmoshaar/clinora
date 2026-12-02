import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { firstValueFrom, of } from 'rxjs';

import { AuthApi, AuthService, Role } from '@core/auth';
import { nav } from './nav';
import { Shell } from './shell';

@Component({ template: 'page' })
class Page {}

async function open(role: Role) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: 'login', component: Page },
        {
          path: '',
          component: Shell,
          children: [
            { path: 'dashboard', component: Page, data: nav('الرئيسية', 'home', 'dashboard.view') },
            { path: 'users', component: Page, data: nav('المستخدمون', 'group', 'users.manage') },
          ],
        },
      ]),
      {
        provide: AuthApi,
        useValue: { login: () => of({ token: 't', role, fullName: 'رنا الخطيب' }) },
      },
    ],
  });
  sessionStorage.clear();
  const auth = TestBed.inject(AuthService);
  await firstValueFrom(auth.login({ email: 'a@b.co', password: 'x' }));
  const harness = await RouterTestingHarness.create('/dashboard');
  const el = harness.routeNativeElement as HTMLElement;
  const links = () => [...el.querySelectorAll('nav a > span')].map((s) => s.textContent?.trim());
  return { auth, el, links, router: TestBed.inject(Router) };
}

describe('Shell', () => {
  it('shows the menu entries allowed for a doctor, plus the user and role', async () => {
    const { el, links } = await open('Doctor');
    expect(links()).toEqual(['الرئيسية']);
    expect(el.querySelector('.who')?.textContent).toContain('رنا الخطيب');
    expect(el.querySelector('.who')?.textContent).toContain('طبيب');
  });

  it('shows admin-only entries to an admin', async () => {
    const { links } = await open('Admin');
    expect(links()).toEqual(['الرئيسية', 'المستخدمون']);
  });

  it('marks the current page and shows its title in the toolbar', async () => {
    const { el } = await open('Doctor');
    expect(el.querySelector('nav a.active')?.getAttribute('aria-current')).toBe('page');
    expect(el.querySelector('.title')?.textContent).toBe('الرئيسية');
  });

  it('signs out and returns to login', async () => {
    const { auth, el, router } = await open('Doctor');
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    el.querySelector<HTMLButtonElement>('.logout')!.click();
    expect(auth.isLoggedIn()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  it('moves the menu indicator to the current page', async () => {
    const { el, router } = await open('Admin');
    const indicator = () => el.querySelector<HTMLElement>('.indicator')!;
    expect(indicator().style.getPropertyValue('--i')).toBe('0');

    await router.navigateByUrl('/users');
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
    expect(indicator().style.getPropertyValue('--i')).toBe('1');
  });
});
