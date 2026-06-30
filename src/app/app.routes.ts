import { Routes } from '@angular/router';
import { authEntryGuard } from './features/auth/guards/auth-entry.guard';
import { completeProfileGuard } from './features/auth/guards/complete-profile.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./shared/layout/public-shell/public-shell.component').then(
        (m) => m.PublicShellComponent
      ),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/home/pages/home-page/home-page.component').then(
            (m) => m.HomePageComponent
          )
      },
      {
        path: 'auth/login',
        canActivate: [authEntryGuard],
        loadComponent: () =>
          import('./features/auth/pages/login-page/login-page.component').then(
            (m) => m.LoginPageComponent
          )
      },
      {
        path: 'auth/complete-profile',
        canActivate: [completeProfileGuard],
        loadComponent: () =>
          import(
            './features/auth/pages/complete-profile-page/complete-profile-page.component'
          ).then((m) => m.CompleteProfilePageComponent)
      },
      {
        path: 'books/recent',
        loadComponent: () =>
          import('./features/books/pages/recent-books-page/recent-books-page.component').then(
            (m) => m.RecentBooksPageComponent
          )
      },
      {
        path: 'books/:id',
        loadComponent: () =>
          import('./features/books/pages/book-details-page/book-details-page.component').then(
            (m) => m.BookDetailsPageComponent
          )
      },
      {
        path: 'categories',
        loadComponent: () =>
          import('./features/categories/pages/categories-page/categories-page.component').then(
            (m) => m.CategoriesPageComponent
          )
      },
      {
        path: 'categories/:id',
        loadComponent: () =>
          import(
            './features/categories/pages/category-placeholder-page/category-placeholder-page.component'
          ).then((m) => m.CategoryPlaceholderPageComponent)
      },
      {
        path: 'search',
        loadComponent: () =>
          import('./features/books/pages/search-page.component').then(
            (m) => m.SearchPageComponent
          )
      }
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];
