import { DocumentData } from 'firebase/firestore';
import { Category } from '../../shared/models/category.model';

export function mapCategory(id: string, data: DocumentData): Category {
  return {
    id: String(data['id'] ?? id),
    name: String(data['name'] ?? ''),
    description: String(data['description'] ?? ''),
    imageUrl: String(data['imageUrl'] ?? ''),
    homeOrder: Number(data['homeOrder'] ?? 0),
    sortOrder: Number(data['sortOrder'] ?? 0),
    active: Boolean(data['active'])
  };
}
