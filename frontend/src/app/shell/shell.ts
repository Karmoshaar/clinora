import { BreakpointObserver } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSidenavModule } from '@angular/material/sidenav';
import {
  ActivatedRoute,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter, map } from 'rxjs';

import { AuthService, ROLE_LABELS } from '@core/auth';
import { Logo } from '@shared/logo/logo';
import { navItems } from './nav';

@Component({
  selector: 'app-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatButtonModule,
    MatIconModule,
    Logo,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Shell {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** Phones get a drawer opened from the toolbar; wider screens keep the sidebar open. */
  readonly mobile = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 760px)')
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  readonly items = computed(() =>
    navItems(this.route.routeConfig?.children ?? [], this.auth.role()),
  );
  readonly fullName = this.auth.fullName;
  readonly roleLabel = computed(() => {
    const role = this.auth.role();
    return role ? ROLE_LABELS[role] : '';
  });

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );
  readonly pageTitle = computed(() => {
    const url = this.url();
    return this.items().find((item) => url.startsWith(item.path))?.label ?? this.routeTitle();
  });

  /** Position of the current page in the menu, -1 when the page has no entry. */
  readonly activeIndex = computed(() =>
    this.items().findIndex((item) => this.url().startsWith(item.path)),
  );

  /** For screens without a menu entry: the route's own title, without the app name. */
  private routeTitle(): string {
    let snapshot = this.router.routerState.snapshot.root;
    while (snapshot.firstChild) snapshot = snapshot.firstChild;
    return snapshot.title?.split(' | ')[0] ?? '';
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}
