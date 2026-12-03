import { ImageKey } from '../constants/images';

/** Ảnh: khóa ảnh có sẵn trong app (assets) hoặc URL ảnh tải lên server. */
export type ImageSrc = ImageKey | (string & {});

/** Nội dung song ngữ cho dữ liệu mẫu / dữ liệu hệ thống. */
export interface LocalizedText {
  vi: string;
  en: string;
}

/** Chuỗi người dùng tự nhập (giữ nguyên) hoặc nội dung song ngữ. */
export type LText = string | LocalizedText;

export interface City {
  id: string;
  name: LocalizedText;
}

export type Category = 'sports' | 'music' | 'food' | 'art';

export interface EventItem {
  id: string;
  title: LText;
  description: LText;
  category: Category;
  start: string; // ISO
  end: string; // ISO
  venue: LText;
  address: LText;
  /** Giá vé (VNĐ) */
  price: number;
  thumb: ImageSrc;
  cover: ImageSrc;
  organizerId: string;
  /** Thông tin rút gọn người tổ chức (server trả kèm) */
  organizer?: { id: string; name: string; avatar: ImageSrc };
  city?: string | null;
  going: number;
  capacity?: number | null;
  /** Mình đã lưu sự kiện này chưa (khi đã đăng nhập) */
  isBookmarked?: boolean;
  /** Vị trí ghim trên ảnh bản đồ (toạ độ ảnh 1023x889). */
  mapX: number;
  mapY: number;
  /** Toạ độ thật (Google Maps). Không có thì sự kiện không hiện trên bản đồ thật. */
  lat?: number | null;
  lng?: number | null;
  createdByUser?: boolean;
}

export interface Organizer {
  id: string;
  name: string;
  avatar: ImageSrc;
  following: number;
  followers: number;
  about: LText;
  isFollowing?: boolean;
}

export interface Review {
  id: string;
  name: string;
  avatar: ImageSrc;
  rating: number;
  date: string; // ISO
  content: LText;
}

export type NotificationKind = 'invite' | 'follow' | 'like' | 'join';

export interface AppNotification {
  id: string;
  name: string;
  avatar: ImageSrc;
  kind: NotificationKind;
  actorId?: string;
  eventId?: string;
  /** Tên sự kiện liên quan (lời mời / tham gia) */
  eventTitle?: LText;
  time: string; // ISO
  status?: 'pending' | 'accepted' | 'rejected';
}

export interface Friend {
  id: string;
  name: string;
  avatar: ImageSrc;
  followers: number;
  isFollowing?: boolean;
}

export interface Ticket {
  id: string;
  /** Mã vé hiển thị cho người dùng */
  code?: string;
  eventId: string;
  quantity: number;
  total: number;
  bookedAt: string;
  status?: 'pending' | 'paid' | 'cancelled';
  /** Sự kiện của vé (server trả kèm) */
  event?: EventItem;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: ImageSrc;
  about: LText;
  interests: string[];
  following: number;
  followers: number;
  /** id những người mình theo dõi */
  followingIds?: string[];
  /** id sự kiện đã lưu */
  bookmarkIds?: string[];
}

export type DateFilter = 'any' | 'today' | 'tomorrow' | 'week' | 'custom';

export interface Filter {
  categories: Category[];
  date: DateFilter;
  customDate?: string;
  /** id thành phố (CITIES) */
  location: string;
  priceMin: number;
  priceMax: number;
}

// ---------------------------------------------------------------- Chat
export type MessageKind = 'text' | 'image' | 'file' | 'voice' | 'call';

export interface Message {
  id: string;
  conversationId: string;
  /** 'me' hoặc id người gửi */
  from: string;
  /** Id tạm phía app khi đang gửi (để thay bằng tin nhắn từ server) */
  clientId?: string;
  kind: MessageKind;
  text?: LText;
  /** Ảnh / tệp / ghi âm: URL trên server (hoặc đường dẫn cục bộ khi đang gửi) */
  uri?: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  width?: number;
  height?: number;
  /** Thời lượng (giây): tin nhắn thoại hoặc cuộc gọi */
  duration?: number;
  callType?: 'voice' | 'video';
  missed?: boolean;
  replyTo?: { id: string; from: string; preview: string };
  createdAt: string; // ISO
  status: 'sending' | 'sent' | 'seen' | 'failed';
}

export interface Conversation {
  id: string;
  /** Người còn lại trong cuộc trò chuyện */
  peerId?: string;
  name: string;
  avatar: ImageSrc;
  online: boolean;
  lastSeen?: string; // ISO
  unread: number;
  lastMessage?: Message;
  lastMessageAt?: string; // ISO
}
