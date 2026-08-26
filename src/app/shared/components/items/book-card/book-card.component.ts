import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookListItem } from '../../../models/book-list-item.model';

@Component({
  selector: 'app-book-card',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './book-card.component.html',
  styleUrl: './book-card.component.css',
})
export class BookCardComponent {
  /**
   * Book data
   */
  book = input.required<BookListItem>();

  /**
   * Card options
   */
  showFavorite = input(false);
  showPrice = input(true);
  showRating = input(true);

  /**
   * Favorite state
   */
  favoriteDisabled = input(false);

  /**
   * Events
   */
  favoriteClicked = output<MouseEvent>();

  onFavoriteClick(event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();

    this.favoriteClicked.emit(event);
  }

  hasDisplayPrice(price: unknown): boolean {
    return price !== null && price !== undefined && price !== '';
  }
}
