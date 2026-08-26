import { DocumentData } from 'firebase/firestore';
import { Author } from '../../shared/models/author.model';

export function mapAuthor(id: string, data: DocumentData): Author {
  const rawBookCount = Number(data['bookCount']);

  return {
    id,
    name: String(data['name'] ?? ''),
    about: String(data['about'] ?? ''),
    image: String(data['image'] ?? ''),
    bookCount: Number.isFinite(rawBookCount) ? rawBookCount : 0
  };
}
