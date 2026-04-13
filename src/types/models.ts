export type GlobalRole = 'Admin' | 'Editor' | 'Viewer';
export type SpaceRole = 'Admin' | 'Editor' | 'Viewer';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: GlobalRole;
}

export interface UserSummary {
  _id: string;
  name: string;
  email: string;
  role: GlobalRole;
}

export interface SpaceMember {
  user: UserSummary;
  role: SpaceRole;
}

export interface Space {
  _id: string;
  name: string;
  key: string;
  description: string;
  createdBy: UserSummary;
  members: SpaceMember[];
  createdAt: string;
  updatedAt: string;
}

export interface Page {
  _id: string;
  title: string;
  content: string;
  space: string;
  parentPage: string | null;
  path: string;
  depth: number;
  version: number;
  createdBy: UserSummary;
  updatedBy: UserSummary;
  createdAt: string;
  updatedAt: string;
}

export interface PageTreeNode {
  _id: string;
  title: string;
  parentPage: string | null;
  depth: number;
  updatedAt: string;
  children: PageTreeNode[];
}

export interface PageVersion {
  _id: string;
  versionNumber: number;
  title: string;
  content: string;
  changeSummary: string;
  changedBy: UserSummary;
  createdAt: string;
  updatedAt: string;
}

export interface BreadcrumbItem {
  _id: string;
  title: string;
}

export interface CommentNode {
  _id: string;
  body: string;
  parentComment: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: UserSummary;
  mentions: UserSummary[];
  isDeleted: boolean;
  replies: CommentNode[];
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  user: AuthenticatedUser;
  tokens: AuthTokens;
}
