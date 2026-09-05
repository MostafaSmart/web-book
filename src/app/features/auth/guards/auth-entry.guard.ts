import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthFacade } from '../auth.facade';

export const authEntryGuard: CanActivateFn = async () => {
  const authFacade = inject(AuthFacade);
  const router = inject(Router);

  await authFacade.waitUntilInitialized();

  if (authFacade.isLoggedIn()) {
    return router.createUrlTree(['/']);
  }

  if (authFacade.hasRegistrationToken()) {
    return router.createUrlTree(['/auth/complete-profile']);
  }

  return true;
};
