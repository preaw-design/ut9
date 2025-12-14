export enum UserRole {
  GUEST = 'GUEST',
  MEMBER = 'MEMBER',
  ADMIN = 'ADMIN',
}

export interface User {
  username: string;
  role: UserRole;
  password?: string; // In a real app, never store plain text. Using for mock auth.
  securityQuestion?: string;
  securityAnswer?: string;
  personalAliases?: Record<string, string>; // placeId -> alias
}

export enum PlaceStatus {
  APPROVED = 'APPROVED',
  PENDING_ADD = 'PENDING_ADD',
  PENDING_EDIT = 'PENDING_EDIT',
}

export interface LocationHierarchyNode {
  id?: string; // Generated at runtime
  name: string;
  children?: LocationHierarchyNode[];
  type: 'GATE' | 'ZONE' | 'SOI' | 'SIDE' | 'SUB_SOI';
  status?: PlaceStatus; // For tracking approval
  submittedBy?: string;
}

export interface HierarchyChangeLog {
  id: string;
  nodeId: string;
  oldName: string;
  newName: string;
  changedBy: string;
  timestamp: number;
  reverted?: boolean;
}

export interface PlaceData {
  id: string;
  originalId?: string; // If editing, this points to the approved version
  name: string; // The specific shop/house name
  gate: string;
  mainRoad?: string;
  soi?: string;
  subSoi?: string;
  side?: string; // Left/Right/Building Name
  houseNumber?: string;
  note?: string; // General note
  coordinates?: {
    lat: number;
    lng: number;
  };
  images: string[]; // Base64 or URLs
  status: PlaceStatus;
  submittedBy: string; // Username
  timestamp: number;
  isIncomplete?: boolean; // Flag for incomplete information
}