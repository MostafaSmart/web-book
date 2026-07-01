export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  fullName: string;
  phone: string;
  photoUrl: string;
  fcmToken: string;
  favorite: string[];
  isGuest: boolean;
  profileComplete: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
}
