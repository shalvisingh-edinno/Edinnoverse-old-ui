'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { useTheme } from '../ThemeProvider';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { DomainThemedShell } from '@/components/domain/DomainThemedShell';
import { LmsAppHeader } from '@/components/LMS/LmsAppHeader';
import { buildLmsCrumbs, lmsChapterCrumb, lmsHomeCrumb, lmsTopicCrumb } from '@/components/LMS/LmsBreadcrumbs';
import { 
  ChevronLeft, 
  ChevronRight, 
  BookOpen, 
  Search,
  Bookmark,
  Send,
  Download,
  Settings,
  Sun,
  Moon,
  Maximize,
  Minimize,
  Eye,
  EyeOff,
  ThumbsUp,
  FileText,
  RotateCcw,
  Volume2,
  VolumeX,
  Clock,
  X
} from '../icons';

import type { LmsContentItem } from '@/lib/lms-api';
import { ChapterTopicNavigator } from './ChapterTopicNavigator';
import { useComponentProgressReporter } from '@/hooks/useComponentProgressReporter';
import { useTrackResumeActivity } from '@/hooks/useTrackResumeActivity';
import type { ChapterProgressSectionCode } from '@/lib/lms-chapter-progress-api';

function readSectionCodeFromUrl(): ChapterProgressSectionCode {
  if (typeof window === 'undefined') return 'TOPIC';
  const section = new URLSearchParams(window.location.search).get('section');
  return section?.toUpperCase() === 'PROJECT' ? 'PROJECT' : 'TOPIC';
}

interface EbookScreenProps {
  topic: LmsContentItem;
  chapterId: string;
  onBack: () => void;
}

