export type ISODate = string; // YYYY-MM-DD, local
export type Timestamp = string; // full ISO

export type Role = "coordinator" | "substitute" | "admin";
export interface User { id: string; name: string; role: Role; schoolId?: string; subId?: string; createdAt: Timestamp }

export type Zone = "North" | "Central" | "South" | "East";
export interface OnboardingStep { id: string; label: string; why: string; done: boolean; doneAt?: Timestamp }
export type DistrictStatus = "invited" | "in_progress" | "live";
export interface District { id: string; name: string; status: DistrictStatus; steps: OnboardingStep[]; createdAt: Timestamp }
export interface School {
  id: string; name: string; districtId: string; zone: Zone; highNeed: boolean;
  startTime: string; endTime: string; preferredSubIds: string[]; routines: string; createdAt: Timestamp;
}

export type CredentialKind = "Teaching permit" | "Background check" | "Safeguarding training";
export type CredentialStatus = "verified" | "pending" | "expired" | "rejected";
export interface Credential { id: string; kind: CredentialKind; status: CredentialStatus; reference: string; expires: ISODate; updatedAt: Timestamp }
export type PermitType = "day-to-day" | "long-term";
export interface Substitute {
  id: string; name: string; subjects: string[]; gradeMin: number; gradeMax: number; zone: Zone;
  skills: string[]; permitType: PermitType; credentials: Credential[]; unavailable: ISODate[];
  offers: number; completed: number; dayRate: number; preferredSchoolIds: string[]; createdAt: Timestamp;
}

export type RequestStatus = "needs_info" | "no_match" | "pending_approval" | "approved" | "confirmed" | "completed" | "rejected" | "cancelled";
export const TRANSITIONS: Record<RequestStatus, RequestStatus[]> = {
  needs_info: ["needs_info", "no_match", "pending_approval", "cancelled"],
  no_match: ["needs_info", "no_match", "pending_approval", "cancelled"],
  pending_approval: ["needs_info", "no_match", "pending_approval", "approved", "rejected", "cancelled"],
  approved: ["confirmed", "pending_approval", "no_match", "cancelled"],
  confirmed: ["completed", "cancelled"],
  completed: [], rejected: [], cancelled: [],
};
export type Period = "full" | "morning" | "afternoon";
export interface RequestFields {
  subject?: string; grade?: number; date?: ISODate; days: number; period: Period; teacher?: string; needs: string[]; reason: string;
}
export type FieldName = "subject" | "grade" | "date";
export interface CoverRequest {
  id: string; text: string; schoolId: string; createdBy: string; fields: RequestFields; missing: FieldName[];
  lessonNotes: string; status: RequestStatus; recommendationId?: string; subId?: string; declinedBy: string[];
  handover?: string; createdAt: Timestamp; updatedAt: Timestamp;
}

export interface Factor { key: string; label: string; points: number; max: number; why: string }
export interface Option { subId: string; score: number; factors: Factor[]; blocks: string[]; flags: string[]; kbIds: string[] }
export interface AgentStep { agent: string; job: string; summary: string; details: string[] }
export interface Recommendation {
  id: string; requestId: string; options: Option[]; confidence: number; notSure?: string; flags: string[];
  kbIds: string[]; steps: AgentStep[]; memoryApplied: string[]; createdAt: Timestamp;
}
export interface Approval { id: string; requestId: string; decision: "approved" | "rejected"; subId?: string; override: boolean; note: string; by: string; at: Timestamp }
export interface Notification { id: string; userId: string; title: string; body: string; href: string; read: boolean; at: Timestamp }
export type PrefKind = "substitute" | "skill" | "zone";
export interface PrefItem { id: string; kind: PrefKind; value: string; active: boolean; source: "stated" | "learned"; createdAt: Timestamp }
export interface Preferences { enabled: boolean; items: PrefItem[] }
export type KnowledgeCategory = "credential" | "compliance" | "matching" | "lesson" | "privacy" | "pay";
export interface KnowledgeRecord { id: string; category: KnowledgeCategory; title: string; body: string; tags: string[]; updatedAt: ISODate }
export interface AuditEvent { id: string; at: Timestamp; actor: string; role: Role | "system"; action: string; entityId: string; why: string; before: string; after: string }
export type PayStatus = "submitted" | "flagged" | "approved" | "paid";
export interface PayRecord {
  id: string; requestId: string; subId: string; scheduledHours: number; hours: number; hourly: number; amount: number;
  status: PayStatus; reason: string; createdAt: Timestamp; updatedAt: Timestamp;
}
export type DraftStatus = "draft" | "approved" | "sent" | "discarded";
export interface Draft { id: string; requestId: string; to: string; purpose: string; body: string; status: DraftStatus; createdBy: string; createdAt: Timestamp; updatedAt: Timestamp }
export type WeightKey = "subject" | "grade" | "distance" | "reliability" | "needs" | "fit";
export interface Rules { weights: Record<WeightKey, number>; minScore: number; dayPermitMaxDays: number; expiryWarningDays: number }
export type Lang = "en" | "bn";
export interface State {
  version: 1; seq: number; lang: Lang; currentUserId: string; users: User[]; districts: District[]; schools: School[]; subs: Substitute[];
  requests: CoverRequest[]; recommendations: Recommendation[]; approvals: Approval[]; notifications: Notification[];
  preferences: Record<string, Preferences>; pay: PayRecord[]; drafts: Draft[]; audit: AuditEvent[]; rules: Rules;
}
