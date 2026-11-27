"use client";

import { ReactNode, useRef } from "react";
import { AlertCircle, ImagePlus, Info, Lock, PenLine, Plus, RotateCcw, Video, X } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

export interface PlatformLimit {
  name: string;
  limit: number;
}

interface PostCardProps {
  author: { name: string; avatarUrl?: string | null; isPage?: boolean };
  subtitle?: { icon?: ReactNode; label: string };

  value: string;
  onChange: (value: string) => void;
  isModified: boolean;
  onReset: () => void;
  /** Mobile: the text is a preview that opens the full-screen editor. */
  compact: boolean;
  onExpand: () => void;

  /** Free plan: signature appended to the published post. */
  signature?: { text: string; notice: string };

  /** Character limits of the selected platforms. */
  limits: PlatformLimit[];

  /** Whether the plan allows adding media. Media that is already attached is
   *  always shown: it will be published, so it must be visible and removable. */
  canAttachMedia: boolean;
  onUpgradeMedia: () => void;
  /** Warns that attached media will not reach every selected network. */
  mediaNotice?: string;
  maxImages: number;
  imagePreviews: string[];
  video: File | null;
  videoPreview: string | null;
  videoDuration: number | null;
  onAddImages: (files: FileList | null) => void;
  onAddVideo: (files: FileList | null) => void;
  onRemoveImage: (index: number) => void;
  onRemoveVideo: () => void;
}

function formatFileSize(bytes: number, lang: string): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} ${lang === "fr" ? "Ko" : "KB"}`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} ${lang === "fr" ? "Mo" : "MB"}`;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
}

const toolClass =
  "inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-[#2A3040] dark:hover:text-white";

/**
 * Character counter. Shows the tightest limit among the selected platforms, and
 * every platform that is over its limit — so a disabled Publish button always
 * has a visible cause, whichever network it comes from.
 */
function Counter({ count, limits }: { count: number; limits: PlatformLimit[] }) {
  const over = limits.filter((l) => count > l.limit);
  if (over.length > 0) {
    return (
      <span className="flex flex-wrap justify-end gap-1">
        {over.map((l) => (
          <span key={l.name} className="rounded-full bg-error/10 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-error">
            {l.name} {count}/{l.limit}
          </span>
        ))}
      </span>
    );
  }
  const tightest = [...limits].sort((a, b) => a.limit - b.limit)[0];
  return (
    <span className="text-[11.5px] tabular-nums text-text-muted">
      {tightest ? `${count} / ${tightest.limit} · ${tightest.name}` : count}
    </span>
  );
}

/**
 * The post as it will be published: author, editable text and media. It is
 * the editor and the preview at once.
 */
