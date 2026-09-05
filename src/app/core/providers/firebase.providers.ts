import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { getAuth } from 'firebase/auth';
import { FirebaseApp, initializeApp } from 'firebase/app';
import { environment } from '../../../environments/environment';
import { FIREBASE_APP, FIREBASE_AUTH } from '../tokens/firebase.tokens';

export function provideFirebaseAuth(): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: FIREBASE_APP,
      useFactory: () => initializeApp(environment.firebase)
    },
    {
      provide: FIREBASE_AUTH,
      useFactory: (app: FirebaseApp) => getAuth(app),
      deps: [FIREBASE_APP]
    }
  ]);
}
