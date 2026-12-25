/**
 * Security Rules Verification Spec for RankPulse Studio
 * Verifies all 12 Dirty Dozen adversarial payloads against firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  existingDoc?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated campaign create',
    operation: 'create',
    path: '/campaigns/camp_unauth',
    auth: null,
    payload: { ownerId: 'anon', topic: 'SEO tips' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email campaign create',
    operation: 'create',
    path: '/campaigns/camp_unverified',
    auth: { uid: 'user_a', email_verified: false },
    payload: { ownerId: 'user_a', topic: 'SEO tips' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Owner spoofing on create',
    operation: 'create',
    path: '/campaigns/camp_spoof',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_b', topic: 'Hijacked campaign' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-tenant campaign read',
    operation: 'get',
    path: '/campaigns/camp_bob',
    auth: { uid: 'user_a', email_verified: true },
    existingDoc: { ownerId: 'user_b', status: 'draft' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow field injection (isAdmin)',
    operation: 'create',
    path: '/campaigns/camp_shadow',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', topic: 'Shadow test', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Invalid document ID characters',
    operation: 'create',
    path: '/campaigns/bad$id!with*symbols',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', topic: 'Bad ID' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Client-forged createdAt timestamp',
    operation: 'create',
    path: '/campaigns/camp_fake_time',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Immutable ownerId mutation on update',
    operation: 'update',
    path: '/campaigns/camp_valid',
    auth: { uid: 'user_a', email_verified: true },
    existingDoc: { ownerId: 'user_a', status: 'draft' },
    payload: { ownerId: 'user_b', status: 'ready' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Update on archived terminal campaign',
    operation: 'update',
    path: '/campaigns/camp_archived',
    auth: { uid: 'user_a', email_verified: true },
    existingDoc: { ownerId: 'user_a', status: 'archived' },
    payload: { status: 'draft' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Orphaned or cross-owner publish log',
    operation: 'create',
    path: '/publishLogs/log_orphan',
    auth: { uid: 'user_a', email_verified: true },
    payload: {
      ownerId: 'user_a',
      campaignId: 'nonexistent_or_bobs_campaign',
      platform: 'bluesky',
      status: 'published',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Audit log mutation attempt',
    operation: 'update',
    path: '/publishLogs/log_existing',
    auth: { uid: 'user_a', email_verified: true },
    existingDoc: { ownerId: 'user_a', status: 'failed' },
    payload: { status: 'published' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Array / payload size exhaustion',
    operation: 'create',
    path: '/campaigns/camp_huge',
    auth: { uid: 'user_a', email_verified: true },
    payload: {
      ownerId: 'user_a',
      secondaryKeywords: Array.from({ length: 25 }, (_, i) => `kw_${i}`),
    },
    expected: 'PERMISSION_DENIED',
  },
];