export default function PostCard({
  author,
  subtitle,
  value,
  onChange,
  isModified,
  onReset,
  compact,
  onExpand,
  signature,
  limits,
  canAttachMedia,
  onUpgradeMedia,
  mediaNotice,
  maxImages,
  imagePreviews,
  video,
  videoPreview,
  videoDuration,
  onAddImages,
  onAddVideo,
  onRemoveImage,
  onRemoveVideo,
}: PostCardProps) {
  const { t, language } = useLanguage();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const isOver = limits.some((l) => value.length > l.limit);
  const imageCount = imagePreviews.length;

  return (
    <div
      className={`flex flex-1 flex-col overflow-clip rounded-2xl border bg-white shadow-[0_1px_2px_rgba(15,17,21,0.04),0_12px_32px_-20px_rgba(15,17,21,0.22)] transition-colors dark:bg-[#16191F] ${
        isOver
          ? "border-error/60"
          : "border-gray-200 focus-within:border-primary/60 dark:border-dark-border"
      }`}
    >
      {/* Identity */}
      <div className="flex shrink-0 items-center gap-3 px-4 pb-2 pt-3 md:pb-3 md:pt-4">
        {author.avatarUrl ? (
          <img src={author.avatarUrl} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
        ) : (
          <span
            aria-hidden
            className={`flex h-10 w-10 shrink-0 items-center justify-center bg-gradient-to-br from-warm-orange to-warm-coral text-[13px] font-semibold text-white/100 ${
              author.isPage ? "rounded-xl" : "rounded-full"
            }`}
          >
            {initials(author.name)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">{author.name}</p>
          {subtitle && (
            <p className="mt-0.5 flex items-center gap-1 text-xs text-text-muted">
              {subtitle.icon}
              <span className="truncate">{subtitle.label}</span>
            </p>
          )}
        </div>
        {isModified && (
          <button
            type="button"
            onClick={onReset}
            title={t.publish.modified}
            className="no-min-size inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
          >
            <RotateCcw aria-hidden className="h-3.5 w-3.5" />
            {t.publish.reset}
          </button>
        )}
      </div>

      {/* Text */}
      {compact ? (
        <button type="button" onClick={onExpand} className="block w-full shrink-0 px-4 pb-2.5 text-left">
          {/* Blank lines are collapsed so the three preview lines carry text */}
          <span className={`${signature ? "line-clamp-2" : "line-clamp-3"} whitespace-pre-wrap text-[14.5px] leading-normal text-gray-800 dark:text-gray-100`}>
            {value.replace(/\n\s*\n/g, "\n") || <span className="text-gray-400">{t.ui.writeContentPlaceholder}</span>}
          </span>
          <span className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary">
            <PenLine aria-hidden className="h-3.5 w-3.5" />
            {t.publish.tapToEdit}
          </span>
        </button>
      ) : (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={t.publish.postContent}
          aria-invalid={isOver || undefined}
          placeholder={t.ui.writeContentPlaceholder}
          className="posty-composer-editor min-h-[120px] w-full flex-1 resize-none border-0 px-4 pb-3 text-[14.5px] leading-[1.65] focus:outline-none"
        />
      )}

      {signature && (
        <div className="mx-4 mb-3 mt-1 shrink-0 rounded-xl border border-dashed border-primary/30 bg-primary/5 px-3 py-2">
          <p className="mb-1 hidden text-xs font-medium text-gray-700 md:block dark:text-gray-200">{signature.text}</p>
          <p className="flex items-start gap-1.5 text-[11px] leading-snug text-text-muted">
            <Info aria-hidden className="mt-px h-3 w-3 shrink-0" />
            {signature.notice}
          </p>
        </div>
      )}

      {/* Attached images */}
      {imageCount > 0 && (
        <div className="flex shrink-0 gap-2 overflow-x-auto px-4 pb-3 pt-1" data-scrollable>
          {imagePreviews.map((preview, idx) => (
            <div key={preview} className="relative h-16 w-16 shrink-0">
              <img
                src={preview}
                alt={`Image ${idx + 1}`}
                className="h-full w-full rounded-xl border border-gray-200 object-cover dark:border-dark-border"
              />
              <button
                type="button"
                onClick={() => onRemoveImage(idx)}
                className="no-min-size absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/65 text-white/100"
                aria-label={`${t.publish.removeImage} ${idx + 1}`}
              >
                <X aria-hidden className="h-3 w-3" />
              </button>
            </div>
          ))}
          {canAttachMedia && imageCount < maxImages && (
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-dashed border-gray-300 text-text-muted transition-colors hover:border-primary hover:text-primary dark:border-dark-border"
              aria-label={t.publish.addImage}
            >
              <Plus aria-hidden className="h-5 w-5" />
            </button>
          )}
        </div>
      )}

      {/* Attached video */}
      {video && videoPreview && (
        <div className="mx-4 mb-3 flex shrink-0 items-center gap-3 rounded-xl border border-gray-200 p-2 dark:border-dark-border">
          <video src={videoPreview} className="h-14 w-20 shrink-0 rounded-lg bg-black object-cover" preload="metadata" muted playsInline />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-gray-900 dark:text-white">{video.name}</p>
            <p className="text-[11.5px] text-text-muted">
              {formatFileSize(video.size, language)}
              {videoDuration !== null && ` · ${formatDuration(videoDuration)}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onRemoveVideo}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-error/10 hover:text-error"
            aria-label={t.publish.removeVideo}
          >
            <X aria-hidden className="h-4 w-4" />
          </button>
        </div>
      )}

      {mediaNotice && (
        <p
          role="status"
          className="mx-4 mb-3 flex shrink-0 items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 px-3 py-2 text-xs font-medium leading-snug text-amber-800 dark:text-amber-300"
        >
          <AlertCircle aria-hidden className="mt-px h-3.5 w-3.5 shrink-0" />
          {mediaNotice}
        </p>
      )}

      {/* Toolbar */}
      <div className="flex shrink-0 items-center gap-1 border-t border-gray-100 px-2 py-1.5 dark:border-dark-border">
        {canAttachMedia ? (
          <>
            {!video && imageCount < maxImages && (
              <button type="button" onClick={() => imageInputRef.current?.click()} className={toolClass} aria-label={t.publish.addImages}>
                <ImagePlus aria-hidden className="h-4 w-4 text-primary" />
                {t.publish.images}
              </button>
            )}
            {!video && imageCount === 0 && (
              <button type="button" onClick={() => videoInputRef.current?.click()} className={toolClass} aria-label={t.publish.addVideo}>
                <Video aria-hidden className="h-4 w-4 text-primary" />
                {t.publish.video}
              </button>
            )}
            {imageCount > 0 && (
              <span className="px-2 text-[11.5px] tabular-nums text-text-muted">
                {imageCount}/{maxImages}
              </span>
            )}
          </>
        ) : (
          <button type="button" onClick={onUpgradeMedia} title={t.publish.mediaMaxOnly} className={toolClass}>
            <Lock aria-hidden className="h-3.5 w-3.5 text-text-muted" />
            {t.publish.imagesVideos}
            <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-primary">
              Max
            </span>
          </button>
        )}
        <span className="ml-auto pl-2 pr-2 text-right">
          <Counter count={value.length} limits={limits} />
        </span>
      </div>

      {canAttachMedia && (
        <>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            multiple
            className="hidden"
            onChange={(e) => { onAddImages(e.target.files); e.target.value = ""; }}
          />
          <input
            ref={videoInputRef}
            type="file"
            accept="video/mp4,video/quicktime,video/webm"
            className="hidden"
            onChange={(e) => { onAddVideo(e.target.files); e.target.value = ""; }}
          />
        </>
      )}
    </div>
  );
}
