export interface AppUser {
  id: number;
  email: string;
  displayName: string;
  fullName: string;
  phone: string;
  photoUrl: string;
  fcmToken: string;
  profileComplete: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}
