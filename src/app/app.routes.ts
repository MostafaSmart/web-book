import { Routes } from '@angular/router';
import { authEntryGuard } from './features/auth/guards/auth-entry.guard';
import { completeProfileGuard } from './features/auth/guards/complete-profile.guard';
import { authRequiredGuard } from './features/auth/guards/auth-required.guard';
import { PrivacyPolicyComponent } from './features/privacy-policy/pages/privacy-policy.component';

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
        path: 'authors',
        loadComponent: () =>
          import('./features/authors/pages/authors-page/authors-page.component').then(
            (m) => m.AuthorsPageComponent
          )
      },
      {
        path: 'authors/:id',
        loadComponent: () =>
          import('./features/authors/pages/author-details-page/author-details-page.component').then(
            (m) => m.AuthorDetailsPageComponent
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
      },
      {
        path: 'favorites',
        canActivate: [authRequiredGuard],
        loadComponent: () =>
          import('./features/books/pages/favorites-page.component').then(
            (m) => m.FavoritesPageComponent
          )
      },
      {
        path: 'cart',
        canActivate: [authRequiredGuard],
        loadComponent: () =>
          import('./features/books/pages/cart-page.component').then(
            (m) => m.CartPageComponent
          )
      },
      {
        path: 'account',
        canActivate: [authRequiredGuard],
        loadComponent: () =>
          import('./features/auth/pages/account-page.component').then(
            (m) => m.AccountPageComponent
          )
      },
      {
        path: 'orders',
        canActivate: [authRequiredGuard],
        loadComponent: () =>
          import('./features/auth/pages/orders-page.component').then(
            (m) => m.OrdersPageComponent
          )
      },
      {
        path: 'orders/success/:id',
        canActivate: [authRequiredGuard],
        loadComponent: () =>
          import('./features/auth/pages/order-success-page.component').then(
            (m) => m.OrderSuccessPageComponent
          )
      },
      {
        path: 'orders/:id',
        canActivate: [authRequiredGuard],
        loadComponent: () =>
          import('./features/auth/pages/order-details-page.component').then(
            (m) => m.OrderDetailsPageComponent
          )
      },
      {
        path: 'privacy-policy',
        loadComponent: () =>
          import('./features/privacy-policy/pages/privacy-policy.component').then(
            (m) => m.PrivacyPolicyComponent
          )
      },
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];
