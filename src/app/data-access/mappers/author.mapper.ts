import { DocumentData } from 'firebase/firestore';
import { Author } from '../../shared/models/author.model';

export function mapAuthor(id: string, data: DocumentData): Author {
  return {
    id,
    name: String(data['name'] ?? ''),
    about: String(data['about'] ?? ''),
    image: String(data['image'] ?? '')
  };
}
