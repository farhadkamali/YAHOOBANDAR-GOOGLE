export type AppScreen = 'register' | 'verify' | 'login' | 'home';

export type HomeTab = 'chats' | 'friends' | 'rooms' | 'groups' | 'profile';

export type JsonObject = Record<string, unknown>;

export interface ApiResult {
  httpCode: number;
  success: boolean;
  message: string;
  body: JsonObject;
}

export interface ChatPreview {
  conversationId: number;
  title: string;
  preview: string;
  time: string;
}

export interface ChatMessage {
  id: number;
  senderId: number;
  senderName: string;
  body: string;
  time: string;
  messageType: string;
}

export interface FriendEntry {
  id: number;
  username: string;
}

export interface FriendRequestEntry {
  id: number;
  username: string;
}

export interface GroupEntry {
  id: number;
  title: string;
  owner: string;
  memberCount: number;
}

export interface RoomEntry {
  id: number;
  title: string;
  description: string;
  memberCount: number;
  isPublic: boolean;
}

export interface RoomMessage {
  id: number;
  sender: string;
  body: string;
  time: string;
  mine: boolean;
  messageType: string;
}
