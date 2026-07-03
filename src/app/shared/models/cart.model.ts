export interface Cart {
  userId: string;
  bookIds: string[];
  amount: Record<string, number>;
  createdAt: Date | null;
}
