import type { PageResponse } from "./common.ts";
import type { ConsumableResponse } from "./user.ts";

export type Role = "admin" | "contributor" | "viewer";

export type ContributionStatus = "not_started" | "more_coming" | "done";

export type ProjectResponse = {
  id: string;
  title: string;
  description: string;
  eventStart: string;
  eventEnd: string | null;
  consumables: ConsumableResponse;
  itemCount: number;
  memberCount: number;
  sharedCount: number;
  songIds: string[];
  myRole: Role;
  myContribution: ContributionStatus;
};

export type ProjectMemberFaceResponse = {
  userId: string;
  name: string | null;
  username: string | null;
  avatarUrl: string | null;
};

export type ProjectCardResponse = ProjectResponse & {
  previewUrls: string[];
  members: ProjectMemberFaceResponse[];
};

export type ProjectsPageResponse = PageResponse<ProjectCardResponse>;

export type MemberResponse = {
  userId: string;
  username: string | null;
  name: string | null;
  role: Role;
  contributions: {
    money: number;
    storage: number;
  };
  contribution: ContributionStatus;
  joinedAt: string;
  invitedBy: string | null;
  avatarUrl: string | null;
};

export type MembersPageResponse = PageResponse<MemberResponse>;

export type CreateProjectRequest = {
  title: string;
  description?: string;
  eventStart: string;
  eventEnd?: string | null;
  storage?: number;
};

export type UpdateProjectRequest = {
  title?: string;
  description?: string;
  eventStart?: string;
  eventEnd?: string | null;
};

export type AddMemberRequest = {
  username: string;
  role: Role;
};

export type SetMemberRoleRequest = {
  role: Role;
};

export type ContributionRequest = {
  status: ContributionStatus;
};

export type ContributionResponse = {
  status: ContributionStatus;
};

export type DonateConsumablesRequest = {
  money?: number;
  storage?: number;
};

export type DonateConsumablesResponse = {
  project: ConsumableResponse;
  contribution: {
    money: number;
    storage: number;
  };
};

export type ProjectInviteRequest = {
  role?: Role;
  maxUses?: number | null;
};

export type ProjectInviteResponse = {
  token: string;
  role: Role;
};

export type AppInviteRequest = {
  maxUses?: number | null;
  expiresAt?: string | null;
};

export type AppInviteResponse = {
  token: string;
  maxUses: number | null;
};

export type AcceptInviteRequest = {
  token: string;
};

export type JoinResponse = ProjectResponse | { joined: true };