export const EbookScreen = ({ topic, chapterId, onBack }: EbookScreenProps) => {
  const [sectionCode] = useState<ChapterProgressSectionCode>(() => readSectionCodeFromUrl());
  const { reportProgress } = useComponentProgressReporter({
    chapterId,
    entityId: topic.id,
    sectionCode,
    componentCode: 'EBOOK',
    xpEntityId: topic.ebookId || topic.id,
    domainId: topic.progressDomainId ?? null,
  });
  useTrackResumeActivity(
    sectionCode === 'PROJECT'
      ? {
          activityType: 'project_ebook',
          chapterId,
          projectId: topic.id,
          ebookId: topic.ebookId,
        }
      : {
          activityType: 'topic_ebook',
          chapterId,
          topicId: topic.id,
          ebookId: topic.ebookId,
        },
  );

  const [currentPage, setCurrentPage] = useState(1);
  const [fontSize, setFontSize] = useState('text-base');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [bookmarked, setBookmarked] = useState(false);
  const [liked, setLiked] = useState(false);
  const [showTableOfContents, setShowTableOfContents] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isReadingMode, setIsReadingMode] = useState(false);
  const [highlightColor, setHighlightColor] = useState('yellow');
  const [textToSpeech, setTextToSpeech] = useState(false);
  const [chapterTopicsOpen, setChapterTopicsOpen] = useState(true);
  const { theme, toggleTheme } = useTheme();
  const { theme: domainTheme } = useDomainTheme();

  const totalPages = 10;
  const bookContent: Record<string, { title: string; content: string }> = {
    page1: {
      title: "Introduction to " + topic.title,
      content: `
        <p class="mb-4">Welcome to this comprehensive guide on ${topic.title}. This e-book is designed to provide you with a thorough understanding of the fundamental concepts and practical applications in the field of ${topic.domain}.</p>
        
        <h3 class="text-lg font-semibold mb-3">Chapter Overview</h3>
        <p class="mb-4">In this chapter, we will explore the core principles that govern ${topic.title.toLowerCase()}. You'll learn about the theoretical foundations, practical implementations, and real-world applications that make this topic essential for modern robotics and automation systems.</p>
        
        <h3 class="text-lg font-semibold mb-3">Learning Objectives</h3>
        <p class="mb-4">By the end of this chapter, you will be able to:</p>
        <ul class="list-disc list-inside mb-4 space-y-2">
          <li>Understand the fundamental concepts of ${topic.title.toLowerCase()}</li>
          <li>Identify practical applications in ${topic.domain}</li>
          <li>Apply best practices and industry standards</li>
          <li>Troubleshoot common issues and challenges</li>
        </ul>
        
        <h3 class="text-lg font-semibold mb-3">Prerequisites</h3>
        <p class="mb-4">Before diving into this chapter, ensure you have a basic understanding of robotics concepts and familiarity with electronic components.</p>
      `
    },
    page2: {
      title: "Core Concepts",
      content: `
        <p class="mb-4">Let's dive deeper into the core concepts of ${topic.title}. Understanding these fundamentals is crucial for mastering the practical applications.</p>
        
        <h3 class="text-lg font-semibold mb-3">Key Terminology</h3>
        <p class="mb-4">In this section, we'll cover the essential terminology you'll encounter when working with ${topic.title.toLowerCase()}.</p>
        
        <h3 class="text-lg font-semibold mb-3">Fundamental Principles</h3>
        <p class="mb-4">The basic principles that govern ${topic.title.toLowerCase()} operations include:</p>
        <ul class="list-disc list-inside mb-4 space-y-2">
          <li>Input and output relationships</li>
          <li>Signal processing fundamentals</li>
          <li>Data interpretation methods</li>
          <li>System integration approaches</li>
        </ul>
        <h4 class="text-md font-semibold mb-2">3. Decision Making</h4>
        <p class="mb-4">Based on processed data, systems must make decisions that align with their objectives. This involves evaluating multiple factors and selecting optimal courses of action.</p>
        
        <div class="bg-blue-50 border-l-4 border-blue-500 p-4 my-4">
          <p class="text-blue-800"><strong>Key Insight:</strong> The effectiveness of any system depends on how well these three components work together.</p>
        </div>
      `
    }
  };

  const getCurrentPageContent = () => {
    const pageKey = `page${currentPage}` as keyof typeof bookContent;
    return bookContent[pageKey] || bookContent.page1;
  };

  const pageContent = getCurrentPageContent();

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const toggleFontSize = () => {
    const sizes = ['text-sm', 'text-base', 'text-lg', 'text-xl'];
    const currentIndex = sizes.indexOf(fontSize);
    const nextIndex = (currentIndex + 1) % sizes.length;
    setFontSize(sizes[nextIndex]);
  };

  useEffect(() => {
    if (!topic.ebookUrl) return;
    void reportProgress(100);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onBack();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [topic.ebookUrl, onBack, reportProgress]);

  if (topic.ebookUrl) {
    return (
      <DomainThemedShell sceneVariant="detail">
        <div className="fixed inset-x-0 top-0 z-[100]">
          <LmsAppHeader
            breadcrumbs={buildLmsCrumbs(
              lmsHomeCrumb(),
              lmsChapterCrumb(chapterId),
              lmsTopicCrumb(chapterId, topic.id, 'ebook', topic.title),
            )}
            extraRightSlot={
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setChapterTopicsOpen((open) => !open)}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${domainTheme.accentBorder} ${domainTheme.accentSoft} ${domainTheme.headerText}`}
                >
                  {chapterTopicsOpen ? 'Hide topics' : 'Show topics'}
                </button>
                <a
                  href={topic.ebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${domainTheme.accentBorder} ${domainTheme.accentSoft} ${domainTheme.headerText}`}
                >
                  Open in tab
                </a>
              </div>
            }
          />
        </div>
        <main className="fixed inset-x-0 bottom-0 top-16 z-0 flex bg-[var(--navbar-bg,#0a0f1a)]">
          {chapterTopicsOpen && (
            <aside
              className={`h-full w-[min(18.5rem,85vw)] shrink-0 overflow-hidden border-r ${
                chapterTopicsOpen ? 'flex' : 'hidden'
              } absolute left-0 top-0 z-20 lg:relative lg:z-0`}
              style={{ borderColor: 'var(--color-border, rgba(255,255,255,0.12))' }}
            >
              <ChapterTopicNavigator
                layout="rail"
                chapterId={chapterId}
                currentTopicId={topic.id}
                currentMedia="ebook"
              />
            </aside>
          )}
          <iframe
            src={topic.ebookUrl}
            title={topic.title}
            className="h-full min-w-0 flex-1 border-0 bg-white"
            allowFullScreen
          />
        </main>
      </DomainThemedShell>
    );
  }

  return (
    <DomainThemedShell sceneVariant="detail">
      <LmsAppHeader
        breadcrumbs={buildLmsCrumbs(
          lmsHomeCrumb(),
          lmsChapterCrumb(chapterId),
          lmsTopicCrumb(chapterId, topic.id, 'ebook', topic.title),
        )}
        extraRightSlot={
          <div className="flex items-center gap-1 sm:gap-2">
            <button onClick={() => setShowTableOfContents(!showTableOfContents)} className={`rounded-full border p-2 transition-colors ${domainTheme.accentBorder} ${domainTheme.accentSoft} hover:bg-white/10`} title="Table of Contents">
              <FileText className={`h-4 w-4 ${domainTheme.accent}`} />
            </button>
            <button onClick={() => setBookmarked(!bookmarked)} className={`rounded-full border p-2 transition-colors ${domainTheme.accentBorder} ${domainTheme.accentSoft} hover:bg-white/10`} title="Bookmark">
              <Bookmark className={`h-4 w-4 ${bookmarked ? 'text-yellow-400' : domainTheme.accent}`} />
            </button>
          </div>
        }
      />

      {/* Table of Contents Sidebar */}
      {showTableOfContents && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-800 dark:text-white">Table of Contents</h3>
                <button
                  onClick={() => setShowTableOfContents(false)}
                  className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  <X className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                </button>
              </div>
              <div className="space-y-3">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => {
                      setCurrentPage(page);
                      setShowTableOfContents(false);
                    }}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      currentPage === page
                        ? 'bg-orange-100 dark:bg-orange-900 text-orange-700 dark:text-orange-300'
                        : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <div className="font-medium">Page {page}</div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      {bookContent[`page${page}`]?.title || 'Content'}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Settings Panel */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-800 dark:text-white">Reading Settings</h3>
                <button
                  onClick={() => setShowSettings(false)}
                  className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  <X className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                </button>
              </div>
              
              <div className="space-y-6">
                {/* Font Size */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                    Font Size
                  </label>
                  <div className="flex space-x-2">
                    {['text-sm', 'text-base', 'text-lg', 'text-xl'].map((size) => (
                      <button
                        key={size}
                        onClick={() => setFontSize(size)}
                        className={`flex-1 py-2 px-3 rounded-lg border transition-colors ${
                          fontSize === size
                            ? 'bg-orange-500 text-white border-orange-500'
                            : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:border-orange-300'
                        }`}
                      >
                        {size === 'text-sm' ? 'Small' : size === 'text-base' ? 'Medium' : size === 'text-lg' ? 'Large' : 'XL'}
                      </button>
                    ))}
                  </div>
                </div>
                
                {/* Highlight Color */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                    Highlight Color
                  </label>
                  <div className="flex space-x-2">
                    {['yellow', 'green', 'blue', 'pink'].map((color) => (
                      <button
                        key={color}
                        onClick={() => setHighlightColor(color)}
                        className={`w-10 h-10 rounded-lg border-2 transition-all ${
                          highlightColor === color ? 'border-gray-800 dark:border-white scale-110' : 'border-gray-300 dark:border-gray-600'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
                
                {/* Reading Mode */}
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Reading Mode</span>
                  <button
                    onClick={() => setIsReadingMode(!isReadingMode)}
                    className={`w-12 h-6 rounded-full transition-colors ${
                      isReadingMode ? 'bg-orange-500' : 'bg-gray-300 dark:bg-gray-600'
                    }`}
                  >
                    <div className={`w-5 h-5 bg-white rounded-full transition-transform ${
                      isReadingMode ? 'translate-x-6' : 'translate-x-0.5'
                    }`} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <ChapterTopicNavigator
              chapterId={chapterId}
              currentTopicId={topic.id}
              currentMedia="ebook"
            />
          </div>
          <div className="lg:col-span-2">
        <div className="max-w-4xl mx-auto">
          {/* E-book Reader */}
          <Card className="shadow-2xl border-0 overflow-hidden">
            <CardContent className="p-8 bg-white dark:bg-gray-800">
              {/* Book Info Bar */}
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-200 dark:border-gray-700">
                <div>
                  <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-1">{topic.title}</h1>
                  <p className="text-gray-600 dark:text-gray-400">Chapter {currentPage} of {totalPages}</p>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
                    <Clock className="w-4 h-4" />
                    <span>~5 min read</span>
                  </div>
                  <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
                    <Eye className="w-4 h-4" />
                    <span>2.3K views</span>
                  </div>
                </div>
              </div>
              
              {/* Page Content */}
              <div className={`${fontSize} ${isReadingMode ? 'max-w-2xl mx-auto' : ''} text-gray-700 dark:text-gray-300 leading-relaxed`}>
                <div dangerouslySetInnerHTML={{ __html: bookContent[`page${currentPage}`]?.content || '' }} />
              </div>
              
              {/* Page Navigation */}
              <div className="flex items-center justify-between mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
                <Button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  variant="outline"
                  className="flex items-center space-x-2"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </Button>
                
                <div className="flex items-center space-x-2">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`w-2 h-2 rounded-full transition-colors ${
                        currentPage === page ? 'bg-orange-500' : 'bg-gray-300 dark:bg-gray-600'
                      }`}
                    />
                  ))}
                </div>
                
                <Button
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="flex items-center space-x-2 bg-orange-500 hover:bg-orange-600"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
          
          {/* Quick Actions Bar */}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button variant="outline" className="flex items-center space-x-2">
              <Download className="w-4 h-4" />
              <span>Download PDF</span>
            </Button>
            <Button variant="outline" className="flex items-center space-x-2">
              <Send className="w-4 h-4" />
              <span>Share</span>
            </Button>
            <Button variant="outline" className="flex items-center space-x-2">
              <Bookmark className="w-4 h-4" />
              <span>Bookmark</span>
            </Button>
            <Button variant="outline" className="flex items-center space-x-2">
              <Bookmark className="w-4 h-4" />
              <span>Highlight</span>
            </Button>
          </div>
        </div>
          </div>
        </div>
      </main>
    </DomainThemedShell>
  );
};
