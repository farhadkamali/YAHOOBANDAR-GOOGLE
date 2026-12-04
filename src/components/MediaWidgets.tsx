import React, { useRef, useState } from 'react';
import { Paperclip, FileText, Image as ImageIcon, Volume2 } from 'lucide-react';
import { ApiClient } from '../lib/apiClient';

interface MediaUploadButtonProps {
  english: boolean;
  token: string;
  conversationId: number;
  onUploaded: () => void;
  onError: (msg: string) => void;
}

export const MediaUploadButton: React.FC<MediaUploadButtonProps> = ({
  english,
  token,
  conversationId,
  onUploaded,
  onError,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || uploading) return;

    setUploading(true);
    try {
      const result = await ApiClient.uploadMedia(file, conversationId, token);
      if (result.success) {
        onUploaded();
      } else {
        onError(result.message);
      }
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : english
            ? 'Upload failed'
            : 'بارگذاری ناموفق بود'
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,audio/*,.pdf,.txt,.doc,.docx"
        className="hidden"
        onChange={handleFileChange}
      />
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#7200D8] transition-colors hover:bg-[#7200D8]/10 disabled:opacity-50 whitespace-nowrap shrink-0"
      >
        <Paperclip className="h-4 w-4" aria-hidden="true" />
        <span>
          {uploading ? '…' : english ? 'Attach' : 'پیوست'}
        </span>
      </button>
    </>
  );
};

interface MessageBodyProps {
  english: boolean;
  body: string;
  messageType: string;
}

export const MessageBody: React.FC<MessageBodyProps> = ({
  english,
  body,
  messageType,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const kind = messageType.toLowerCase();

  if (kind === 'image' || kind === 'voice' || kind === 'file') {
    const cleanPath = body.trim().replace(/^\/+/, '');
    const isSafePath =
      cleanPath.startsWith('uploads/chat/') && !cleanPath.includes('..');
    const url = isSafePath ? `/api/${cleanPath}` : '';

    if (!isSafePath) {
      return (
        <span className="text-sm font-medium text-[#7200D8]">
          {kind === 'image'
            ? english
              ? 'Image attachment'
              : 'تصویر پیوست'
            : kind === 'voice'
              ? english
                ? 'Audio attachment'
                : 'فایل صوتی'
              : english
                ? 'File attachment'
                : 'فایل پیوست'}
        </span>
      );
    }

    if (kind === 'image') {
      return (
        <div className="space-y-1.5">
          {!imgFailed && (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="block overflow-hidden rounded-xl"
            >
              <img
                src={url}
                alt={english ? 'Shared image' : 'تصویر ارسالی'}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="max-h-60 w-auto max-w-full rounded-xl object-cover"
              />
            </a>
          )}
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-semibold text-[#7200D8] hover:underline"
          >
            <ImageIcon className="h-4 w-4" aria-hidden="true" />
            <span>{english ? 'Open image' : 'نمایش تصویر'}</span>
          </a>
        </div>
      );
    }

    if (kind === 'voice') {
      return (
        <div className="space-y-1.5">
          <audio controls preload="none" src={url} className="max-w-full" />
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-semibold text-[#7200D8] hover:underline"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            <span>{english ? 'Play audio' : 'پخش صدا'}</span>
          </a>
        </div>
      );
    }

    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#7200D8] hover:underline"
      >
        <FileText className="h-4 w-4" aria-hidden="true" />
        <span>{english ? 'Open attachment' : 'باز کردن فایل پیوست'}</span>
      </a>
    );
  }

  return (
    <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-[#190044]">
      {body}
    </p>
  );
};
