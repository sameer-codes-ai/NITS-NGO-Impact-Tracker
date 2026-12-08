import { NGOVerificationStatus, Prisma, ProjectStatus } from '@prisma/client';

export const publicNgo = { verificationStatus: NGOVerificationStatus.VERIFIED };

export const publicProject = {
  status: { in: [ProjectStatus.ACTIVE, ProjectStatus.PAUSED, ProjectStatus.COMPLETED] },
  ngo: publicNgo,
} satisfies Prisma.ProjectWhereInput;

export const publicNgoFields = {
  id: true,
  name: true,
  slug: true,
  description: true,
  logoUrl: true,
  bannerUrl: true,
  website: true,
  email: true,
  verificationStatus: true,
} as const;
