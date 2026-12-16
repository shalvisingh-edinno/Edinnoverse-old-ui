'use client';

import { useEffect, useState } from 'react';
import { useLmsNavLoader } from '@/components/LMS/LmsNavLoader';
import { tokenManager } from '@/lib/auth';
import { fetchLmsChapterById, fetchLmsChapterTopics, type LmsContentItem } from '@/lib/lms-api';
import { lmsRoutes } from '@/lib/lms-routes';

/**
 * Figma "DIY project gate" sidebar — chapter title, Course Material (the
 * chapter's topics with their media), then the DIY story and DIY build steps
 * and the project progress. Read-only: reuses the chapter + topics endpoints.
 */
export function DiyGateSidebar({
  chapterId,
  domainLabel,
  chapterNumber,
  buildUnlocked,
}: {
  chapterId: string;
  domainLabel: string;
  chapterNumber: number | null;
  buildUnlocked: boolean;
}) {
  const { navigate } = useLmsNavLoader();
  const [title, setTitle] = useState<string | null>(null);
  const [topics, setTopics] = useState<LmsContentItem[]>([]);
  const [open, setOpen] = useState(true);

  useEffect(() => {
    const token = tokenManager.getTokens().access_token ?? undefined;
    let cancelled = false;
    void Promise.allSettled([fetchLmsChapterById(chapterId, token), fetchLmsChapterTopics(chapterId, token)]).then(
      ([chapterResult, topicsResult]) => {
        if (cancelled) return;
        if (chapterResult.status === 'fulfilled') setTitle(chapterResult.value.chapter.title);
        if (topicsResult.status === 'fulfilled') setTopics(topicsResult.value.uiTopics);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [chapterId]);

  const mediaLabel = (topic: LmsContentItem) => {
    const parts: string[] = [];
    if (topic.hasVideo || topic.playbackUrl || topic.hlsUrl || topic.embedUrl) parts.push('Video');
    if (topic.hasEbook || topic.ebookUrl || topic.ebookId) parts.push('Ebook');
    return parts.join(' + ') || 'Topic';
  };

  return (
    <div className="diy-gate-sidebar flex h-full min-h-0 flex-col px-[18px] pb-6 pt-[30px]">
      <p className="text-[14px] leading-none text-[#64728B]">{domainLabel}</p>
      <h2 className="mt-7 text-[25px] font-bold leading-[32.5px] text-[#161A20]">{title ?? 'Chapter project'}</h2>

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="mt-7 flex w-full items-center justify-between px-1.5 text-left"
      >
        <span className="text-[16px] font-bold leading-none text-[#242933]">Course Material</span>
        <svg viewBox="0 0 12 12" className={`h-3 w-3 transition-transform ${open ? '' : 'rotate-180'}`} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
          <path d="M2.5 7.5 6 4l3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open ? (
        <div className="mt-4 flex min-h-0 flex-col gap-1 overflow-y-auto">
          {topics.map((topic, index) => (
            <button
              key={topic.id}
              type="button"
              onClick={() => navigate(lmsRoutes.video(chapterId, topic.id, 'TOPIC'), 'Opening lesson…')}
              className="flex items-center gap-3 rounded-xl px-1.5 py-2.5 text-left hover:bg-[#F5F7FB]"
            >
              <span className="diy-gate-topic-chip">
                {chapterNumber ?? ''}.{index + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold leading-[1.3] text-[#242933]">{topic.title}</span>
                <span className="mt-1 block text-[11px] leading-none text-[#66748C]">{mediaLabel(topic)}</span>
              </span>
            </button>
          ))}
        </div>
      ) : null}

      <div className="my-4 border-t border-[#E6EAF0]" />

      <div className="flex items-center gap-3 px-1.5 py-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E6F5EE] text-[13px] text-[#2E8B6B]" aria-hidden>
          ✦
        </span>
        <span className="min-w-0">
          <span className="block text-[14px] font-semibold leading-none text-[#242933]">DIY story</span>
          <span className="mt-1.5 block truncate text-[11px] leading-none text-[#66748C]">{domainLabel} project challenge</span>
        </span>
      </div>
      <div className="flex items-center gap-3 px-1.5 py-2">
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] ${
            buildUnlocked ? 'bg-[#E6F5EE] text-[#2E8B6B]' : 'bg-[#F2F4F8]'
          }`}
          aria-hidden
        >
          {buildUnlocked ? '✓' : '🔒'}
        </span>
        <span className="min-w-0">
          <span className="block text-[14px] font-semibold leading-none text-[#242933]">DIY build</span>
          <span className="mt-1.5 block text-[11px] leading-none text-[#66748C]">
            {buildUnlocked ? 'Ready to build' : 'Pass the field check first'}
          </span>
        </span>
      </div>

      <div className="mt-auto pt-6">
        <p className="text-[11px] leading-none text-[#617087]">
          Chapter {chapterNumber ?? ''} · {domainLabel} DIY project
        </p>
        <div className="mt-2 h-[5px] w-full overflow-hidden rounded-full bg-[#E8ECF2]">
          <div className="h-full rounded-full bg-[var(--fg-action,#429F86)]" style={{ width: buildUnlocked ? '100%' : '34%' }} />
        </div>
        <p className="mt-2 text-[10px] leading-none text-[#7A879D]">{buildUnlocked ? 'Project complete' : 'Field check'}</p>
      </div>
    </div>
  );
}
