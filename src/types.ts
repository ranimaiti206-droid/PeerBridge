export type AppRoute =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'explore'
  | 'post-request'
  | 'request-detail'
  | 'messages'
  | 'activities'
  | 'profile'
  | 'notifications'
  | 'trust-safety';

export type RequestCategory =
  | 'Academic Help'
  | 'Notes Sharing'
  | 'Project Guidance'
  | 'Design & Presentation'
  | 'Coding & Technical Help'
  | 'Campus Assistance'
  | 'Other';

export type DeadlineTag = 'today' | 'week' | 'later';

export interface AttachmentItem {
  name: string;
  size: string;
  type: 'text' | 'pdf' | 'image' | 'archive';
}

export interface HelpRequest {
  id: string;
  ownerUid?: string;
  title: string;
  category: RequestCategory;
  compensationType: 'free' | 'paid';
  budgetInr?: number;
  deadlineLabel: string;
  deadlineBucket: DeadlineTag;
  postedAgo: string;
  summary: string;
  fullDescription: string[];
  requesterName: string;
  requesterDept: string;
  requesterSem: string;
  requesterAvatar: string;
  requesterRating: string;
  requesterReviewCount: number;
  requesterMemberSince: string;
  attachments: AttachmentItem[];
  isOwnRequest?: boolean;
  status?: 'open' | 'awaiting' | 'in-progress' | 'completed';
  offersCount?: number;
  featured?: boolean;
  createdAtMs?: number;
}

export interface PeerOffer {
  id: string;
  requestId: string;
  requestTitle: string;
  requesterUid?: string;
  requesterName: string;
  requesterMeta: string;
  helperUid?: string;
  helperName: string;
  helperMeta: string;
  helperAvatar: string;
  helperRating?: string;
  direction: 'outgoing' | 'incoming';
  compensationLabel: string;
  status: 'Offer Pending' | 'Accepted' | 'Rejected' | 'In Progress' | 'Completed';
  sentAgo: string;
  note: string;
}

export interface ActivityTask {
  id: string;
  ownerUid?: string;
  peerUid?: string;
  title: string;
  peerName: string;
  peerMeta: string;
  compensationLabel: string;
  status: 'In Progress' | 'Completed';
  scheduleOrDate: string;
  ratingLabel?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'peer';
  senderUid?: string;
  senderName?: string;
  senderEmail?: string;
  text: string;
  timestamp: string;
  createdAt?: string;
  attachmentName?: string;
}

export interface ChatParticipant {
  uid?: string;
  name: string;
  email?: string;
  meta: string;
  avatar: string;
}

export interface ChatThread {
  id: string;
  creatorUid?: string;
  recipientUid?: string;
  isFirestore?: boolean;
  peerName: string;
  peerMeta: string;
  peerAvatar: string;
  requestId: string;
  requestTopic: string;
  shortTopic: string;
  lastTimestamp: string;
  unread: boolean;
  participants?: ChatParticipant[];
  unreadBy?: Record<string, boolean>;
  messages: ChatMessage[];
}

export interface NotificationItem {
  id: string;
  isFirestore?: boolean;
  kind: 'response' | 'message' | 'status';
  actor?: string;
  textPrefix: string;
  highlight?: string;
  textSuffix?: string;
  timeAgo: string;
  kindLabel: string;
  unread: boolean;
  actionLabel?: string;
  actionRoute?: AppRoute;
}

export interface PeerReview {
  id: string;
  reviewerName: string;
  reviewerMeta: string;
  reviewerAvatar: string;
  date: string;
  rating: string;
  comment: string;
}

export interface SafetyReport {
  id: string;
  reporterUid?: string;
  reporterName: string;
  reason: string;
  details: string;
  status: 'submitted' | 'under_review' | 'resolved';
  createdAt?: string;
}

export interface StudentUser {
  name: string;
  rollNumber: string;
  email: string;
  department: string;
  departmentShort: string;
  semester: string;
  semesterShort: string;
  avatar: string;
  verified: boolean;
  completedHelp: number;
  rating: number;
  reviewCount: number;
  skills: string[];
  interests: string[];
}
