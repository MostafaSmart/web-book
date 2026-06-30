import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { QueryDocumentSnapshot, DocumentData } from 'firebase/firestore';
import { BooksRepository } from '../../../../data-access/repositories/books.repository';
import { BookListItem } from '../../../../shared/models/book-list-item.model';

@Component({
  selector: 'app-recent-books-page',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './recent-books-page.component.html',
  styleUrl: './recent-books-page.component.css'
})
export class RecentBooksPageComponent {
  private readonly booksRepository = inject(BooksRepository);
  readonly books = signal<BookListItem[]>([]);
  readonly loading = signal(true);
  readonly loadingMore = signal(false);
  readonly nextCursor = signal<QueryDocumentSnapshot<DocumentData> | null>(null);
  readonly hasMore = signal(false);

  constructor() {
    void this.loadBooks();
  }

  async loadBooks(loadMore = false) {
    if (loadMore) {
      this.loadingMore.set(true);
    } else {
      this.loading.set(true);
    }

    try {
      const page = await this.booksRepository.getRecentBooks(loadMore ? this.nextCursor() : null);
      this.books.set(loadMore ? [...this.books(), ...page.items] : page.items);
      this.nextCursor.set(page.nextCursor);
      this.hasMore.set(page.hasMore);
    } finally {
      this.loading.set(false);
      this.loadingMore.set(false);
    }
  }
}
