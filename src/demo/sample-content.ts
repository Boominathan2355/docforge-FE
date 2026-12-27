export const SAMPLE_TITLE = 'Layered RBAC & Governance Specification';

export const SAMPLE_MARKDOWN = `# Layered RBAC & Governance Specification

DocForge enforces a deterministic permission hierarchy across **Projects**, **Products**, **Spaces**, and **Pages**.

## Precedence Rules

1. \`SUPER_ADMIN\` bypasses resource-level checks for platform recovery and audit.
2. Explicit \`deny\` grants at any level in the hierarchy block access immediately.
3. Nearest ancestor \`allow\` grant determines the effective \`ResourceRole\`.
4. Unmatched resources default to denied.

> Tip: Use group-based grants for engineering squads and reserve user-level overrides for temporary exceptions.

## Role Matrix

| Role | View | Edit | Manage Grants |
| --- | --- | --- | --- |
| VIEWER | Yes | No | No |
| EDITOR | Yes | Yes | No |
| ADMIN | Yes | Yes | Yes |

- [x] Verify hierarchy chain resolution
- [x] Sanitize HTML fragments in preview
- [ ] Schedule quarterly audit export

\`\`\`typescript
export function canEditResource(role: 'VIEWER' | 'EDITOR' | 'ADMIN'): boolean {
  return role === 'EDITOR' || role === 'ADMIN';
}
\`\`\`
`;

export const SAMPLE_HTML = `<article>
  <h1>Layered RBAC &amp; Governance Specification</h1>
  <p>DocForge enforces deterministic access control across <strong>Projects</strong>, <strong>Products</strong>, <strong>Spaces</strong>, and <strong>Pages</strong>.</p>
  <section>
    <h2>Resolution Order</h2>
    <ul>
      <li><strong>SUPER_ADMIN</strong> global override</li>
      <li><strong>Explicit Deny</strong> at page, space, product, or project</li>
      <li><strong>Nearest Allow</strong> inherited along the resource chain</li>
    </ul>
  </section>
  <blockquote>
    <p>All grant mutations are recorded in the immutable audit log with before/after snapshots.</p>
  </blockquote>
</article>`;

export const SAMPLE_CODE = `import type { PermissionGrant, PermissionResource, User } from '@/types';
import { resolveEffectivePermission } from '@/utils/permission-matcher';

export function checkPageAccess(
  user: User | null,
  pageId: string,
  spaceId: string,
  grants: PermissionGrant[],
): boolean {
  const resource: PermissionResource = {
    type: 'page',
    id: pageId,
    action: 'edit',
    chain: [
      { type: 'page', id: pageId },
      { type: 'space', id: spaceId },
    ],
  };

  const result = resolveEffectivePermission(user, resource, grants);
  return result.allowed;
}
`;
