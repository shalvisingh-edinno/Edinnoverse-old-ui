'use client';

import React, { Suspense, useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { useTheme } from '../ThemeProvider';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { DomainThemedShell } from '@/components/domain/DomainThemedShell';
import { LmsAppHeader } from '@/components/LMS/LmsAppHeader';
import { buildLmsCrumbs, lmsChapterCrumb, lmsHomeCrumb, lmsTopicCrumb } from '@/components/LMS/LmsBreadcrumbs';
import { DomainPanel } from '@/components/domain/DomainPanel';
import { CustomIcon } from '../ui/CustomIcon';
import cloudsIcon from '../../assets/icons/Clouds.png';
import ellipseIcon from '../../assets/icons/Ellipse 933.png';
import cartoonIcon from '../../assets/icons/cartoon.png';
import maskotIcon from '../../assets/icons/maskot.png';
import { 
  ChevronLeft, 
  Play, 
  Pause, 
  Volume2, 
  Maximize,
  SkipBack,
  SkipForward,
  Settings,
  Clock,
  Download,
  Sun,
  Moon,
  Eye,
  ThumbsUp,
  MessageSquare,
  Send,
  Bookmark,
  Video,
  VolumeX,
  CheckCircle,
  Home,
  FileText
} from '../icons';

import type { LmsContentItem } from '@/lib/lms-api';
import {
  findChapterVideoForTopic,
  getCachedVideosByChapter,
  mergeChapterVideoIntoContentItem,
} from '@/lib/lms-videos-api';
import { ConceptBeatsVideo } from '@/features/concept-beats/ConceptBeatsVideo';
import { ChapterTopicNavigator } from './ChapterTopicNavigator';
import { useComponentProgressReporter } from '@/hooks/useComponentProgressReporter';
import { useTrackResumeActivity } from '@/hooks/useTrackResumeActivity';
import type { ChapterProgressSectionCode } from '@/lib/lms-chapter-progress-api';

function readSectionCodeFromUrl(searchParams: URLSearchParams): ChapterProgressSectionCode {
  const section = searchParams.get('section');
  return section?.toUpperCase() === 'PROJECT' ? 'PROJECT' : 'TOPIC';
}

function readStartSecondsFromUrl(searchParams: URLSearchParams): number | undefined {
  const raw = searchParams.get('t') || searchParams.get('lastPosition');
  const seconds = raw ? Number(raw) : NaN;
  return Number.isFinite(seconds) && seconds > 0 ? seconds : undefined;
}

function readVideoIdFromUrl(searchParams: URLSearchParams): string | undefined {
  const raw = searchParams.get('video')?.trim();
  return raw && /^[0-9a-f-]{36}$/i.test(raw) ? raw : undefined;
}

interface VideoScreenProps {
  topic: LmsContentItem;
  chapterId: string;
  /** Kept for in-page CTAs (e.g. bottom nav). */
  onBack: () => void;
}

export const VideoScreen = (props: VideoScreenProps) => (
  <Suspense fallback={null}>
    <VideoScreenContent {...props} />
  </Suspense>
);

const VideoScreenContent = ({ topic, chapterId, onBack }: VideoScreenProps) => {
  const searchParams = useSearchParams();
  const [sectionCode] = useState<ChapterProgressSectionCode>(() =>
    readSectionCodeFromUrl(searchParams),
  );
  const startSeconds = readStartSecondsFromUrl(searchParams);
  const relatedVideoId = readVideoIdFromUrl(searchParams);
  const [playbackTopic, setPlaybackTopic] = useState<LmsContentItem>(topic);

  useEffect(() => {
    setPlaybackTopic(topic);
  }, [topic]);

  // Prefer chapter-load cache (GET /videos/by-chapter runs when opening the chapter).
  useEffect(() => {
    const apiChapterId = (chapterId || topic.chapterId || '').trim();
    if (!apiChapterId || !/^[0-9a-f-]{36}$/i.test(apiChapterId)) return;

    const cached = getCachedVideosByChapter(apiChapterId);
    if (!cached?.length) return;

    const matched = findChapterVideoForTopic(cached, topic);
    setPlaybackTopic(mergeChapterVideoIntoContentItem(topic, matched));
  }, [chapterId, topic]);

  const { reportProgress } = useComponentProgressReporter({
    chapterId,
    entityId: topic.id,
    sectionCode,
    componentCode: 'VIDEO',
    xpEntityId: relatedVideoId || playbackTopic.videoId || topic.videoId || topic.id,
    domainId: topic.progressDomainId ?? null,
  });
  useTrackResumeActivity(
    sectionCode === 'PROJECT'
      ? {
          activityType: 'project_video',
          chapterId,
          projectId: topic.id,
          videoId: playbackTopic.videoId || topic.videoId,
        }
      : {
          activityType: 'topic_video',
          chapterId,
          topicId: topic.id,
          videoId: playbackTopic.videoId || topic.videoId,
        },
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration] = useState(480);
  const [liked, setLiked] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [activeTab, setActiveTab] = useState<'description' | 'transcript' | 'resources' | 'discussion'>('description');
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState([
    { user: 'Rahul S.', text: 'Great explanation! Very clear and easy to follow.', time: '2 hours ago', likes: 5 },
    { user: 'Priya M.', text: 'The practical examples really helped me understand.', time: '1 day ago', likes: 3 },
  ]);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [notes, setNotes] = useState('');
  const [volume, setVolume] = useState(80);
  const { theme, toggleTheme } = useTheme();
  const { theme: domainTheme } = useDomainTheme();
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isPlaying && currentTime < duration) {
      timerRef.current = setInterval(() => {
        setCurrentTime(prev => {
          if (prev >= duration) {
            setIsPlaying(false);
            return duration;
          }
          return prev + 1;
        });
      }, 1000 / playbackSpeed);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isPlaying, playbackSpeed, duration]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAddComment = () => {
    if (comment.trim()) {
      setComments([{ user: 'You', text: comment, time: 'Just now', likes: 0 }, ...comments]);
      setComment('');
    }
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percent = x / rect.width;
    setCurrentTime(Math.floor(percent * duration));
  };

  const canPlay = Boolean(
    playbackTopic.hlsUrl || playbackTopic.playbackUrl || playbackTopic.embedUrl,
  );

  if (canPlay) {
    return (
      <DomainThemedShell sceneVariant="detail" compactFooter>
        <LmsAppHeader
          breadcrumbs={buildLmsCrumbs(
            lmsHomeCrumb(),
            lmsChapterCrumb(chapterId),
            lmsTopicCrumb(chapterId, topic.id, 'video', topic.title),
          )}
        />
        <main className="relative z-10">
          <ConceptBeatsVideo
            key={relatedVideoId || playbackTopic.videoId || topic.videoId}
            videoId={relatedVideoId || playbackTopic.videoId || topic.videoId}
            lessonTitle={playbackTopic.title || topic.title}
            matchText={`${topic.title} ${topic.labId ?? ''} ${topic.description ?? ''}`}
            title={playbackTopic.title || topic.title}
            hlsUrl={relatedVideoId ? undefined : playbackTopic.hlsUrl}
            playbackUrl={relatedVideoId ? undefined : playbackTopic.playbackUrl}
            embedUrl={relatedVideoId ? undefined : playbackTopic.embedUrl}
            hlsSigned={relatedVideoId ? undefined : playbackTopic.hlsSigned}
            posterUrl={playbackTopic.thumbnailUrl}
            startSeconds={startSeconds}
            audioTracks={playbackTopic.audioTracks}
            defaultAudioLanguage={playbackTopic.defaultAudioLanguage}
            captions={playbackTopic.captions}
            onWatchProgress={({ progressPercentage, currentTime, ended }) => {
              void reportProgress(ended ? 100 : progressPercentage, Math.round(currentTime));
            }}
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
          lmsTopicCrumb(chapterId, topic.id, 'video', topic.title),
        )}
        extraRightSlot={
          <>
            <button onClick={() => setLiked(!liked)} className={`rounded-full border p-2.5 transition-colors ${domainTheme.accentBorder} ${liked ? 'bg-red-500/20' : domainTheme.accentSoft} hover:bg-white/10`}>
              <ThumbsUp className={`h-4 w-4 ${liked ? 'text-red-400' : domainTheme.accent}`} />
            </button>
            <button onClick={() => setBookmarked(!bookmarked)} className={`rounded-full border p-2.5 transition-colors ${domainTheme.accentBorder} ${bookmarked ? 'bg-yellow-500/20' : domainTheme.accentSoft} hover:bg-white/10`}>
              <Bookmark className={`h-4 w-4 ${bookmarked ? 'text-yellow-400' : domainTheme.accent}`} />
            </button>
          </>
        }
      />

      <main className="relative z-10 w-full px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Video Player Column */}
          <div className="lg:col-span-2">
            {/* Video Player */}
            {playbackTopic.hlsUrl || playbackTopic.playbackUrl ? (
                    <ConceptBeatsVideo
                      key={relatedVideoId || playbackTopic.videoId || topic.videoId}
                      videoId={relatedVideoId || playbackTopic.videoId || topic.videoId}
                      lessonTitle={playbackTopic.title}
                      matchText={`${topic.title} ${topic.labId ?? ''} ${topic.description ?? ''}`}
                      title={playbackTopic.title}
                      hlsUrl={relatedVideoId ? undefined : playbackTopic.hlsUrl}
                      playbackUrl={relatedVideoId ? undefined : playbackTopic.playbackUrl}
                      embedUrl={relatedVideoId ? undefined : playbackTopic.embedUrl}
                      hlsSigned={relatedVideoId ? undefined : playbackTopic.hlsSigned}
                      posterUrl={playbackTopic.thumbnailUrl}
                      startSeconds={startSeconds}
                      audioTracks={playbackTopic.audioTracks}
                      defaultAudioLanguage={playbackTopic.defaultAudioLanguage}
                      captions={playbackTopic.captions}
                      onWatchProgress={({ progressPercentage, currentTime, ended }) => {
                        void reportProgress(
                          ended ? 100 : progressPercentage,
                          Math.round(currentTime),
                        );
                      }}
                    />
                  ) : (
            <Card className="overflow-hidden shadow-2xl border-0 bg-black rounded-2xl">
              <CardContent className="p-0">
                <div 
                  className="relative aspect-video overflow-hidden group cursor-pointer"
                  onMouseEnter={() => setShowControls(true)}
                  onMouseLeave={() => !isPlaying && setShowControls(true)}
                  onClick={() => setIsPlaying(!isPlaying)}
                >
                  <>
                  {/* Video Background with animated gradient */}
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-900 via-indigo-900 to-pink-900">
                    <img src={ellipseIcon.src} alt="" className="absolute -right-20 -top-20 h-60 w-60 object-contain opacity-10" />
                    <img src={maskotIcon.src} alt="" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 object-contain opacity-20" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Video className="w-20 h-20 text-white/20" />
                    </div>
                    {isPlaying && (
                      <div className="absolute top-4 left-4 flex items-center gap-2">
                        <span className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></span>
                        <span className="text-white/70 text-xs font-medium">PLAYING</span>
                      </div>
                    )}
                  </div>
                  
                  {/* Play Button Overlay */}
                  {!isPlaying && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <button className="w-20 h-20 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center transform hover:scale-110 transition-all duration-300 shadow-2xl ring-4 ring-white/30">
                        <Play className="w-8 h-8 text-purple-600 ml-1" />
                      </button>
                    </div>
                  )}
                  
                  {/* Controls */}
                  <div className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-4 transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0'}`} onClick={(e) => e.stopPropagation()}>
                    {/* Progress Bar - clickable */}
                    <div className="mb-3 cursor-pointer" onClick={handleProgressClick}>
                      <div className="w-full bg-white/20 rounded-full h-1.5 group/bar">
                        <div className="bg-gradient-to-r from-purple-400 to-pink-400 h-1.5 rounded-full transition-all relative" style={{ width: `${(currentTime / duration) * 100}%` }}>
                          <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-white rounded-full shadow-lg opacity-0 group-hover/bar:opacity-100 transition-opacity"></div>
                        </div>
                      </div>
                      <div className="flex justify-between text-xs text-white/80 mt-1.5 font-medium">
                        <span>{formatTime(currentTime)}</span>
                        <span>{formatTime(duration)}</span>
                      </div>
                    </div>
                    
                    {/* Control Buttons */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <button onClick={() => setCurrentTime(Math.max(0, currentTime - 10))} className="p-2 rounded-full bg-white/15 hover:bg-white/25 transition-colors" title="Rewind 10s">
                          <SkipBack className="w-4 h-4 text-white" />
                        </button>
                        <button onClick={() => setIsPlaying(!isPlaying)} className="p-3 rounded-full bg-white/90 hover:bg-white transition-all duration-200 transform hover:scale-105">
                          {isPlaying ? <Pause className="w-5 h-5 text-purple-600" /> : <Play className="w-5 h-5 text-purple-600 ml-0.5" />}
                        </button>
                        <button onClick={() => setCurrentTime(Math.min(duration, currentTime + 10))} className="p-2 rounded-full bg-white/15 hover:bg-white/25 transition-colors" title="Forward 10s">
                          <SkipForward className="w-4 h-4 text-white" />
                        </button>
                        <button onClick={() => setIsMuted(!isMuted)} className="p-2 rounded-full bg-white/15 hover:bg-white/25 transition-colors">
                          {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-white" />}
                        </button>
                        {/* Volume slider */}
                        <input type="range" min="0" max="100" value={isMuted ? 0 : volume} onChange={(e) => { setVolume(Number(e.target.value)); if (Number(e.target.value) > 0) setIsMuted(false); }} className="w-16 h-1 bg-white/30 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full" />
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        {/* Playback Speed */}
                        <div className="relative">
                          <button onClick={() => setShowSpeedMenu(!showSpeedMenu)} className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 transition-colors text-xs text-white font-bold">
                            {playbackSpeed}x
                          </button>
                          {showSpeedMenu && (
                            <div className="absolute bottom-full right-0 mb-2 bg-gray-900/95 backdrop-blur-md rounded-xl shadow-2xl p-2 border border-white/10">
                              {[0.5, 0.75, 1, 1.25, 1.5, 2].map(speed => (
                                <button key={speed} onClick={() => { setPlaybackSpeed(speed); setShowSpeedMenu(false); }} className={`block w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${playbackSpeed === speed ? 'bg-purple-500 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}>
                                  {speed}x
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                        <button className="p-2 rounded-full bg-white/15 hover:bg-white/25 transition-colors">
                          <Settings className="w-4 h-4 text-white" />
                        </button>
                        <button className="p-2 rounded-full bg-white/15 hover:bg-white/25 transition-colors">
                          <Maximize className="w-4 h-4 text-white" />
                        </button>
                      </div>
                    </div>
                  </div>
                  </>
                </div>
              </CardContent>
            </Card>
                  )}

            {/* Video Info Card */}
            <Card className="mt-4 bg-white/80 backdrop-blur-md dark:bg-slate-900/70 border-white/60 dark:border-white/10 shadow-xl">
              <CardContent className="p-5">
                <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">{topic.title}</h1>
                <p className="text-gray-600 dark:text-gray-400 mb-4">{topic.description}</p>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400"><Clock className="w-4 h-4" />{topic.duration || '8:00'}</div>
                  <div className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400"><Eye className="w-4 h-4" />1.2K views</div>
                  <div className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400"><ThumbsUp className="w-4 h-4" />{liked ? '99' : '98'} likes</div>
                  <div className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400"><MessageSquare className="w-4 h-4" />{comments.length} comments</div>
                  <span className="ml-auto px-3 py-1 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-full text-xs font-bold">{topic.domain}</span>
                </div>
              </CardContent>
            </Card>

            {/* Tabs Section */}
            <Card className="mt-4 bg-white/80 backdrop-blur-md dark:bg-slate-900/70 border-white/60 dark:border-white/10 shadow-xl">
              <CardContent className="p-5">
                <div className="flex space-x-1 bg-gray-100 dark:bg-gray-800 rounded-xl p-1 mb-6">
                  {(['description', 'transcript', 'resources', 'discussion'] as const).map(tab => (
                    <button key={tab} onClick={() => setActiveTab(tab)} className={`flex-1 py-2.5 px-3 rounded-lg text-sm font-semibold capitalize transition-all duration-200 ${activeTab === tab ? 'bg-white dark:bg-slate-700 text-purple-700 dark:text-white shadow-md' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}>
                      {tab}
                    </button>
                  ))}
                </div>

                {activeTab === 'description' && (
                  <div>
                    <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-3">About this video</h3>
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-5">
                      This comprehensive video covers the fundamental concepts of {topic.title.toLowerCase()}. 
                      You&apos;ll learn through practical examples and demonstrations that will help you understand 
                      how these concepts apply in real-world scenarios.
                    </p>
                    <h4 className="text-md font-semibold text-gray-800 dark:text-white mb-2">What you&apos;ll learn:</h4>
                    <ul className="space-y-2 mb-5">
                      {['Core principles and terminology', 'Practical applications and use cases', 'Best practices and common pitfalls', 'Hands-on techniques and methods'].map((item, i) => (
                        <li key={i} className="flex items-center gap-2 text-gray-700 dark:text-gray-300 text-sm">
                          <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />{item}
                        </li>
                      ))}
                    </ul>
                    <h4 className="text-md font-semibold text-gray-800 dark:text-white mb-2">Prerequisites:</h4>
                    <p className="text-gray-700 dark:text-gray-300 text-sm">Basic understanding of robotics concepts and familiarity with electronic components.</p>
                  </div>
                )}

                {activeTab === 'transcript' && (
                  <div className="space-y-4 max-h-[400px] overflow-y-auto">
                    {[
                      { time: '0:00', text: `Welcome to this lesson on ${topic.title}. Today we'll explore the core concepts.` },
                      { time: '0:45', text: 'Let me start by explaining the fundamental principles that drive this technology.' },
                      { time: '2:10', text: 'Now let\'s look at a practical demonstration to see how this works in real life.' },
                      { time: '4:30', text: 'Here are the key takeaways from what we\'ve covered so far.' },
                      { time: '6:00', text: 'Let\'s move on to some advanced concepts and best practices.' },
                      { time: '7:20', text: 'In summary, remember these important points for your projects.' },
                    ].map((entry, i) => (
                      <div key={i} className="flex gap-3 p-3 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-950/20 cursor-pointer transition-colors group" onClick={() => { const [min, sec] = entry.time.split(':').map(Number); setCurrentTime(min * 60 + sec); }}>
                        <span className="text-xs font-bold text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/30 px-2 py-1 rounded-md h-fit whitespace-nowrap">{entry.time}</span>
                        <p className="text-sm text-gray-700 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white transition-colors">{entry.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'resources' && (
                  <div className="space-y-3">
                    {[
                      { name: 'Lecture Notes - PDF', size: '2.4 MB', icon: <FileText className="w-5 h-5 text-red-500" /> },
                      { name: 'Practice Worksheet', size: '1.1 MB', icon: <FileText className="w-5 h-5 text-blue-500" /> },
                      { name: 'Reference Guide', size: '3.8 MB', icon: <FileText className="w-5 h-5 text-green-500" /> },
                      { name: 'Code Examples', size: '0.5 MB', icon: <FileText className="w-5 h-5 text-orange-500" /> },
                    ].map((resource, i) => (
                      <div key={i} className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 dark:border-gray-700 hover:shadow-md hover:border-purple-300 dark:hover:border-purple-700 transition-all cursor-pointer group">
                        <div className="w-10 h-10 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">{resource.icon}</div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-800 dark:text-white text-sm group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">{resource.name}</h4>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{resource.size}</p>
                        </div>
                        <Download className="w-5 h-5 text-gray-400 group-hover:text-purple-500 transition-colors" />
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'discussion' && (
                  <div>
                    {/* Add comment */}
                    <div className="flex gap-3 mb-6">
                      <div className="w-9 h-9 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">Y</div>
                      <div className="flex-1 flex gap-2">
                        <input type="text" value={comment} onChange={(e) => setComment(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddComment()} placeholder="Add a comment..." className="flex-1 px-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl bg-white dark:bg-slate-800 text-gray-800 dark:text-white text-sm outline-none focus:ring-2 focus:ring-purple-500 transition-all" />
                        <button onClick={handleAddComment} className="p-2.5 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl text-white hover:from-purple-600 hover:to-pink-600 transition-all">
                          <Send className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    {/* Comments list */}
                    <div className="space-y-4 max-h-[300px] overflow-y-auto">
                      {comments.map((c, i) => (
                        <div key={i} className="flex gap-3 group">
                          <div className="w-8 h-8 bg-gradient-to-br from-indigo-400 to-blue-500 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">{c.user[0]}</div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-sm text-gray-800 dark:text-white">{c.user}</span>
                              <span className="text-xs text-gray-500 dark:text-gray-400">{c.time}</span>
                            </div>
                            <p className="text-sm text-gray-700 dark:text-gray-300 mt-0.5">{c.text}</p>
                            <div className="flex items-center gap-3 mt-1.5">
                              <button className="text-xs text-gray-500 hover:text-purple-500 flex items-center gap-1 transition-colors"><ThumbsUp className="w-3 h-3" />{c.likes}</button>
                              <button className="text-xs text-gray-500 hover:text-purple-500 transition-colors">Reply</button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-4">
            <ChapterTopicNavigator
              layout="card"
              chapterId={chapterId}
              currentTopicId={topic.id}
              currentMedia="video"
            />

            {/* Notes */}
            <Card className="bg-white/80 backdrop-blur-md dark:bg-slate-900/70 border-white/60 dark:border-white/10 shadow-xl">
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-9 h-9 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center shadow-md">
                    <FileText className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="font-bold text-gray-800 dark:text-white">My Notes</h3>
                </div>
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Take notes while watching..." className="w-full h-28 px-3 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl bg-white dark:bg-slate-800 text-gray-800 dark:text-white text-sm outline-none focus:ring-2 focus:ring-amber-500 resize-none transition-all" />
                <p className="text-xs text-gray-400 mt-1.5">Notes are saved automatically</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-gray-200 px-4 py-3 z-40 shadow-lg dark:bg-slate-950/95 dark:border-gray-800">
        <div className="w-full flex justify-around">
          <button onClick={onBack} className="flex flex-col items-center py-2 px-4 text-gray-500 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 transition-all duration-200 hover:scale-105">
            <Home className="w-6 h-6 mb-1" />
            <span className="text-xs font-semibold">Back</span>
          </button>
          <button className="flex flex-col items-center py-2 px-4 text-purple-600 dark:text-purple-400 relative">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-12 h-1 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"></div>
            <Video className="w-6 h-6 mb-1" />
            <span className="text-xs font-bold">Video</span>
          </button>
        </div>
      </nav>
    </DomainThemedShell>
  );
};
