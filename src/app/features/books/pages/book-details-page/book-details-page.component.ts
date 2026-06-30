import { SlicePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { BooksRepository } from '../../../../data-access/repositories/books.repository';
import { BookDetails } from '../../../../shared/models/book-details.model';

@Component({
  selector: 'app-book-details-page',
  imports: [TranslatePipe, SlicePipe],
  templateUrl: './book-details-page.component.html',
  styleUrl: './book-details-page.component.css'
})
export class BookDetailsPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly booksRepository = inject(BooksRepository);
  readonly book = signal<BookDetails | null>(null);
  readonly loading = signal(true);
  readonly showFullDescription = signal(false);
  readonly gallery = computed(() => {
    const book = this.book();
    if (!book) {
      return [];
    }

    return [book.coverImage, ...book.images.filter((image) => image !== book.coverImage)];
  });

  constructor() {
    void this.loadBook();
  }

  async loadBook() {
    this.loading.set(true);
    const bookId = this.route.snapshot.paramMap.get('id');

    if (!bookId) {
      this.loading.set(false);
      return;
    }

    try {
      this.book.set(await this.booksRepository.getBookById(bookId));
    } finally {
      this.loading.set(false);
    }
  }
}
