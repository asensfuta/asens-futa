export type Viewer = {
  id: string;
  fullName: string;
  matricNumber: string;
  isAdmin: boolean;
  avatarMediaId: string | null;
};

export type ViewerProp = Viewer | null;
