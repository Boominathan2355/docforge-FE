import type { CodeLanguage, ContentFormat } from './editor';

export type GlobalRole = 'SUPER_ADMIN' | 'ADMIN' | 'MEMBER';
export type ResourceRole = 'VIEWER' | 'EDITOR' | 'ADMIN';
export type ResourceType = 'project' | 'product' | 'space' | 'page';
export type SubjectType = 'user' | 'group';
export type GrantEffect = 'allow' | 'deny';

export interface User {
  id: string;
  _id?: string;
  username?: string;
  name: string;
  email?: string;
  role: GlobalRole;
  groupIds?: string[];
  isActive?: boolean;
  avatarUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Group {
  id: string;
  _id?: string;
  name: string;
  description?: string;
  memberIds?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Project {
  id: string;
  _id?: string;
  name: string;
  description?: string;
  ownerId?: string;
  ownerName?: string;
  memberIds?: string[];
  memberCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Product {
  id: string;
  _id?: string;
  name: string;
  description?: string;
  projectId: string;
  ownerId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SpaceMember {
  user: string;
  role: ResourceRole | Lowercase<ResourceRole>;
}

export interface Space {
  id: string;
  _id?: string;
  name: string;
  key: string;
  description?: string;
  productId: string | null;
  isCompanyDoc?: boolean;
  createdBy?: string;
  members?: SpaceMember[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Page {
  id: string;
  _id?: string;
  title: string;
  content: string;
  format?: ContentFormat;
  codeLang?: CodeLanguage;
  metadata?: Record<string, unknown>;
  space?: string;
  spaceId?: string;
  parentPage?: string | null;
  parentPageId?: string | null;
  path?: string;
  depth?: number;
  version?: number;
  createdBy?: string;
  updatedBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PageTreeNode {
  id: string;
  _id?: string;
  title: string;
  spaceId: string;
  parentPageId?: string | null;
  path?: string;
  depth?: number;
  children: PageTreeNode[];
}

export interface PageVersion {
  id: string;
  _id?: string;
  page: string;
  space: string;
  versionNumber: number;
  title: string;
  content: string;
  metadata?: Record<string, unknown>;
  changedBy: string;
  changeSummary?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Comment {
  id: string;
  _id?: string;
  page: string;
  space: string;
  parentComment?: string | null;
  body: string;
  mentions?: string[];
  createdBy: string;
  updatedBy?: string;
  isDeleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Attachment {
  id: string;
  _id?: string;
  pageId: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  uploadedBy: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PermissionGrant {
  id: string;
  _id?: string;
  subjectType: SubjectType;
  subjectId: string;
  resourceType: ResourceType;
  resourceId: string;
  role: ResourceRole;
  effect: GrantEffect;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuditLog {
  id: string;
  _id?: string;
  actorId: string;
  action: string;
  resourceType: ResourceType | string;
  resourceId: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  ip?: string;
  timestamp: string;
}
