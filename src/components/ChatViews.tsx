import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, RefreshCw, Send, Users } from 'lucide-react';
import { ApiClient, asBoolean, asNumber, asString, pickFirstArray } from '../lib/apiClient';
import type { ChatMessage, ChatPreview, GroupEntry, RoomEntry, RoomMessage } from '../types';
import { MediaUploadButton, MessageBody } from './MediaWidgets';

export const EmptyState: React.FC<{ title: string; subtitle: string }> = ({
  title,
  subtitle,
}) => (
  <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
    <h3 className="text-[21px] font-bold text-[#190044]">{title}</h3>
    <p className="mt-2 max-w-sm text-sm text-[#6E677D]">{subtitle}</p>
  </div>
);

interface ChatScreenProps {
  english: boolean;
  token: string;
  chat: ChatPreview;
  onBack: () => void;
}

export const ChatScreen: React.FC<ChatScreenProps> = ({
  english,
  token,
  chat,
  onBack,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [currentUserId, setCurrentUserId] = useState(-1);
  const loadingRef = useRef(false);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  const loadMessages = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    setError('');
    try {
      const me = await ApiClient.get('me.php', token);
      if (me.success) {
        const rawUser =
          typeof me.body.user === 'object' && me.body.user !== null
            ? (me.body.user as Record<string, unknown>)
            : me.body;
        const uid = asNumber(rawUser.id, -1);
        if (uid > 0) setCurrentUserId(uid);
      }

      const result = await ApiClient.get(
        `private_messages.php?conversation_id=${chat.conversationId}`,
        token
      );
      if (result.success) {
        const items = pickFirstArray(result.body, ['messages', 'data']);
        const parsed: ChatMessage[] = items.map((item) => ({
          id: asNumber(item.id),
          senderId: asNumber(item.sender_id),
          senderName: asString(item.sender_username, asString(item.username, '')),
          body: asString(item.body, ''),
          time: asString(item.created_at, ''),
          messageType: asString(item.message_type, 'text'),
        }));
        setMessages(parsed);

        const lastId = parsed.length > 0 ? parsed[parsed.length - 1].id : 0;
        if (lastId > 0) {
          ApiClient.post(
            'mark_read.php',
            { conversation_id: chat.conversationId, message_id: lastId },
            token
          ).catch(() => {
            // Best-effort read receipt
          });
        }
      } else {
        setError(
          result.message ||
            (english ? 'Could not load messages' : 'دریافت پیام‌ها ناموفق بود')
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : english
            ? 'Connection error'
            : 'خطا در اتصال به سرور'
      );
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [chat.conversationId, english, token]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const result = await ApiClient.post(
        'send_private_message.php',
        { conversation_id: chat.conversationId, body: text },
        token
      );
      if (result.success) {
        setDraft('');
        await loadMessages();
      } else {
        setError(
          result.message ||
            (english ? 'Message could not be sent' : 'ارسال پیام ناموفق بود')
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : english
            ? 'Connection error'
            : 'خطا در اتصال به سرور'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-full flex-col bg-[#F4F7FB]">
      <header className="flex items-center gap-2 bg-[#190044] px-3 py-2.5 text-white">
        <button
          type="button"
          onClick={onBack}
          aria-label={english ? 'Back' : 'بازگشت'}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl transition-colors hover:bg-white/10"
        >
          {english ? (
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          ) : (
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold text-white">{chat.title}</h2>
          <p className="text-xs text-[#E2D4FF]">
            {english ? 'Private conversation' : 'گفتگوی خصوصی'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadMessages()}
          disabled={loading}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{english ? 'Refresh' : 'تازه‌سازی'}</span>
        </button>
      </header>

      <div className="flex flex-1 flex-col overflow-y-auto px-3 py-3">
        {loading && messages.length === 0 && (
          <div className="py-6 text-center text-sm font-medium text-[#7200D8]">
            {english ? 'Loading messages...' : 'در حال دریافت پیام‌ها...'}
          </div>
        )}
        {error && (
          <p role="alert" className="px-2 py-2 text-sm font-medium text-[#B3261E]">
            {error}
          </p>
        )}
        {!loading && messages.length === 0 && !error ? (
          <EmptyState
            title={english ? 'No messages yet' : 'هنوز پیامی وجود ندارد'}
            subtitle={english ? 'Send the first message.' : 'اولین پیام را ارسال کن.'}
          />
        ) : (
          <div className="space-y-2.5">
            {messages.map((msg) => {
              const mine = currentUserId > 0 && msg.senderId === currentUserId;
              return (
                <div
                  key={msg.id}
                  className={`flex w-full ${mine ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 shadow-[0_1px_2px_rgba(25,0,68,0.06)] ${
                      mine ? 'bg-[#EBDDFF]' : 'bg-white'
                    }`}
                  >
                    {!mine && msg.senderName && (
                      <p className="mb-0.5 text-[11px] font-bold text-[#7200D8]">
                        {msg.senderName}
                      </p>
                    )}
                    <MessageBody
                      english={english}
                      body={msg.body}
                      messageType={msg.messageType}
                    />
                    {msg.time && (
                      <p className="mt-1 text-end text-[10px] text-[#7A748A] tabular-nums">
                        {msg.time}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={listEndRef} />
          </div>
        )}
      </div>

      <form
        onSubmit={handleSend}
        className="flex items-center gap-2 border-t border-[#E6E0F0] bg-white px-2.5 py-2.5"
      >
        <MediaUploadButton
          english={english}
          token={token}
          conversationId={chat.conversationId}
          onUploaded={() => loadMessages()}
          onError={(msg) => setError(msg)}
        />
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={english ? 'Write a message...' : 'پیامت را بنویس...'}
          className="min-h-[44px] flex-1 rounded-[22px] border border-[#D4CCE2] bg-white px-4 py-2 text-sm text-[#190044] placeholder-[#9B93AD] focus:border-[#7200D8] focus:outline-none"
        />
        <button
          type="submit"
          disabled={!draft.trim() || sending}
          aria-label={english ? 'Send' : 'ارسال'}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#7200D8] transition-colors hover:bg-[#7200D8]/10 disabled:opacity-40"
        >
          <Send className="h-5 w-5" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
};

interface RoomChatScreenProps {
  english: boolean;
  token: string;
  room: RoomEntry;
  onBack: () => void;
}

export const RoomChatScreen: React.FC<RoomChatScreenProps> = ({
  english,
  token,
  room,
  onBack,
}) => {
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [members, setMembers] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const loadingRef = useRef(false);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  const refresh = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    setError('');
    try {
      const msgResult = await ApiClient.get(
        `room_messages.php?room_id=${room.id}`,
        token
      );
      if (msgResult.success) {
        const items = pickFirstArray(msgResult.body, ['messages', 'data']);
        setMessages(
          items.map((m) => ({
            id: asNumber(m.id),
            sender: asString(m.username, asString(m.sender_username, '')),
            body: asString(m.body, ''),
            time: asString(m.created_at, ''),
            mine: asBoolean(m.is_mine, false),
            messageType: asString(m.message_type, 'text'),
          }))
        );
      } else {
        setError(
          msgResult.message ||
            (english ? 'Could not load messages' : 'دریافت پیام‌ها ناموفق بود')
        );
      }

      const memberResult = await ApiClient.get(
        `room_members.php?room_id=${room.id}`,
        token
      );
      if (memberResult.success) {
        const memberItems = pickFirstArray(memberResult.body, ['members', 'data']);
        setMembers(
          memberItems
            .map((m) => asString(m.username, asString(m.name, '')))
            .filter((name) => name.trim().length > 0)
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : english
            ? 'Connection error'
            : 'خطا در اتصال'
      );
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [english, room.id, token]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const result = await ApiClient.post(
        'send_message.php',
        { conversation_id: room.id, body: text },
        token
      );
      if (result.success) {
        setDraft('');
        await refresh();
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : english
            ? 'Send failed'
            : 'ارسال ناموفق بود'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-full flex-col bg-[#F4F7FB]">
      <header className="flex items-center gap-2 border-b border-[#E6E0F0] bg-white px-3 py-2.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-2.5 py-2 text-sm font-semibold text-[#7200D8] hover:bg-[#7200D8]/10 whitespace-nowrap shrink-0"
        >
          {english ? (
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{english ? 'Back' : 'بازگشت'}</span>
        </button>
        <h2 className="min-w-0 flex-1 truncate text-lg font-bold text-[#190044]">
          {room.title}
        </h2>
        <button
          type="button"
          onClick={() => refresh()}
          disabled={loading}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#7200D8] hover:bg-[#7200D8]/10 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{english ? 'Refresh' : 'تازه‌سازی'}</span>
        </button>
      </header>

      {members.length > 0 && (
        <div className="border-b border-[#E9E4F2] bg-white/70 px-4 py-2 text-xs text-[#6E677D]">
          <span className="font-semibold text-[#241B35]">
            {english ? 'Members: ' : 'اعضا: '}
          </span>
          {members.join(', ')}
        </div>
      )}

      <div className="flex flex-1 flex-col overflow-y-auto px-3 py-3">
        {error && (
          <p role="alert" className="px-2 py-2 text-sm font-medium text-[#B3261E]">
            {error}
          </p>
        )}
        {loading && messages.length === 0 && (
          <div className="py-6 text-center text-sm font-medium text-[#7200D8]">
            {english ? 'Loading messages...' : 'در حال دریافت پیام‌ها...'}
          </div>
        )}
        <div className="space-y-2.5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex w-full flex-col ${
                msg.mine ? 'items-end' : 'items-start'
              }`}
            >
              <span className="mb-0.5 px-1 text-[11px] font-semibold text-[#7200D8]">
                {msg.sender}
              </span>
              <div
                className={`max-w-[82%] rounded-[14px] px-3.5 py-2.5 shadow-[0_1px_2px_rgba(25,0,68,0.06)] ${
                  msg.mine ? 'bg-[#E9D9FF]' : 'bg-white'
                }`}
              >
                <MessageBody
                  english={english}
                  body={msg.body}
                  messageType={msg.messageType}
                />
              </div>
              {msg.time && (
                <span className="mt-0.5 px-1 text-[10px] text-[#7A748A] tabular-nums">
                  {msg.time}
                </span>
              )}
            </div>
          ))}
          <div ref={listEndRef} />
        </div>
      </div>

      <form
        onSubmit={handleSend}
        className="flex items-center gap-2 border-t border-[#E6E0F0] bg-white px-2.5 py-2.5"
      >
        <MediaUploadButton
          english={english}
          token={token}
          conversationId={room.id}
          onUploaded={() => refresh()}
          onError={(msg) => setError(msg)}
        />
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={english ? 'Message' : 'پیام شما'}
          className="min-h-[44px] flex-1 rounded-[16px] border border-[#D4CCE2] bg-white px-3.5 py-2 text-sm text-[#190044] placeholder-[#9B93AD] focus:border-[#7200D8] focus:outline-none"
        />
        <button
          type="submit"
          disabled={!draft.trim() || sending}
          aria-label={english ? 'Send' : 'ارسال'}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#7200D8] hover:bg-[#7200D8]/10 disabled:opacity-40"
        >
          <Send className="h-5 w-5" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
};

interface GroupChatScreenProps {
  english: boolean;
  token: string;
  group: GroupEntry;
  onBack: () => void;
}

export const GroupChatScreen: React.FC<GroupChatScreenProps> = ({
  english,
  token,
  group,
  onBack,
}) => {
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [showMembersPanel, setShowMembersPanel] = useState(false);
  const [memberQuery, setMemberQuery] = useState('');
  const [memberResults, setMemberResults] = useState<Array<{ id: number; username: string }>>([]);
  const [searchingMembers, setSearchingMembers] = useState(false);
  const [memberActionBusy, setMemberActionBusy] = useState(false);
  const [memberMessage, setMemberMessage] = useState('');
  const loadingRef = useRef(false);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  const refresh = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    try {
      const result = await ApiClient.get(
        `group_messages.php?group_id=${group.id}`,
        token
      );
      if (result.success) {
        const items = pickFirstArray(result.body, ['messages', 'data']);
        setMessages(
          items.map((m) => ({
            id: asNumber(m.id),
            sender: asString(m.username, asString(m.sender_username, '')),
            body: asString(m.body, ''),
            time: asString(m.created_at, ''),
            mine: asBoolean(m.is_mine, false),
            messageType: asString(m.message_type, 'text'),
          }))
        );
        setError('');
      } else {
        setError(
          result.message ||
            (english ? 'Could not load messages' : 'دریافت پیام‌ها ناموفق بود')
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : english
            ? 'Connection error'
            : 'خطا در اتصال'
      );
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [english, group.id, token]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleFindMembers = async () => {
    const query = memberQuery.trim();
    if (query.length < 3) {
      setMemberMessage(
        english ? 'Enter at least 3 characters' : 'حداقل ۳ حرف وارد کن'
      );
      return;
    }
    setSearchingMembers(true);
    setMemberMessage('');
    try {
      const result = await ApiClient.get(
        `search_users.php?username=${encodeURIComponent(query)}`,
        token
      );
      if (result.success) {
        const arr = pickFirstArray(result.body, ['users', 'results', 'data']);
        const found = arr
          .map((u) => ({
            id: asNumber(u.id, asNumber(u.user_id)),
            username: asString(u.username, asString(u.name, '')),
          }))
          .filter((u) => u.id > 0 && u.username.trim().length > 0);
        setMemberResults(found);
        if (found.length === 0) {
          setMemberMessage(english ? 'No users found' : 'کاربری پیدا نشد');
        }
      } else {
        setMemberMessage(result.message);
      }
    } catch (err) {
      setMemberMessage(
        err instanceof Error
          ? err.message
          : english
            ? 'Search failed'
            : 'جست‌وجو ناموفق بود'
      );
    } finally {
      setSearchingMembers(false);
    }
  };

  const handleMemberAction = async (userId: number, action: 'add' | 'remove') => {
    setMemberActionBusy(true);
    try {
      const endpoint =
        action === 'add' ? 'add_group_member.php' : 'remove_group_member.php';
      const result = await ApiClient.post(
        endpoint,
        { group_id: group.id, user_id: userId },
        token
      );
      const fallback =
        action === 'add'
          ? result.success
            ? english
              ? 'Member added'
              : 'عضو اضافه شد'
            : english
              ? 'Could not add member'
              : 'افزودن عضو ناموفق بود'
          : result.success
            ? english
              ? 'Member removed'
              : 'عضو حذف شد'
            : english
              ? 'Could not remove member'
              : 'حذف عضو ناموفق بود';
      setMemberMessage(result.message || fallback);
    } catch (err) {
      setMemberMessage(
        err instanceof Error
          ? err.message
          : english
            ? 'Action failed'
            : 'عملیات ناموفق بود'
      );
    } finally {
      setMemberActionBusy(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      const result = await ApiClient.post(
        'send_group_message.php',
        { group_id: group.id, body },
        token
      );
      if (result.success) {
        setDraft('');
        await refresh();
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : english
            ? 'Send failed'
            : 'ارسال ناموفق بود'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-full flex-col bg-[#F4F7FB]">
      <header className="flex items-center gap-2 border-b border-[#E6E0F0] bg-white px-3 py-2.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-2.5 py-2 text-sm font-semibold text-[#7200D8] hover:bg-[#7200D8]/10 whitespace-nowrap shrink-0"
        >
          {english ? (
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{english ? 'Back' : 'بازگشت'}</span>
        </button>
        <h2 className="min-w-0 flex-1 truncate text-lg font-bold text-[#190044]">
          {group.title}
        </h2>
        <button
          type="button"
          onClick={() => setShowMembersPanel((prev) => !prev)}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#190044] hover:bg-[#EDE7F7] whitespace-nowrap shrink-0"
        >
          <Users className="h-4 w-4 text-[#7200D8]" aria-hidden="true" />
          <span>{english ? 'Members' : 'اعضا'}</span>
        </button>
        <button
          type="button"
          onClick={() => refresh()}
          disabled={loading}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#7200D8] hover:bg-[#7200D8]/10 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{english ? 'Refresh' : 'تازه‌سازی'}</span>
        </button>
      </header>

      {showMembersPanel && (
        <div className="border-b border-[#E6E0F0] bg-white p-3.5">
          <h3 className="text-sm font-bold text-[#190044]">
            {english ? 'Group member management' : 'مدیریت اعضای گروه'}
          </h3>
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={memberQuery}
              onChange={(e) => setMemberQuery(e.target.value)}
              placeholder={english ? 'Search username' : 'جست‌وجوی نام کاربری'}
              className="min-h-[42px] flex-1 rounded-xl border border-[#D4CCE2] px-3 py-1.5 text-sm text-[#190044] focus:border-[#7200D8] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleFindMembers}
              disabled={searchingMembers}
              className="min-h-[42px] rounded-xl bg-[#7200D8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5E00B3] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {searchingMembers
                ? english
                  ? 'Searching...'
                  : 'در حال جست‌وجو...'
                : english
                  ? 'Find users'
                  : 'جست‌وجوی کاربران'}
            </button>
          </div>
          {memberResults.length > 0 && (
            <div className="mt-2.5 divide-y divide-[#F0ECF8] rounded-xl border border-[#ECE7F4]">
              {memberResults.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between px-3 py-2"
                >
                  <span className="text-sm font-medium text-[#190044]">
                    {user.username}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={memberActionBusy}
                      onClick={() => handleMemberAction(user.id, 'add')}
                      className="min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-semibold text-[#7200D8] hover:bg-[#7200D8]/10 disabled:opacity-50"
                    >
                      {english ? 'Add' : 'افزودن'}
                    </button>
                    <button
                      type="button"
                      disabled={memberActionBusy}
                      onClick={() => handleMemberAction(user.id, 'remove')}
                      className="min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-semibold text-[#B3261E] hover:bg-[#B3261E]/10 disabled:opacity-50"
                    >
                      {english ? 'Remove' : 'حذف'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          {memberMessage && (
            <p className="mt-2 text-xs font-medium text-[#16803C]">
              {memberMessage}
            </p>
          )}
          <p className="mt-1.5 text-[11px] text-[#6E677D]">
            {english
              ? 'Only the group owner can change membership.'
              : 'فقط سازنده گروه اجازه تغییر اعضا را دارد.'}
          </p>
        </div>
      )}

      <div className="flex flex-1 flex-col overflow-y-auto px-3 py-3">
        {error && (
          <p role="alert" className="px-2 py-2 text-sm font-medium text-[#B3261E]">
            {error}
          </p>
        )}
        <div className="space-y-2.5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex w-full flex-col ${
                msg.mine ? 'items-end' : 'items-start'
              }`}
            >
              <span className="mb-0.5 px-1 text-[11px] font-semibold text-[#7200D8]">
                {msg.sender}
              </span>
              <div
                className={`max-w-[82%] rounded-[14px] px-3.5 py-2.5 shadow-[0_1px_2px_rgba(25,0,68,0.06)] ${
                  msg.mine ? 'bg-[#E9D9FF]' : 'bg-white'
                }`}
              >
                <MessageBody
                  english={english}
                  body={msg.body}
                  messageType={msg.messageType}
                />
              </div>
              {msg.time && (
                <span className="mt-0.5 px-1 text-[10px] text-[#7A748A] tabular-nums">
                  {msg.time}
                </span>
              )}
            </div>
          ))}
          <div ref={listEndRef} />
        </div>
      </div>

      <form
        onSubmit={handleSend}
        className="flex items-center gap-2 border-t border-[#E6E0F0] bg-white px-2.5 py-2.5"
      >
        <MediaUploadButton
          english={english}
          token={token}
          conversationId={group.id}
          onUploaded={() => refresh()}
          onError={(msg) => setError(msg)}
        />
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={english ? 'Message' : 'پیام شما'}
          className="min-h-[44px] flex-1 rounded-[16px] border border-[#D4CCE2] bg-white px-3.5 py-2 text-sm text-[#190044] placeholder-[#9B93AD] focus:border-[#7200D8] focus:outline-none"
        />
        <button
          type="submit"
          disabled={!draft.trim() || sending}
          aria-label={english ? 'Send' : 'ارسال'}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#7200D8] hover:bg-[#7200D8]/10 disabled:opacity-40"
        >
          <Send className="h-5 w-5" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
};
