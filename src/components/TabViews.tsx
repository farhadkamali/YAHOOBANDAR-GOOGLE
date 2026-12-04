import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  ApiClient,
  asBoolean,
  asNumber,
  asString,
  pickFirstArray,
} from '../lib/apiClient';
import type {
  FriendEntry,
  FriendRequestEntry,
  GroupEntry,
  JsonObject,
  RoomEntry,
} from '../types';
import { EmptyState } from './ChatViews';

function parseUsers(body: JsonObject, keys: string[]): FriendEntry[] {
  const arr = pickFirstArray(body, keys);
  const result: FriendEntry[] = [];
  for (const item of arr) {
    const id = asNumber(item.id, asNumber(item.user_id));
    const username = asString(item.username, asString(item.name, ''));
    if (id > 0 && username.trim().length > 0) {
      result.push({ id, username });
    }
  }
  return result;
}

export const FriendsScreen: React.FC<{ english: boolean; token: string }> = ({
  english,
  token,
}) => {
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState<FriendEntry[]>([]);
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [requests, setRequests] = useState<FriendRequestEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const loadingRef = useRef(false);

  const refreshFriends = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    setError('');
    try {
      const [friendResult, requestResult] = await Promise.all([
        ApiClient.get('my_friends.php', token),
        ApiClient.get('friend_requests.php', token),
      ]);

      let nextErr = '';
      if (friendResult.success) {
        setFriends(parseUsers(friendResult.body, ['friends', 'users', 'data']));
      } else {
        nextErr = friendResult.message;
      }

      if (requestResult.success) {
        const arr = pickFirstArray(requestResult.body, [
          'requests',
          'friend_requests',
          'data',
        ]);
        const parsed: FriendRequestEntry[] = [];
        for (const item of arr) {
          const id = asNumber(item.id, asNumber(item.request_id));
          const username = asString(
            item.username,
            asString(item.requester_username, '')
          );
          if (id > 0) parsed.push({ id, username });
        }
        setRequests(parsed);
      } else if (!nextErr) {
        nextErr = requestResult.message;
      }
      if (nextErr) setError(nextErr);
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
  }, [english, token]);

  useEffect(() => {
    refreshFriends();
  }, [refreshFriends]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchText.trim();
    if (query.length < 3) {
      setError(english ? 'Enter at least 3 characters' : 'حداقل ۳ حرف وارد کن');
      return;
    }
    if (searching) return;
    setSearching(true);
    setError('');
    setMessage('');
    try {
      const result = await ApiClient.get(
        `search_users.php?username=${encodeURIComponent(query)}`,
        token
      );
      if (result.success) {
        const found = parseUsers(result.body, ['users', 'results', 'data']);
        setSearchResults(found);
        if (found.length === 0) {
          setMessage(english ? 'No users found' : 'کاربری پیدا نشد');
        }
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : english
            ? 'Search failed'
            : 'جست‌وجو ناموفق بود'
      );
    } finally {
      setSearching(false);
    }
  };

  const handleSendRequest = async (userId: number) => {
    try {
      const result = await ApiClient.post(
        'send_friend_request.php',
        { user_id: userId },
        token
      );
      setMessage(result.message);
      if (result.success) {
        setSearchResults((prev) => prev.filter((u) => u.id !== userId));
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : english
            ? 'Request failed'
            : 'ارسال درخواست ناموفق بود'
      );
    }
  };

  const handleRespondRequest = async (
    requestId: number,
    action: 'accept' | 'reject'
  ) => {
    try {
      const result = await ApiClient.post(
        'respond_friend_request.php',
        { request_id: requestId, action },
        token
      );
      setMessage(result.message);
      if (result.success) {
        if (action === 'accept') {
          await refreshFriends();
        } else {
          setRequests((prev) => prev.filter((r) => r.id !== requestId));
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : english
            ? 'Action failed'
            : 'عملیات ناموفق بود'
      );
    }
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-[#190044]">
          {english ? 'Friends' : 'دوستان'}
        </h2>
        <button
          type="button"
          onClick={() => refreshFriends()}
          disabled={loading}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold text-[#7200D8] hover:bg-[#7200D8]/10 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{english ? 'Refresh' : 'تازه‌سازی'}</span>
        </button>
      </div>

      <form onSubmit={handleSearch} className="space-y-2">
        <input
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder={
            english ? 'Search by username' : 'جست‌وجو با نام کاربری'
          }
          className="min-h-[46px] w-full rounded-[14px] border border-[#D4CCE2] bg-white px-3.5 py-2 text-sm text-[#190044] placeholder-[#9B93AD] focus:border-[#7200D8] focus:outline-none"
        />
        <button
          type="submit"
          disabled={searching}
          className="min-h-[44px] w-full rounded-[14px] bg-[#7200D8] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#5E00B3] disabled:opacity-60"
        >
          {searching
            ? english
              ? 'Searching...'
              : 'در حال جست‌وجو...'
            : english
              ? 'Search users'
              : 'جست‌وجوی کاربران'}
        </button>
      </form>

      {error && (
        <p role="alert" className="text-sm font-medium text-[#B3261E]">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm font-medium text-[#16803C]">
          {message}
        </p>
      )}

      {searchResults.length > 0 && (
        <section className="space-y-2 pt-2">
          <h3 className="text-sm font-bold text-[#190044]">
            {english ? 'Search results' : 'نتایج جست‌وجو'}
          </h3>
          {searchResults.map((user) => (
            <div
              key={`search_${user.id}`}
              className="flex items-center justify-between rounded-[14px] bg-white px-3.5 py-2.5 shadow-[0_1px_3px_rgba(36,27,53,0.06)]"
            >
              <span className="font-semibold text-[#190044]">
                {user.username}
              </span>
              <button
                type="button"
                onClick={() => handleSendRequest(user.id)}
                className="min-h-[40px] rounded-xl px-3 py-1.5 text-sm font-semibold text-[#7200D8] hover:bg-[#7200D8]/10"
              >
                {english ? 'Add' : 'افزودن'}
              </button>
            </div>
          ))}
        </section>
      )}

      <section className="space-y-2 pt-2">
        <h3 className="text-sm font-bold text-[#190044]">
          {english ? 'Incoming requests' : 'درخواست‌های دریافتی'}
        </h3>
        {requests.length === 0 ? (
          <p className="text-sm text-[#6E677D]">
            {english
              ? 'No pending requests'
              : 'درخواست در انتظاری وجود ندارد'}
          </p>
        ) : (
          requests.map((req) => (
            <div
              key={`request_${req.id}`}
              className="flex items-center justify-between rounded-[14px] bg-white px-3.5 py-2.5 shadow-[0_1px_3px_rgba(36,27,53,0.06)]"
            >
              <span className="font-medium text-[#190044]">
                {req.username || (english ? 'User' : 'کاربر')}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleRespondRequest(req.id, 'accept')}
                  className="min-h-[40px] rounded-xl px-3 py-1.5 text-sm font-semibold text-[#16803C] hover:bg-[#16803C]/10"
                >
                  {english ? 'Accept' : 'تأیید'}
                </button>
                <button
                  type="button"
                  onClick={() => handleRespondRequest(req.id, 'reject')}
                  className="min-h-[40px] rounded-xl px-3 py-1.5 text-sm font-semibold text-[#B3261E] hover:bg-[#B3261E]/10"
                >
                  {english ? 'Reject' : 'رد'}
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      <section className="space-y-2 pt-2">
        <h3 className="text-sm font-bold text-[#190044]">
          {english ? 'My friends' : 'دوستان من'}
        </h3>
        {friends.length === 0 ? (
          <p className="text-sm text-[#6E677D]">
            {english
              ? 'Your friends list is empty'
              : 'هنوز دوستی اضافه نکرده‌ای'}
          </p>
        ) : (
          friends.map((friend) => (
            <div
              key={`friend_${friend.id}`}
              className="flex items-center justify-between rounded-[14px] bg-white px-3.5 py-3 shadow-[0_1px_3px_rgba(36,27,53,0.06)]"
            >
              <span className="font-medium text-[#190044]">
                {friend.username}
              </span>
              <span className="text-xs font-medium text-[#16803C]">
                {english ? 'Friend' : 'دوست'}
              </span>
            </div>
          ))
        )}
      </section>
    </div>
  );
};

export const RoomsScreen: React.FC<{
  english: boolean;
  token: string;
  onOpenRoom: (room: RoomEntry) => void;
}> = ({ english, token, onOpenRoom }) => {
  const [searchText, setSearchText] = useState('');
  const [rooms, setRooms] = useState<RoomEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createTitle, setCreateTitle] = useState('');
  const [createDescription, setCreateDescription] = useState('');
  const [createPublic, setCreatePublic] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [joinedIds, setJoinedIds] = useState<Set<number>>(() => new Set());
  const loadingRef = useRef(false);

  const loadRooms = useCallback(
    async (query: string) => {
      if (loadingRef.current) return;
      loadingRef.current = true;
      setLoading(true);
      setError('');
      try {
        const trimmed = query.trim();
        const suffix = trimmed ? `?search=${encodeURIComponent(trimmed)}` : '';
        const result = await ApiClient.get(`rooms.php${suffix}`, token);
        if (result.success) {
          const roots: JsonObject[] = [result.body];
          if (typeof result.body.data === 'object' && result.body.data !== null && !Array.isArray(result.body.data)) {
            roots.push(result.body.data as JsonObject);
          }
          if (typeof result.body.result === 'object' && result.body.result !== null && !Array.isArray(result.body.result)) {
            roots.push(result.body.result as JsonObject);
          }

          let items: JsonObject[] = [];
          for (const root of roots) {
            const candidate = pickFirstArray(root, [
              'rooms',
              'items',
              'results',
              'conversations',
              'data',
            ]);
            if (candidate.length > 0) {
              items = candidate;
              break;
            }
          }

          const parsed: RoomEntry[] = [];
          for (const item of items) {
            const id = asNumber(
              item.room_id,
              asNumber(
                item.id,
                asNumber(item.chat_room_id, asNumber(item.conversation_id))
              )
            );
            if (id <= 0) continue;
            const title =
              asString(
                item.title,
                asString(
                  item.room_title,
                  asString(item.room_name, asString(item.name, ''))
                )
              ).trim() || (english ? 'Chat room' : 'اتاق گفتگو');
            const isPublic = asBoolean(
              item.is_public !== undefined ? item.is_public : item.public,
              true
            );
            parsed.push({
              id,
              title,
              description: asString(
                item.description,
                asString(item.room_description, '')
              ),
              memberCount: asNumber(
                item.member_count,
                asNumber(item.members_count, asNumber(item.members, 0))
              ),
              isPublic,
            });
          }

          setRooms((prev) =>
            !trimmed && parsed.length === 0 && prev.length > 0 ? prev : parsed
          );
        } else {
          setError(
            result.message ||
              (english ? 'Could not load rooms' : 'دریافت اتاق‌ها ناموفق بود')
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
    },
    [english, token]
  );

  useEffect(() => {
    loadRooms('');
  }, [loadRooms]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (createTitle.trim().length < 3) {
      setError(
        english
          ? 'Room name must have at least 3 characters'
          : 'نام اتاق باید حداقل ۳ حرف باشد'
      );
      return;
    }
    try {
      const result = await ApiClient.post(
        'create_room.php',
        {
          title: createTitle.trim(),
          description: createDescription.trim(),
          is_public: createPublic ? 1 : 0,
        },
        token
      );
      if (result.success) {
        setMessage(
          result.message || (english ? 'Room created' : 'اتاق ساخته شد')
        );
        setCreateTitle('');
        setCreateDescription('');
        setCreating(false);
        await loadRooms('');
      } else {
        setError(
          result.message ||
            (english ? 'Could not create room' : 'ساخت اتاق ناموفق بود')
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
    }
  };

  const handleJoinRoom = async (room: RoomEntry) => {
    try {
      const result = await ApiClient.post(
        'join_room.php',
        { room_id: room.id },
        token
      );
      if (result.success) {
        setJoinedIds((prev) => new Set(prev).add(room.id));
        setMessage(
          result.message || (english ? 'Joined the room' : 'عضویت انجام شد')
        );
        onOpenRoom(room);
      } else {
        setError(
          result.message ||
            (english ? 'Could not join room' : 'عضویت ناموفق بود')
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
    }
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-[#190044]">
          {english ? 'Chat rooms' : 'اتاق‌های گفتگو'}
        </h2>
        <button
          type="button"
          onClick={() => loadRooms(searchText)}
          disabled={loading}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold text-[#7200D8] hover:bg-[#7200D8]/10 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{english ? 'Refresh' : 'تازه‌سازی'}</span>
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadRooms(searchText);
        }}
        className="flex items-center gap-2"
      >
        <input
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder={english ? 'Search rooms' : 'جست‌وجوی اتاق‌ها'}
          className="min-h-[44px] flex-1 rounded-[13px] border border-[#D4CCE2] bg-white px-3.5 py-2 text-sm text-[#190044] placeholder-[#9B93AD] focus:border-[#7200D8] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="min-h-[44px] rounded-xl px-3.5 py-2 text-sm font-semibold text-[#7200D8] hover:bg-[#7200D8]/10 whitespace-nowrap shrink-0"
        >
          {english ? 'Search' : 'جست‌وجو'}
        </button>
      </form>

      <button
        type="button"
        onClick={() => {
          setCreating((prev) => !prev);
          setError('');
          setMessage('');
        }}
        className="min-h-[44px] w-full rounded-[14px] bg-[#7200D8] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#5E00B3]"
      >
        {creating
          ? english
            ? 'Close form'
            : 'بستن فرم'
          : english
            ? 'Create a room'
            : 'ساخت اتاق جدید'}
      </button>

      {creating && (
        <form
          onSubmit={handleCreateRoom}
          className="space-y-2.5 rounded-[15px] bg-white p-3.5 shadow-[0_2px_8px_rgba(36,27,53,0.06)]"
        >
          <input
            type="text"
            value={createTitle}
            onChange={(e) => setCreateTitle(e.target.value)}
            placeholder={english ? 'Room name' : 'نام اتاق'}
            className="min-h-[44px] w-full rounded-xl border border-[#D4CCE2] px-3.5 py-2 text-sm text-[#190044] focus:border-[#7200D8] focus:outline-none"
          />
          <textarea
            rows={2}
            value={createDescription}
            onChange={(e) => setCreateDescription(e.target.value)}
            placeholder={
              english ? 'Description (optional)' : 'توضیحات (اختیاری)'
            }
            className="w-full rounded-xl border border-[#D4CCE2] px-3.5 py-2 text-sm text-[#190044] focus:border-[#7200D8] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCreatePublic((prev) => !prev)}
            className="min-h-[40px] rounded-xl px-2 py-1 text-start text-sm font-medium text-[#7200D8] hover:bg-[#7200D8]/10"
          >
            {createPublic
              ? english
                ? 'Visibility: Public (tap to make private)'
                : 'وضعیت: عمومی (برای خصوصی‌کردن بزن)'
              : english
                ? 'Visibility: Private (tap to make public)'
                : 'وضعیت: خصوصی (برای عمومی‌کردن بزن)'}
          </button>
          <button
            type="submit"
            className="min-h-[44px] w-full rounded-xl bg-[#7200D8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5E00B3]"
          >
            {english ? 'Create' : 'ساخت اتاق'}
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="text-sm font-medium text-[#B3261E]">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm font-medium text-[#16803C]">
          {message}
        </p>
      )}
      {loading && (
        <p className="py-2 text-center text-sm font-medium text-[#7200D8]">
          {english ? 'Loading rooms...' : 'در حال دریافت اتاق‌ها...'}
        </p>
      )}

      {!loading && rooms.length === 0 && !error ? (
        <EmptyState
          title={
            english ? 'No public rooms found' : 'اتاق عمومی‌ای پیدا نشد'
          }
          subtitle={
            english
              ? 'Create a room or try another search.'
              : 'یک اتاق بساز یا عبارت دیگری جست‌وجو کن.'
          }
        />
      ) : (
        <div className="space-y-2.5">
          {rooms.map((room) => (
            <div
              key={room.id}
              className="rounded-[15px] bg-white p-3.5 shadow-[0_1px_3px_rgba(36,27,53,0.06)]"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="truncate text-base font-bold text-[#190044]">
                  {room.title}
                </h3>
                <span
                  className={`text-xs font-medium shrink-0 ${
                    room.isPublic ? 'text-[#16803C]' : 'text-[#7200D8]'
                  }`}
                >
                  {room.isPublic
                    ? english
                      ? 'Public'
                      : 'عمومی'
                    : english
                      ? 'Private'
                      : 'خصوصی'}
                </span>
              </div>
              {room.description && (
                <p className="mt-1 text-[13px] text-[#6E677D]">
                  {room.description}
                </p>
              )}
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs text-[#6E677D] tabular-nums">
                  {english
                    ? `${room.memberCount} members`
                    : `${room.memberCount} عضو`}
                </span>
                {joinedIds.has(room.id) ? (
                  <button
                    type="button"
                    onClick={() => onOpenRoom(room)}
                    className="min-h-[40px] rounded-xl px-3 py-1.5 text-sm font-semibold text-[#7200D8] hover:bg-[#7200D8]/10"
                  >
                    {english ? 'Open room' : 'ورود به اتاق'}
                  </button>
                ) : room.isPublic ? (
                  <button
                    type="button"
                    onClick={() => handleJoinRoom(room)}
                    className="min-h-[40px] rounded-xl px-3 py-1.5 text-sm font-semibold text-[#7200D8] hover:bg-[#7200D8]/10"
                  >
                    {english ? 'Join' : 'عضویت'}
                  </button>
                ) : (
                  <span className="text-xs text-[#6E677D]">
                    {english ? 'Invitation only' : 'فقط با دعوت'}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const GroupsScreen: React.FC<{
  english: boolean;
  token: string;
  onOpenGroup: (group: GroupEntry) => void;
}> = ({ english, token, onOpenGroup }) => {
  const [groups, setGroups] = useState<GroupEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [searchResults, setSearchResults] = useState<
    Array<{ id: number; username: string }>
  >([]);
  const [selectedMemberIds, setSelectedMemberIds] = useState<Set<number>>(
    () => new Set()
  );
  const [searchingMembers, setSearchingMembers] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const loadingRef = useRef(false);

  const loadGroups = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    setError('');
    try {
      const result = await ApiClient.get('my_groups.php', token);
      if (result.success) {
        const arr = pickFirstArray(result.body, ['groups', 'data']);
        const parsed: GroupEntry[] = [];
        for (const item of arr) {
          const id = asNumber(
            item.group_id,
            asNumber(item.conversation_id, asNumber(item.id))
          );
          if (id > 0) {
            parsed.push({
              id,
              title: asString(item.title, english ? 'Group' : 'گروه'),
              owner: asString(item.owner_username, asString(item.owner, '')),
              memberCount: asNumber(item.member_count, 0),
            });
          }
        }
        setGroups(parsed);
      } else {
        setError(
          result.message ||
            (english ? 'Could not load groups' : 'دریافت گروه‌ها ناموفق بود')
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
  }, [english, token]);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  const handleSearchMembers = async () => {
    const q = memberSearch.trim();
    if (q.length < 3) {
      setError(english ? 'Enter at least 3 characters' : 'حداقل ۳ حرف وارد کن');
      return;
    }
    setSearchingMembers(true);
    try {
      const result = await ApiClient.get(
        `search_users.php?username=${encodeURIComponent(q)}`,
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
        setSearchResults(found);
        if (found.length === 0) {
          setMessage(english ? 'No users found' : 'کاربری پیدا نشد');
        }
      } else {
        setError(
          result.message || (english ? 'Search failed' : 'جست‌وجو ناموفق بود')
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
      setSearchingMembers(false);
    }
  };

  const toggleMember = (userId: number) => {
    setSelectedMemberIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      setError(
        english
          ? 'Group name must have at least 3 characters'
          : 'نام گروه باید حداقل ۳ حرف باشد'
      );
      return;
    }
    try {
      const result = await ApiClient.post(
        'create_group.php',
        {
          title: title.trim(),
          member_ids: Array.from(selectedMemberIds),
        },
        token
      );
      if (result.success) {
        setMessage(
          result.message || (english ? 'Group created' : 'گروه ساخته شد')
        );
        setTitle('');
        setMemberSearch('');
        setSearchResults([]);
        setSelectedMemberIds(new Set());
        setCreating(false);
        await loadGroups();
      } else {
        setError(
          result.message ||
            (english ? 'Could not create group' : 'ساخت گروه ناموفق بود')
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
    }
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-[#190044]">
          {english ? 'My groups' : 'گروه‌های من'}
        </h2>
        <button
          type="button"
          onClick={() => loadGroups()}
          disabled={loading}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold text-[#7200D8] hover:bg-[#7200D8]/10 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{english ? 'Refresh' : 'تازه‌سازی'}</span>
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          setCreating((prev) => !prev);
          setError('');
        }}
        className="min-h-[44px] w-full rounded-[14px] bg-[#7200D8] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#5E00B3]"
      >
        {creating
          ? english
            ? 'Close'
            : 'بستن'
          : english
            ? 'Create group'
            : 'ساخت گروه'}
      </button>

      {creating && (
        <form
          onSubmit={handleCreateGroup}
          className="space-y-2.5 rounded-[15px] bg-white p-3.5 shadow-[0_2px_8px_rgba(36,27,53,0.06)]"
        >
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={english ? 'Group name' : 'نام گروه'}
            className="min-h-[44px] w-full rounded-xl border border-[#D4CCE2] px-3.5 py-2 text-sm text-[#190044] focus:border-[#7200D8] focus:outline-none"
          />
          <input
            type="text"
            value={memberSearch}
            onChange={(e) => setMemberSearch(e.target.value)}
            placeholder={
              english
                ? 'Search members by username'
                : 'جست‌وجوی اعضا با نام کاربری'
            }
            className="min-h-[44px] w-full rounded-xl border border-[#D4CCE2] px-3.5 py-2 text-sm text-[#190044] focus:border-[#7200D8] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleSearchMembers}
            disabled={searchingMembers}
            className="min-h-[42px] w-full rounded-xl border border-[#7200D8] px-4 py-2 text-sm font-semibold text-[#7200D8] hover:bg-[#7200D8]/10 disabled:opacity-50"
          >
            {searchingMembers
              ? english
                ? 'Searching...'
                : 'در حال جست‌وجو...'
              : english
                ? 'Search users'
                : 'جست‌وجوی کاربران'}
          </button>

          {searchResults.length > 0 && (
            <div className="space-y-1 pt-1">
              <p className="text-xs font-semibold text-[#190044]">
                {english
                  ? 'Select members'
                  : 'اعضای موردنظر را انتخاب کن'}
              </p>
              {searchResults.map((user) => (
                <label
                  key={user.id}
                  className="flex min-h-[40px] cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1 hover:bg-[#F7F5FB]"
                >
                  <input
                    type="checkbox"
                    checked={selectedMemberIds.has(user.id)}
                    onChange={() => toggleMember(user.id)}
                    className="h-4 w-4 accent-[#7200D8]"
                  />
                  <span className="text-sm text-[#190044]">
                    {user.username}
                  </span>
                </label>
              ))}
            </div>
          )}

          <p className="text-xs text-[#6E677D] tabular-nums">
            {(english ? 'Selected: ' : 'انتخاب‌شده: ') +
              selectedMemberIds.size}
          </p>

          <button
            type="submit"
            className="min-h-[44px] w-full rounded-xl bg-[#7200D8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5E00B3]"
          >
            {english ? 'Create' : 'ایجاد گروه'}
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="text-sm font-medium text-[#B3261E]">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm font-medium text-[#16803C]">
          {message}
        </p>
      )}
      {loading && (
        <p className="py-2 text-center text-sm font-medium text-[#7200D8]">
          {english ? 'Loading groups...' : 'در حال دریافت گروه‌ها...'}
        </p>
      )}

      {!loading && groups.length === 0 && !error ? (
        <EmptyState
          title={english ? 'No groups yet' : 'هنوز گروهی نداری'}
          subtitle={
            english
              ? 'Create a group to start chatting.'
              : 'برای شروع گفتگو یک گروه بساز.'
          }
        />
      ) : (
        <div className="space-y-2.5">
          {groups.map((group) => (
            <button
              key={group.id}
              type="button"
              onClick={() => onOpenGroup(group)}
              className="flex w-full items-center justify-between rounded-[14px] bg-white p-3.5 text-start shadow-[0_1px_3px_rgba(36,27,53,0.06)] transition-colors hover:bg-[#FAF8FE]"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-[#190044]">
                  {group.title}
                </p>
                <p className="mt-0.5 text-xs text-[#6E677D] tabular-nums">
                  {(english ? 'Members: ' : 'اعضا: ') + group.memberCount}
                  {group.owner
                    ? ` · ${english ? 'Owner: ' : 'سازنده: '}${group.owner}`
                    : ''}
                </p>
              </div>
              <span className="ms-3 text-sm font-semibold text-[#7200D8] shrink-0">
                {english ? 'Open' : 'بازکردن'}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
