import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthFacade } from '../auth.facade';

export const completeProfileGuard: CanActivateFn = async () => {
  const authFacade = inject(AuthFacade);
  const router = inject(Router);

  await authFacade.waitUntilInitialized();

  if (!authFacade.firebaseUser()) {
    return router.createUrlTree(['/auth/login']);
  }

  if (authFacade.isProfileComplete()) {
    return router.createUrlTree(['/']);
  }

  return true;
};
