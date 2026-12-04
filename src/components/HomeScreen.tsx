import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  MessageCircle,
  Users,
  MessagesSquare,
  UsersRound,
  Search,
  RefreshCw,
  Plus,
} from 'lucide-react';
import {
  ApiClient,
  asNumber,
  asString,
  pickFirstArray,
} from '../lib/apiClient';
import { ProfileStore } from '../lib/sessionStore';
import type { ChatPreview, GroupEntry, HomeTab, RoomEntry } from '../types';
import {
  ChatScreen,
  EmptyState,
  GroupChatScreen,
  RoomChatScreen,
} from './ChatViews';
import { ProfileAvatar, ProfileScreen } from './ProfileView';
import { FriendsScreen, GroupsScreen, RoomsScreen } from './TabViews';

interface HomeScreenProps {
  english: boolean;
  onToggleLanguage: () => void;
  token: string;
  onLogout: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  english,
  onToggleLanguage,
  token,
  onLogout,
}) => {
  const [selectedTab, setSelectedTab] = useState<HomeTab>('chats');
  const [chats, setChats] = useState<ChatPreview[]>([]);
  const [isLoadingChats, setIsLoadingChats] = useState(false);
  const [chatError, setChatError] = useState('');
  const [searchText, setSearchText] = useState('');
  const [selectedChat, setSelectedChat] = useState<ChatPreview | null>(null);
  const [selectedRoom, setSelectedRoom] = useState<RoomEntry | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<GroupEntry | null>(null);
  const [profilePhoto, setProfilePhoto] = useState<string | null>(() =>
    ProfileStore.getPhotoUri()
  );
  const [profileName, setProfileName] = useState<string>(() =>
    ProfileStore.getDisplayName()
  );

  const loadingChatsRef = useRef(false);

  const loadChats = useCallback(async () => {
    if (loadingChatsRef.current) return;
    loadingChatsRef.current = true;
    setIsLoadingChats(true);
    setChatError('');
    try {
      const result = await ApiClient.get('my_chats.php', token);
      if (result.success) {
        const items = pickFirstArray(result.body, [
          'chats',
          'conversations',
          'data',
        ]);
        const parsed: ChatPreview[] = items.map((item) => ({
          conversationId: asNumber(
            item.conversation_id,
            asNumber(item.id)
          ),
          title: asString(
            item.other_username,
            asString(
              item.username,
              asString(
                item.title,
                english ? 'Conversation' : 'گفتگو'
              )
            )
          ),
          preview: asString(
            item.last_message,
            asString(
              item.last_message_body,
              english ? 'No messages yet' : 'هنوز پیامی وجود ندارد'
            )
          ),
          time: asString(
            item.last_message_time,
            asString(item.created_at, '')
          ),
        }));
        setChats(parsed);
      } else {
        setChatError(
          result.message ||
            (english
              ? 'Could not load conversations'
              : 'دریافت گفتگوها ناموفق بود')
        );
      }
    } catch (err) {
      setChatError(
        err instanceof Error
          ? err.message
          : english
            ? 'Connection error'
            : 'خطا در اتصال به سرور'
      );
    } finally {
      loadingChatsRef.current = false;
      setIsLoadingChats(false);
    }
  }, [english, token]);

  useEffect(() => {
    loadChats();
  }, [loadChats]);

  const filteredChats = chats.filter((chat) => {
    const q = searchText.trim().toLowerCase();
    if (!q) return true;
    return (
      chat.title.toLowerCase().includes(q) ||
      chat.preview.toLowerCase().includes(q)
    );
  });

  const hasDetailOpen =
    selectedChat !== null ||
    selectedRoom !== null ||
    selectedGroup !== null ||
    selectedTab === 'profile';

  const selectTab = (tab: HomeTab) => {
    setSelectedTab(tab);
    if (tab !== 'profile') {
      setSelectedChat(null);
      setSelectedRoom(null);
      setSelectedGroup(null);
    }
  };

  const navItems: Array<{
    id: HomeTab;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'chats',
      label: english ? 'Chats' : 'گفتگوها',
      icon: <MessageCircle className="h-5 w-5" aria-hidden="true" />,
    },
    {
      id: 'friends',
      label: english ? 'Friends' : 'دوستان',
      icon: <Users className="h-5 w-5" aria-hidden="true" />,
    },
    {
      id: 'rooms',
      label: english ? 'Rooms' : 'اتاق‌ها',
      icon: <MessagesSquare className="h-5 w-5" aria-hidden="true" />,
    },
    {
      id: 'groups',
      label: english ? 'Groups' : 'گروه‌ها',
      icon: <UsersRound className="h-5 w-5" aria-hidden="true" />,
    },
  ];

  const renderDetailPane = () => {
    if (selectedChat) {
      return (
        <ChatScreen
          english={english}
          token={token}
          chat={selectedChat}
          onBack={() => {
            setSelectedChat(null);
            loadChats();
          }}
        />
      );
    }
    if (selectedRoom) {
      return (
        <RoomChatScreen
          english={english}
          token={token}
          room={selectedRoom}
          onBack={() => setSelectedRoom(null)}
        />
      );
    }
    if (selectedGroup) {
      return (
        <GroupChatScreen
          english={english}
          token={token}
          group={selectedGroup}
          onBack={() => setSelectedGroup(null)}
        />
      );
    }
    if (selectedTab === 'profile') {
      return (
        <ProfileScreen
          english={english}
          displayName={profileName}
          onDisplayNameChange={setProfileName}
          photoUri={profilePhoto}
          onPhotoSelected={(dataUrl) => {
            setProfilePhoto(dataUrl);
            ProfileStore.savePhotoUri(dataUrl);
          }}
          onSave={() => ProfileStore.saveDisplayName(profileName)}
          onBack={() => setSelectedTab('chats')}
          onLogout={onLogout}
        />
      );
    }

    return (
      <div className="hidden h-full flex-col items-center justify-center bg-[#F4F7FB] p-8 text-center md:flex">
        <div
          className="flex h-20 w-20 items-center justify-center rounded-full shadow-lg"
          style={{
            background: 'linear-gradient(135deg, #8D2BFF 0%, #3D00A8 100%)',
          }}
          aria-hidden="true"
        >
          <span className="text-3xl font-black text-white">Y!</span>
        </div>
        <h2 className="mt-4 text-xl font-bold text-[#190044]">Yahoo bandar</h2>
        <p className="mt-1.5 max-w-sm text-sm text-[#6E677D]">
          {english
            ? 'Select a conversation, room, or group to start messaging.'
            : 'برای شروع گفتگو، یک پیام، اتاق یا گروه را انتخاب کن.'}
        </p>
      </div>
    );
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F7F5FB]">
      {/* Left Sidebar / Mobile Main List */}
      <aside
        className={`relative flex h-full w-full flex-col border-e border-[#E6E0F0] bg-[#F7F5FB] md:w-[390px] lg:w-[420px] shrink-0 ${
          hasDetailOpen ? 'hidden md:flex' : 'flex'
        }`}
      >
        {/* Top Header */}
        {selectedTab === 'chats' || selectedTab === 'profile' ? (
          <div
            className="shrink-0 px-5 pb-5 pt-4 text-white"
            style={{
              background: 'linear-gradient(135deg, #30204F 0%, #7254B8 100%)',
            }}
          >
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <h1 className="text-[23px] font-extrabold leading-tight text-white">
                  Yahoo bandar
                </h1>
                <p className="mt-0.5 text-xs text-[#E6DDF7]">
                  {english
                    ? 'Your space to connect'
                    : 'فضای گفتگو و ارتباط شما'}
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleLanguage}
                className="min-h-[40px] rounded-xl px-3 py-1.5 text-sm font-bold text-white transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                {english ? 'FA' : 'EN'}
              </button>
              <ProfileAvatar
                photoUri={profilePhoto}
                sizePx={44}
                onClick={() => setSelectedTab('profile')}
                ariaLabel={english ? 'My account' : 'حساب کاربری'}
              />
            </div>

            <h2 className="mt-5 text-[28px] font-extrabold leading-tight text-white">
              {english ? 'Messages' : 'پیام‌ها'}
            </h2>
            <p className="mt-0.5 text-xs text-[#E6DDF7] tabular-nums">
              {english
                ? `${chats.length} conversations`
                : `${chats.length} گفتگوی شما`}
            </p>
          </div>
        ) : (
          <div className="flex shrink-0 items-center gap-3 border-b border-[#E6E0F0] bg-white px-4 py-3.5">
            <h1 className="flex-1 text-[22px] font-extrabold text-[#241B35]">
              {selectedTab === 'friends'
                ? english
                  ? 'Friends'
                  : 'دوستان'
                : selectedTab === 'rooms'
                  ? english
                    ? 'Chat rooms'
                    : 'اتاق‌های گفتگو'
                  : english
                    ? 'Groups'
                    : 'گروه‌ها'}
            </h1>
            <button
              type="button"
              onClick={onToggleLanguage}
              className="min-h-[40px] rounded-xl px-2.5 py-1 text-xs font-bold text-[#6650A4] hover:bg-[#6650A4]/10 whitespace-nowrap shrink-0"
            >
              {english ? 'FA' : 'EN'}
            </button>
            <ProfileAvatar
              photoUri={profilePhoto}
              sizePx={40}
              onClick={() => setSelectedTab('profile')}
              ariaLabel={english ? 'My account' : 'حساب کاربری'}
            />
          </div>
        )}

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto pb-20 md:pb-4">
          {selectedTab === 'chats' || selectedTab === 'profile' ? (
            <div className="flex flex-col">
              <div className="px-4 pt-4">
                <div className="relative flex items-center">
                  <Search
                    className="pointer-events-none absolute start-3.5 h-4 w-4 text-[#6650A4]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder={
                      english
                        ? 'Search chats or messages'
                        : 'جست‌وجوی گفتگو یا پیام'
                    }
                    className="min-h-[46px] w-full rounded-[18px] border border-[#E7E1F0] bg-white pe-3.5 ps-10 text-sm text-[#241B35] placeholder-[#898397] focus:border-[#6650A4] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between px-5 pb-1.5 pt-3.5">
                <h3 className="text-[17px] font-bold text-[#241B35]">
                  {english ? 'Recent chats' : 'گفتگوهای اخیر'}
                </h3>
                <button
                  type="button"
                  onClick={() => loadChats()}
                  disabled={isLoadingChats}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-2.5 py-1 text-sm font-semibold text-[#6650A4] hover:bg-[#6650A4]/10 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${isLoadingChats ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{english ? 'Refresh' : 'تازه‌سازی'}</span>
                </button>
              </div>

              {isLoadingChats && chats.length === 0 && (
                <p className="py-6 text-center text-sm font-medium text-[#6650A4]">
                  {english
                    ? 'Loading conversations...'
                    : 'در حال دریافت گفتگوها...'}
                </p>
              )}

              {chatError && (
                <p
                  role="alert"
                  className="px-5 py-3 text-sm font-medium text-[#B3261E]"
                >
                  {chatError}
                </p>
              )}

              {!isLoadingChats && filteredChats.length === 0 && !chatError ? (
                <EmptyState
                  title={
                    searchText.trim()
                      ? english
                        ? 'No matching chats'
                        : 'گفتگویی پیدا نشد'
                      : english
                        ? 'No conversations yet'
                        : 'هنوز گفتگویی ندارید'
                  }
                  subtitle={
                    searchText.trim()
                      ? english
                        ? 'Try another search.'
                        : 'عبارت دیگری را جست‌وجو کن.'
                      : english
                        ? 'Use the + button to find people and start a chat.'
                        : 'با دکمه + دوستان را پیدا کن و گفتگو را شروع کن.'
                  }
                />
              ) : (
                <div className="space-y-2 px-3 pb-4">
                  {filteredChats.map((chat) => {
                    const isSelected =
                      selectedChat?.conversationId === chat.conversationId;
                    return (
                      <button
                        key={chat.conversationId}
                        type="button"
                        onClick={() => {
                          setSelectedRoom(null);
                          setSelectedGroup(null);
                          setSelectedChat(chat);
                        }}
                        className={`flex w-full items-center gap-3 rounded-[20px] px-3.5 py-3 text-start transition-colors ${
                          isSelected
                            ? 'bg-[#EDE7F7] shadow-sm'
                            : 'bg-white shadow-[0_1px_3px_rgba(36,27,53,0.06)] hover:bg-[#FAF8FE]'
                        }`}
                      >
                        <div className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full bg-[#EDE7F7] text-[21px] font-extrabold text-[#6650A4]">
                          {chat.title.slice(0, 1).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[15px] font-bold text-[#241B35]">
                            {chat.title}
                          </p>
                          <p className="mt-1 truncate text-xs text-[#898397]">
                            {chat.preview}
                          </p>
                        </div>
                        {chat.time && (
                          <span className="shrink-0 text-[10px] text-[#A29BAF] tabular-nums">
                            {chat.time}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : selectedTab === 'friends' ? (
            <FriendsScreen english={english} token={token} />
          ) : selectedTab === 'rooms' ? (
            <RoomsScreen
              english={english}
              token={token}
              onOpenRoom={(room) => {
                setSelectedChat(null);
                setSelectedGroup(null);
                setSelectedRoom(room);
              }}
            />
          ) : (
            <GroupsScreen
              english={english}
              token={token}
              onOpenGroup={(group) => {
                setSelectedChat(null);
                setSelectedRoom(null);
                setSelectedGroup(group);
              }}
            />
          )}
        </div>

        {/* Floating Action Button on Chats tab */}
        {selectedTab === 'chats' && (
          <button
            type="button"
            onClick={() => selectTab('friends')}
            aria-label={english ? 'Find a friend' : 'افزودن دوست'}
            className="fixed bottom-20 end-5 z-20 flex h-14 w-14 items-center justify-center rounded-[18px] bg-[#6650A4] text-white shadow-lg transition-transform hover:bg-[#543E91] active:scale-95 md:absolute md:bottom-20 md:end-4"
          >
            <Plus className="h-6 w-6" aria-hidden="true" />
          </button>
        )}

        {/* Bottom Navigation Bar */}
        <nav
          aria-label={english ? 'Primary navigation' : 'منوی اصلی'}
          className="fixed bottom-0 start-0 end-0 z-30 grid h-16 grid-cols-4 border-t border-[#E6E0F0] bg-white md:static md:shrink-0"
        >
          {navItems.map((item) => {
            const active = selectedTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                  active
                    ? 'text-[#6650A4] font-bold'
                    : 'text-[#898397] hover:text-[#241B35]'
                }`}
              >
                <div
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                    active ? 'bg-[#EDE7F7]' : ''
                  }`}
                >
                  {item.icon}
                </div>
                <span className="text-[11px] leading-none whitespace-nowrap shrink-0">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Conversation / Detail Pane */}
      <main
        className={`flex-1 flex-col overflow-hidden ${
          hasDetailOpen ? 'flex' : 'hidden md:flex'
        }`}
      >
        {renderDetailPane()}
      </main>
    </div>
  );
};
