'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  LmsVideoPlayer,
  type LmsVideoControls,
  type LmsVideoPlayerProps,
} from '@/components/LMS/LmsVideoPlayer';
import { lmsRoutes } from '@/lib/lms-routes';
import {
  beaconConceptEvents,
  conceptBeatsApi,
  conceptBeatsSessionId,
  labelFromVocab,
  stackBeatsOnLane,
  ConceptBeatsApiError,
  type AnalyticsEvent,
  type ConceptBeat,
  type ConceptRelatedCard,
  type ConceptRelatedResponse,
  type SubmitAttemptResult,
  type VideoCheckpoint,
  type VocabLists,
  type XrayResponse,
  type XrayVideo,
} from './concept-beats-api';
import './concept-beats.css';

type AnswerDraft = { chosenIndex: number; ms: number; startedAt: number };

function fmtClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function axisTicks(duration: number): number[] {
  if (!Number.isFinite(duration) || duration <= 0) return [0];
  const step = duration > 600 ? 120 : duration > 180 ? 60 : 30;
  const ticks: number[] = [];
  for (let t = 0; t < duration - 0.5; t += step) ticks.push(t);
  ticks.push(duration);
  return ticks;
}

export function ConceptBeatsVideo({
  videoId,
  lessonTitle,
  matchText: _matchText,
  ...playerProps
}: LmsVideoPlayerProps & { videoId?: string; lessonTitle: string; matchText?: string }) {
  const sessionId = useMemo(() => conceptBeatsSessionId(), []);
  const [xray, setXray] = useState<XrayResponse | null>(null);
  const [checkpoints, setCheckpoints] = useState<VideoCheckpoint[]>([]);
  const [vocab, setVocab] = useState<VocabLists | null>(null);
  const [error, setError] = useState<ConceptBeatsApiError | null>(null);
  const [loading, setLoading] = useState(Boolean(videoId));

  const load = useCallback(async () => {
    if (!videoId) {
      setLoading(false);
      setXray(null);
      setCheckpoints([]);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    setXray(null);
    const [xrayResult, checkpointResult, vocabResult] = await Promise.allSettled([
      conceptBeatsApi.xray(videoId),
      conceptBeatsApi.checkpoints(videoId, sessionId),
      conceptBeatsApi.vocab(),
    ]);
    if (vocabResult.status === 'fulfilled') setVocab(vocabResult.value);
    if (checkpointResult.status === 'fulfilled') setCheckpoints(checkpointResult.value.checkpoints);
    else setCheckpoints([]);
    if (xrayResult.status === 'fulfilled') {
      setXray(xrayResult.value);
      setError(null);
    } else {
      const reason = xrayResult.reason;
      setXray(null);
      setError(
        reason instanceof ConceptBeatsApiError
          ? reason
          : new ConceptBeatsApiError(0, reason instanceof Error ? reason.message : 'Could not load concept beats.'),
      );
    }
    setLoading(false);
  }, [sessionId, videoId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!error?.stillProcessing) return undefined;
    const timer = window.setInterval(() => {
      void load();
    }, 8000);
    return () => window.clearInterval(timer);
  }, [error, load]);

  return (
    <TaggedViewer
      key={videoId || 'lesson'}
      videoId={videoId}
      sessionId={sessionId}
      lessonTitle={lessonTitle}
      xray={xray}
      checkpoints={checkpoints}
      vocab={vocab}
      error={error}
      loading={loading}
      onRetry={() => void load()}
      playerProps={{ ...playerProps, title: xray?.video.title || playerProps.title || lessonTitle }}
    />
  );
}

function TaggedViewer({
  videoId,
  sessionId,
  lessonTitle,
  xray,
  checkpoints,
  vocab,
  error,
  loading,
  onRetry,
  playerProps,
}: {
  videoId?: string;
  sessionId: string;
  lessonTitle: string;
  xray: XrayResponse | null;
  checkpoints: VideoCheckpoint[];
  vocab: VocabLists | null;
  error: ConceptBeatsApiError | null;
  loading: boolean;
  onRetry: () => void;
  playerProps: LmsVideoPlayerProps;
}) {
  const router = useRouter();
  const controlsRef = useRef<LmsVideoControls | null>(null);
  const appRef = useRef<HTMLDivElement>(null);
  const [time, setTime] = useState(0);
  const [playerDuration, setPlayerDuration] = useState(0);
  const [paused, setPaused] = useState(true);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [openBeatId, setOpenBeatId] = useState<string | null>(null);
  const [xrayOn, setXrayOn] = useState(true);
  const [tab, setTab] = useState<'concepts' | 'transcript'>('concepts');
  const [due, setDue] = useState<VideoCheckpoint | null>(null);
  const [answers, setAnswers] = useState<Record<string, AnswerDraft>>({});
  const [grade, setGrade] = useState<SubmitAttemptResult | null>(null);
  const [gradeCache, setGradeCache] = useState<Record<string, SubmitAttemptResult>>({});
  const [grading, setGrading] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [focusRelated, setFocusRelated] = useState<ConceptRelatedCard[]>([]);
  const [endRelated, setEndRelated] = useState<ConceptRelatedCard[] | null>(null);
  const [ended, setEnded] = useState(false);
  const [conceptFilm, setConceptFilm] = useState<XrayVideo | null>(null);
  const [resumeAt, setResumeAt] = useState<number | null>(null);
  const conceptFilmRef = useRef<XrayVideo | null>(null);
  conceptFilmRef.current = conceptFilm;
  const [finishedIds, setFinishedIds] = useState<Set<string>>(new Set());

  const beats = xray?.beats ?? [];
  const subjects = xray?.subjects ?? [];
  const curatedRelated = uniqueRelatedVideos(xray?.relatedVideos, videoId);
  const duration = (xray?.video.durationSec && xray.video.durationSec > 0
    ? xray.video.durationSec
    : playerDuration) || 0;
  const total = duration || 1;
  const pct = (t: number) => `${Math.min(100, Math.max(0, (t / total) * 100))}%`;

  const bufferRef = useRef<AnalyticsEvent[]>([]);
  const activeIdsRef = useRef<Set<string>>(new Set());
  const lastTimeRef = useRef<number | null>(null);
  const wasPausedRef = useRef(true);
  const cardOpenedAt = useRef<number | null>(null);
  const openBeatRef = useRef<string | null>(null);
  const shownCarousel = useRef<Set<string>>(new Set());
  const reflectionSeen = useRef<Set<string>>(new Set());

  const emit = useCallback(
    (type: AnalyticsEvent['type'], extra?: Partial<AnalyticsEvent>) => {
      if (!videoId) return;
      bufferRef.current.push({
        videoId,
        sessionId,
        type,
        tPlayhead: extra?.tPlayhead ?? lastTimeRef.current ?? time,
        ...extra,
      });
      if (bufferRef.current.length >= 100) {
        const batch = bufferRef.current.splice(0, 100);
        void conceptBeatsApi.postEvents(batch).catch(() => {
          bufferRef.current.unshift(...batch);
        });
      }
    },
    [sessionId, time, videoId],
  );

  const flush = useCallback(
    (beacon: boolean) => {
      const batch = bufferRef.current.splice(0, 100);
      if (!batch.length) return;
      if (beacon) {
        const sent = beaconConceptEvents(batch);
        if (!sent) bufferRef.current.unshift(...batch);
        return;
      }
      void conceptBeatsApi.postEvents(batch).catch(() => {
        bufferRef.current.unshift(...batch);
      });
    },
    [],
  );

  useEffect(() => {
    const timer = window.setInterval(() => flush(false), 4000);
    const onHide = () => {
      if (document.visibilityState === 'hidden') flush(true);
    };
    const onFullscreen = () => {
      emit(document.fullscreenElement ? 'FULLSCREEN_ENTERED' : 'FULLSCREEN_EXITED');
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onHide);
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('fullscreenchange', onFullscreen);
      flush(true);
    };
  }, [emit, flush]);

  useEffect(() => {
    const fullscreenElement = document.fullscreenElement;
    if (due && fullscreenElement && fullscreenElement !== appRef.current) {
      void document.exitFullscreen().catch(() => {});
    }
  }, [due]);

  const stops = useMemo(
    () =>
      checkpoints
        .filter((checkpoint) => !checkpoint.completed && !finishedIds.has(checkpoint.id))
        .sort((a, b) => a.tAt - b.tAt),
    [checkpoints, finishedIds],
  );
  const stopsRef = useRef(stops);
  stopsRef.current = stops;
  const nextStopRef = useRef(0);
  const beatsRef = useRef(beats);
  beatsRef.current = beats;

  const recomputeStop = (t: number) => {
    const index = stopsRef.current.findIndex((stop) => stop.tAt > t);
    nextStopRef.current = index < 0 ? stopsRef.current.length : index;
  };

  const openCard = (beat: ConceptBeat, source: string) => {
    if (openBeatRef.current && openBeatRef.current !== beat.id && cardOpenedAt.current != null) {
      emit('BEAT_CARD_CLOSED', {
        beatId: openBeatRef.current,
        dwellMs: Math.max(0, Date.now() - cardOpenedAt.current),
      });
    }
    openBeatRef.current = beat.id;
    cardOpenedAt.current = Date.now();
    setOpenBeatId(beat.id);
    setTab('concepts');
    emit('BEAT_CARD_OPENED', { beatId: beat.id, meta: { source } });
    if (beat.anchorSentence) emit('PROVENANCE_OPENED', { beatId: beat.id });
    if (beat.reflectionPrompt && !reflectionSeen.current.has(beat.id)) {
      reflectionSeen.current.add(beat.id);
      emit('REFLECTION_VIEWED', { beatId: beat.id });
    }
  };

  const closeCard = () => {
    if (openBeatRef.current && cardOpenedAt.current != null) {
      emit('BEAT_CARD_CLOSED', {
        beatId: openBeatRef.current,
        dwellMs: Math.max(0, Date.now() - cardOpenedAt.current),
      });
    }
    openBeatRef.current = null;
    cardOpenedAt.current = null;
    setOpenBeatId(null);
  };

  useEffect(() => {
    if (!videoId || !openBeatId) {
      setFocusRelated([]);
      return undefined;
    }
    const beat = beats.find((item) => item.id === openBeatId);
    if (!beat?.conceptCode) return undefined;
    let cancelled = false;
    void conceptBeatsApi
      .related(videoId, beat.conceptCode)
      .then((body) => {
        if (cancelled) return;
        const cards = body.teachingThisConcept ?? [];
        setFocusRelated(cards);
        if (cards.length) noteCarousel(`card:${beat.conceptCode}`);
      })
      .catch(() => {
        if (!cancelled) setFocusRelated([]);
      });
    return () => {
      cancelled = true;
    };
  }, [beats, openBeatId, videoId]);

  useEffect(() => {
    if (!ended || !videoId || endRelated) return undefined;
    let cancelled = false;
    void conceptBeatsApi
      .related(videoId)
      .then((body: ConceptRelatedResponse) => {
        if (!cancelled) setEndRelated(body.related);
      })
      .catch(() => {
        if (!cancelled) setEndRelated([]);
      });
    return () => {
      cancelled = true;
    };
  }, [endRelated, ended, videoId]);

  const onPlayback = (info: { time: number; duration: number; paused: boolean; seeked?: boolean; ended?: boolean }) => {
    if (conceptFilmRef.current) {
      setPaused(info.paused);
      return;
    }
    setTime(info.time);
    if (info.duration) setPlayerDuration(info.duration);
    setPaused(info.paused);
    if (info.ended) {
      setEnded(true);
      emit('VIDEO_COMPLETE', { tPlayhead: info.time });
    }
    if (wasPausedRef.current !== info.paused) {
      emit(info.paused ? 'VIDEO_PAUSE' : 'VIDEO_PLAY', { tPlayhead: info.time });
      wasPausedRef.current = info.paused;
    }
    if (lastTimeRef.current == null || info.seeked || Math.abs(info.time - lastTimeRef.current) > 1.5) {
      if (lastTimeRef.current != null) emit('VIDEO_SEEK', { tPlayhead: info.time });
      recomputeStop(info.time);
    }
    lastTimeRef.current = info.time;

    const inside = new Set(
      beatsRef.current.filter((beat) => info.time >= beat.tIn && info.time < beat.tOut).map((beat) => beat.id),
    );
    for (const id of inside) {
      if (!activeIdsRef.current.has(id)) emit('BEAT_ENTER', { beatId: id, tPlayhead: info.time });
    }
    for (const id of activeIdsRef.current) {
      if (!inside.has(id)) emit('BEAT_EXIT', { beatId: id, tPlayhead: info.time });
    }
    activeIdsRef.current = inside;

    if (info.paused || due) return;
    const stop = stopsRef.current[nextStopRef.current];
    if (stop && info.time >= stop.tAt) {
      nextStopRef.current += 1;
      controlsRef.current?.pause();
      setDue(stop);
      setAnswers({});
      setGrade(gradeCache[stop.id] ?? null);
      setGradeError(null);
      emit('CHECKPOINT_REACHED', { tPlayhead: info.time, meta: { checkpointId: stop.id } });
    }
  };

  const seek = (seconds: number) => {
    controlsRef.current?.seek(seconds);
    setTime(seconds);
    recomputeStop(seconds);
    lastTimeRef.current = seconds;
  };

  const seekFromRail = (beat: ConceptBeat) => {
    seek(beat.tIn);
    openCard(beat, 'rail');
    emit('BEAT_SEEK_FROM_RAIL', { beatId: beat.id, tPlayhead: beat.tIn });
  };

  const active = beats.filter((beat) => time >= beat.tIn && time < beat.tOut && !hidden.has(beat.subjectId));
  const activeIds = new Set(active.map((beat) => beat.id));
  const visible = beats.filter((beat) => !hidden.has(beat.subjectId));
  const ticks = axisTicks(duration);
  const activeLineIds = new Set(
    (xray?.transcript ?? [])
      .filter((line) => time >= line.tIn && time < line.tOut)
      .map((line) => line.id),
  );
  const openBeat = beats.find((beat) => beat.id === openBeatId) ?? null;
  const deviceLabel = (value: string) => labelFromVocab(vocab?.teachingDevices, value);
  const scopeLabel = (value: string) => labelFromVocab(vocab?.scopeFlags, value);

  const toggleSubject = (subjectId: string) => {
    setHidden((current) => {
      const next = new Set(current);
      if (next.has(subjectId)) next.delete(subjectId);
      else next.add(subjectId);
      emit('SUBJECT_FILTER_CHANGED', { meta: { subjectId, hidden: next.has(subjectId) } });
      return next;
    });
  };

  useEffect(() => {
    setConceptFilm(null);
    setResumeAt(null);
  }, [videoId]);

  const playConceptVideo = (video: XrayVideo, beatId: string) => {
    setResumeAt((current) => current ?? time);
    setConceptFilm(video);
    emit('CAROUSEL_CARD_CLICKED', {
      beatId,
      tPlayhead: time,
      meta: { videoId: video.id, carousel: 'concept' },
    });
  };

  const backToLesson = () => {
    setConceptFilm(null);
  };

  const playRelatedVideo = (video: XrayVideo, carousel: string) => {
    emit('CAROUSEL_CARD_CLICKED', {
      tPlayhead: time,
      meta: { videoId: video.id, carousel },
    });
    if (video.id === (xray?.video.id || videoId)) {
      setConceptFilm(null);
      return;
    }
    setResumeAt((current) => current ?? time);
    setConceptFilm(video);
  };

  const openRelated = (card: ConceptRelatedCard, tIn: number, carousel: string) => {
    emit('CAROUSEL_CARD_CLICKED', { tPlayhead: time, meta: { videoId: card.videoId, carousel } });
    if (card.chapterId && card.topicId) {
      const path = lmsRoutes.video(card.chapterId, card.topicId);
      const query = new URLSearchParams();
      query.set('video', card.videoId);
      if (tIn > 0) query.set('t', String(tIn));
      router.push(`${path}${path.includes('?') ? '&' : '?'}${query.toString()}`);
      return;
    }
    playRelatedVideo(
      {
        id: card.videoId,
        title: card.title,
        durationSec: card.durationSec,
        gradeBand: card.gradeBand,
        posterUrl: card.posterUrl,
        chapterId: card.chapterId,
        topicId: card.topicId,
      },
      carousel,
    );
  };

  const noteCarousel = (key: string) => {
    if (shownCarousel.current.has(key)) return;
    shownCarousel.current.add(key);
    emit('CAROUSEL_SHOWN', { meta: { carousel: key } });
  };

  const submitCheckpoint = async () => {
    if (!due || !videoId || grading) return;
    setGrading(true);
    setGradeError(null);
    const payload = due.questions
      .map((question) => {
        const draft = answers[question.id];
        if (!draft) return null;
        return { questionId: question.id, chosenIndex: draft.chosenIndex, ms: draft.ms };
      })
      .filter((item): item is { questionId: string; chosenIndex: number; ms: number } => Boolean(item));
    try {
      emit('CHECKPOINT_STARTED', { meta: { checkpointId: due.id } });
      const attempt = await conceptBeatsApi.startAttempt(videoId, due.id, sessionId);
      for (const answer of payload) {
        emit('CHECKPOINT_QUESTION_ANSWERED', { meta: { questionId: answer.questionId, checkpointId: due.id } });
      }
      const result = await conceptBeatsApi.submitAttempt(attempt.id, payload);
      setGrade(result);
      setGradeCache((current) => ({ ...current, [due.id]: result }));
      setFinishedIds((current) => new Set(current).add(due.id));
      emit('CHECKPOINT_COMPLETED', { meta: { checkpointId: due.id, score: result.score, total: result.total } });
    } catch (err) {
      if (err instanceof ConceptBeatsApiError && err.status === 409 && gradeCache[due.id]) {
        setGrade(gradeCache[due.id]);
      } else {
        setGradeError(err instanceof Error ? err.message : 'Could not grade this checkpoint.');
      }
    } finally {
      setGrading(false);
    }
  };

  const relatedOverlay = (
    <RelatedGroups
      variant="overlay"
      groups={[
        { key: 'sameGrade', title: 'Same class', videos: curatedRelated.sameGrade },
        { key: 'otherGrade', title: 'Other classes', videos: curatedRelated.otherGrade },
        { key: 'other', title: 'Also watch', videos: curatedRelated.other },
      ]}
      playingId={conceptFilm?.id || xray?.video.id || videoId}
      onShow={noteCarousel}
      onOpen={(video) => playRelatedVideo(video, 'curated')}
    />
  );

  const overlay = due ? null : paused && xrayOn ? (
    <div className="xray-panel">
      <div className="xray-ctl">
        <button
          type="button"
          className="xray-toggle"
          onClick={() => {
            setXrayOn(false);
            emit('XRAY_TOGGLED', { meta: { on: false } });
          }}
        >
          ◉ X-ray on
        </button>
        <button type="button" className="xray-resume" onClick={() => controlsRef.current?.play()}>
          ▶ Resume
        </button>
      </div>
      <div className="ph">
        <span className="k">X-ray</span>
        <h3>{active.length ? 'Paused here' : 'Nothing tagged at this moment'}</h3>
      </div>
      {active.length ? (
        <div className="xray-cards">
          {active.map((beat) => (
            <button
              key={beat.id}
              type="button"
              className="xray-card"
              style={{ ['--c' as string]: beat.subject.colorHex } as React.CSSProperties}
              onClick={() => openCard(beat, 'pause')}
            >
              <div className="s">
                {beat.subject.label}
                {deviceLabel(beat.teachingDevice) ? ` · ${deviceLabel(beat.teachingDevice)}` : ''}
              </div>
              <h4>{beat.studentLabel}</h4>
              <p>
                {beat.conceptLabel}
                {beat.conceptVideos.length
                  ? ` · ${beat.conceptVideos.length} concept video${beat.conceptVideos.length === 1 ? '' : 's'}`
                  : ''}
              </p>
            </button>
          ))}
        </div>
      ) : (
        <p className="xray-empty">Scrub to a coloured block on the lanes to find a tagged concept.</p>
      )}
      {relatedOverlay}
    </div>
  ) : (
    <>
      {!xrayOn && paused ? (
        <div className="xray-ctl">
          <button
            type="button"
            className="xray-toggle"
            onClick={() => {
              setXrayOn(true);
              emit('XRAY_TOGGLED', { meta: { on: true } });
            }}
          >
            ○ X-ray off
          </button>
        </div>
      ) : null}
      {paused ? <div className="related-on-pause-dock">{relatedOverlay}</div> : null}
      <div className="chip-stack">
        {xrayOn &&
          active.map((beat) => (
            <button
              key={beat.id}
              type="button"
              className="xchip"
              style={{ ['--c' as string]: beat.subject.colorHex } as React.CSSProperties}
              onClick={(event) => {
                event.stopPropagation();
                openCard(beat, 'chip');
                document.getElementById(`beat-${beat.id}`)?.scrollIntoView({ block: 'nearest' });
              }}
            >
              <span className="dot" />
              <span className="txt">
                <span className="sub">{beat.subject.label}</span>
                <span className="lab">{beat.studentLabel}</span>
              </span>
            </button>
          ))}
      </div>
    </>
  );

  const headerBits = [xray?.video.gradeBand, xray?.video.surfaceSubject].filter(Boolean);

  return (
    <div className="cb-app" ref={appRef}>
      <div className="viewer">
        <div className="stage-col">
          <div className="stage-head">
            <h1>{conceptFilm?.title || xray?.video.title || lessonTitle}</h1>
            <div className="sub">
              {conceptFilm
                ? 'Concept video'
                : headerBits.join(' · ')}
              {loading ? ' Loading concept beats…' : ''}
            </div>
            {conceptFilm ? (
              <button type="button" className="btn" onClick={backToLesson}>
                Back to lesson
              </button>
            ) : null}
          </div>
          {error && (
            <div className="cb-status" role="alert">
              {error.ediQuestRequired
                ? 'Finish Edi-Quest before concept beats are available on this video.'
                : error.stillProcessing
                  ? 'This video is still being prepared. Concept beats will appear when it is ready.'
                  : error.status === 404
                    ? 'This video is not available.'
                    : error.message}
              {error.ediQuestRequired ? (
                <button type="button" className="btn" onClick={() => router.push('/edi-quest/intro')}>
                  Go to Edi-Quest
                </button>
              ) : error.stillProcessing ? null : (
                <button type="button" className="btn" onClick={onRetry}>
                  Try again
                </button>
              )}
            </div>
          )}
          <div className="player-stage">
            <div className="player-wrap">
              <LmsVideoPlayer
                {...playerProps}
                key={conceptFilm?.id || videoId || xray?.video.id || playerProps.title}
                title={conceptFilm?.title || playerProps.title}
                posterUrl={conceptFilm?.posterUrl || xray?.video.posterUrl || playerProps.posterUrl}
                hlsUrl={
                  conceptFilm
                    ? conceptFilm.hlsUrl
                    : xray?.video.hlsUrl || (!xray ? playerProps.hlsUrl : undefined)
                }
                playbackUrl={
                  conceptFilm
                    ? conceptFilm.playbackUrl
                    : xray?.video.playbackUrl || (!xray ? playerProps.playbackUrl : undefined)
                }
                embedUrl={
                  conceptFilm
                    ? conceptFilm.embedUrl
                    : xray?.video.embedUrl || (!xray ? playerProps.embedUrl : undefined)
                }
                hlsSigned={conceptFilm ? conceptFilm.hlsSigned : xray?.video.hlsSigned ?? playerProps.hlsSigned}
                startSeconds={conceptFilm ? undefined : resumeAt ?? playerProps.startSeconds}
                playerControlsRef={controlsRef}
                fullscreenRootRef={appRef}
                onPlayback={onPlayback}
                overlay={
                  conceptFilm
                    ? paused
                      ? <div className="related-on-pause-dock">{relatedOverlay}</div>
                      : null
                    : overlay
                }
              />
            </div>
            {endRelated && endRelated.length > 0 ? (
              <RelatedCards
                title="More on what this video teaches"
                cards={endRelated}
                onShow={() => noteCarousel('end')}
                onOpen={(card) => openRelated(card, card.sharedConcepts[0]?.tIn ?? 0, 'end')}
              />
            ) : null}
          </div>

          <div className="lanes">
            <div className="lanes-head">
              <span className="t">
                Concept beats · {beats.length} across {subjects.length} subjects
              </span>
              <span className="t">
                {fmtClock(time)} / {fmtClock(duration)}
              </span>
            </div>

            <div className="lane-row">
              <div className="lane-name" style={{ color: '#C4C9E8' }}>Checkpoints</div>
              <div className="cp-track">
                {checkpoints.map((checkpoint) => (
                  <button
                    key={checkpoint.id}
                    type="button"
                    className="cp-flag"
                    style={{ left: pct(checkpoint.tAt) }}
                    title={`${checkpoint.title} · ${fmtClock(checkpoint.tAt)}`}
                    onClick={() => seek(Math.max(0, checkpoint.tAt - 0.25))}
                  >
                    ◆
                  </button>
                ))}
              </div>
            </div>

            {subjects.map((subject) => {
              const laneBeats = beats.filter((beat) => beat.subjectId === subject.id);
              const stacked = stackBeatsOnLane(laneBeats);
              const rows = stacked[0]?.rows ?? 1;
              return (
                <div className="lane-row" key={subject.id}>
                  <button
                    type="button"
                    className="lane-name"
                    style={{ color: hidden.has(subject.id) ? 'rgba(255,255,255,.35)' : subject.colorHex }}
                    onClick={() => toggleSubject(subject.id)}
                    title={`${subject.beatCount} beats · ${Math.round(subject.secondsTaught)}s`}
                  >
                    {subject.label}
                  </button>
                  <div
                    className={`lane-track${hidden.has(subject.id) ? ' dim' : ''}`}
                    style={{ background: subject.tintHex, height: rows * 22 }}
                  >
                    {stacked.map(({ beat, row }) => (
                      <button
                        key={beat.id}
                        type="button"
                        className={`beat-block${activeIds.has(beat.id) ? ' active' : ''}${
                          beat.scopeFlag && beat.scopeFlag !== 'AT_GRADE' ? ' above-grade' : ''
                        }`}
                        style={
                          {
                            left: pct(beat.tIn),
                            width: pct(Math.max(0.05, beat.tOut - beat.tIn)),
                            top: row * 22 + 2,
                            height: 18,
                            bottom: 'auto',
                            ['--c' as string]: subject.colorHex,
                          } as React.CSSProperties
                        }
                        title={`${subject.label} · ${beat.studentLabel}`}
                        onMouseEnter={() => emit('BEAT_MARKER_HOVER', { beatId: beat.id })}
                        onClick={() => seekFromRail(beat)}
                      />
                    ))}
                    <div className="playhead" style={{ left: pct(time) }} />
                  </div>
                </div>
              );
            })}

            <div className="lane-axis">
              <div />
              <div className="axis-inner">
                {ticks.map((tick) => (
                  <span key={tick} style={{ left: pct(tick) }}>
                    {fmtClock(tick)}
                  </span>
                ))}
              </div>
            </div>

            {(xray?.overlaps.length ?? 0) > 0 && (
              <div className="overlap-note">
                <b>{xray!.overlaps.length} moments teach more than one subject at once</b>
                {' — '}
                {xray!.overlaps.map((overlap) => `${overlap.label} (${overlap.seconds.toFixed(1)}s)`).join(' · ')}
              </div>
            )}
          </div>
        </div>

        <aside className="rail">
          <div className="rail-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'concepts'} onClick={() => setTab('concepts')}>
              Hidden concepts <span className="mono">({visible.length})</span>
            </button>
            <button type="button" role="tab" aria-selected={tab === 'transcript'} onClick={() => setTab('transcript')}>
              Transcript
            </button>
          </div>
          <div className="rail-body">
            {tab === 'concepts' ? (
              <>
                <div className="filters">
                  {subjects.map((subject) => {
                    const on = !hidden.has(subject.id);
                    return (
                      <button
                        key={subject.id}
                        type="button"
                        className="fchip"
                        data-on={on}
                        style={on ? { background: subject.colorHex } : undefined}
                        onClick={() => toggleSubject(subject.id)}
                      >
                        {subject.label}
                        <span className="n">{subject.beatCount}</span>
                      </button>
                    );
                  })}
                </div>
                {visible.length === 0 && checkpoints.length === 0 ? (
                  <p className="rail-empty">
                    {loading
                      ? 'Loading the timeline…'
                      : 'No concept beats are tagged on this video yet. The four subject lanes stay on the timeline so chips can appear when they are added.'}
                  </p>
                ) : (
                  <>
                    {checkpoints.map((checkpoint) => {
                      const subjectsHere = uniqueCheckpointSubjects(checkpoint);
                      const cached = gradeCache[checkpoint.id];
                      const completed = checkpoint.completed || finishedIds.has(checkpoint.id);
                      return (
                        <div
                          key={checkpoint.id}
                          className={`cprow${time >= checkpoint.tAt || completed ? ' ready' : ''}`}
                        >
                          <div className="cprow-head">
                            <span className="cpflag">◆</span>
                            <div style={{ flex: 1 }}>
                              <div className="cpkicker">
                                Checkpoint {checkpoint.ordinal} · {checkpoint.questionCount} questions
                              </div>
                              <div className="cptitle">{checkpoint.title}</div>
                            </div>
                            <span className="cptime">{fmtClock(checkpoint.tAt)}</span>
                          </div>
                          <div className="cpsubs">
                            {subjectsHere.map((subject) => (
                              <span key={subject.code} className="cpsub" style={{ background: subject.colorHex }}>
                                {subject.label}
                              </span>
                            ))}
                          </div>
                          {time < checkpoint.tAt && !completed ? (
                            <div className="cpnote">Unlocks when you reach {fmtClock(checkpoint.tAt)}</div>
                          ) : (
                            <button
                              type="button"
                              className="btn primary cpbtn"
                              onClick={() => {
                                controlsRef.current?.pause();
                                setDue(checkpoint);
                                setAnswers({});
                                setGrade(cached ?? null);
                                setGradeError(null);
                              }}
                            >
                              {completed
                                ? cached
                                  ? `Done ${cached.score}/${cached.total} · Review`
                                  : 'Completed'
                                : 'Start checkpoint'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                    {visible.map((beat) => (
                      <BeatCard
                        key={beat.id}
                        beat={beat}
                        active={activeIds.has(beat.id) || openBeatId === beat.id}
                        open={openBeatId === beat.id}
                        deviceLabel={deviceLabel(beat.teachingDevice)}
                        scopeLabel={scopeLabel(beat.scopeFlag)}
                        related={openBeatId === beat.id ? focusRelated : []}
                        onToggle={() => (openBeatId === beat.id ? closeCard() : openCard(beat, 'rail-list'))}
                        onPlay={() => seekFromRail(beat)}
                        onConceptVideo={(video) => playConceptVideo(video, beat.id)}
                        onLink={(link) => {
                          emit('EXPLORE_LINK_CLICKED', { beatId: beat.id, meta: { kind: link.kind, url: link.url } });
                          window.open(link.url, '_blank', 'noopener,noreferrer');
                        }}
                        onRelated={(card) => {
                          const match =
                            card.sharedConcepts.find((item) => item.conceptCode === beat.conceptCode) ||
                            card.sharedConcepts[0];
                          openRelated(card, match?.tIn ?? 0, 'card');
                        }}
                      />
                    ))}
                  </>
                )}
              </>
            ) : !xray?.transcript.length ? (
              <p className="rail-empty">Transcript lines appear here when this lesson has a tagged script.</p>
            ) : (
              xray.transcript.map((line) => (
                <button
                  key={line.id}
                  type="button"
                  className={`tline${activeLineIds.has(line.id) ? ' active' : ''}`}
                  onClick={() => {
                    seek(line.tIn);
                    emit('TRANSCRIPT_LINE_CLICKED', { tPlayhead: line.tIn, meta: { lineId: line.id } });
                  }}
                >
                  <span className="meta">
                    <span className="tm">{fmtClock(line.tIn)}</span>
                    <span className="tp">{line.topic || line.chapter}</span>
                  </span>
                  <p>{line.text}</p>
                </button>
              ))
            )}
          </div>
        </aside>
      </div>

      {due && (
        <div className="cp-modal">
          <div className={`cp-sheet${grade ? '' : ' has-skip'}`}>
            {!grade && (
              <button
                type="button"
                className="cp-skip"
                disabled={grading}
                onClick={() => {
                  emit('CHECKPOINT_SKIPPED', { meta: { checkpointId: due.id } });
                  setDue(null);
                  controlsRef.current?.play();
                }}
              >
                Skip
              </button>
            )}
            <p className="cpkicker">Checkpoint {due.ordinal}</p>
            <h3 style={{ fontSize: 22 }}>{due.title}</h3>
            <p style={{ color: '#5B5D85', fontSize: 14 }}>{due.blurb}</p>
            {!grade &&
              due.questions.map((question) => (
                <fieldset key={question.id} style={{ marginTop: 16, border: 0, padding: 0 }}>
                  <legend style={{ fontWeight: 600, fontSize: 14 }}>{question.stem}</legend>
                  <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                    {question.options.map((option, optionIndex) => (
                      <label key={`${question.id}-${optionIndex}`} style={{ display: 'flex', gap: 8, fontSize: 14 }}>
                        <input
                          type="radio"
                          name={`q-${question.id}`}
                          checked={answers[question.id]?.chosenIndex === optionIndex}
                          onChange={() =>
                            setAnswers((current) => ({
                              ...current,
                              [question.id]: {
                                chosenIndex: optionIndex,
                                startedAt: current[question.id]?.startedAt ?? Date.now(),
                                ms: Date.now() - (current[question.id]?.startedAt ?? Date.now()),
                              },
                            }))
                          }
                        />
                        {option}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            {grade && (
              <div style={{ marginTop: 16, display: 'grid', gap: 12 }}>
                <p style={{ margin: 0, fontSize: 16, fontWeight: 650 }}>
                  {grade.score} correct · {Math.max(0, grade.total - grade.score)} incorrect
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {grade.bySubject.lanes.map((row) => (
                    <span
                      key={row.subject.id || row.subject.label}
                      className="cpsub"
                      style={{ background: row.subject.colorHex, fontSize: 11 }}
                    >
                      {row.subject.label} {row.correct}/{row.total}
                    </span>
                  ))}
                  {grade.bySubject.withoutSubject && grade.bySubject.withoutSubject.total > 0 && (
                    <span className="cpsub" style={{ background: '#5B5D85', fontSize: 11 }}>
                      Other {grade.bySubject.withoutSubject.correct}/{grade.bySubject.withoutSubject.total}
                    </span>
                  )}
                </div>
              </div>
            )}
            {gradeError && <p className="cb-status">{gradeError}</p>}
            <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
              {!grade && (
                <button type="button" className="btn primary" disabled={grading} onClick={() => void submitCheckpoint()}>
                  {grading ? 'Checking…' : 'Submit'}
                </button>
              )}
              <button type="button" className="btn" onClick={() => setDue(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function uniqueRelatedVideos(
  related: XrayResponse['relatedVideos'] | undefined,
  currentId?: string,
): XrayResponse['relatedVideos'] {
  const seen = new Set<string>(currentId ? [currentId] : []);
  const take = (videos: XrayVideo[]) =>
    videos.filter((video) => {
      if (seen.has(video.id)) return false;
      seen.add(video.id);
      return true;
    });
  return {
    sameGrade: take(related?.sameGrade ?? []),
    otherGrade: take(related?.otherGrade ?? []),
    other: take(related?.other ?? []),
  };
}

function uniqueCheckpointSubjects(checkpoint: VideoCheckpoint) {
  const seen = new Map<string, { code: string; label: string; colorHex: string }>();
  for (const question of checkpoint.questions) {
    const subject = question.beat?.subject;
    if (!subject) continue;
    seen.set(subject.code, subject);
  }
  return [...seen.values()];
}

function BeatCard({
  beat,
  active,
  open,
  deviceLabel,
  scopeLabel,
  related,
  onToggle,
  onPlay,
  onConceptVideo,
  onLink,
  onRelated,
}: {
  beat: ConceptBeat;
  active: boolean;
  open: boolean;
  deviceLabel: string;
  scopeLabel: string;
  related: ConceptRelatedCard[];
  onToggle: () => void;
  onPlay: () => void;
  onConceptVideo: (video: XrayVideo) => void;
  onLink: (link: ConceptBeat['links'][number]) => void;
  onRelated: (card: ConceptRelatedCard) => void;
}) {
  return (
    <div
      id={`beat-${beat.id}`}
      className={`bcard${active ? ' active' : ''}`}
      style={{ ['--c' as string]: beat.subject.colorHex } as React.CSSProperties}
    >
      <button type="button" className="bcard-head" onClick={onToggle}>
        <span className="bcard-time">{fmtClock(beat.tIn)}</span>
        <span>
          <span className="bcard-sub">{beat.subject.label}</span>
          <h4>{beat.studentLabel}</h4>
          <span className="dev">{beat.conceptLabel}</span>
        </span>
      </button>
      {open && (
        <div className="bcard-body">
          {beat.thumbUrl && <img className="beat-thumb" src={beat.thumbUrl} alt="" />}
          {deviceLabel && <span className="dev">{deviceLabel}</span>}
          {beat.anchorSentence && (
            <div>
              <div className="kicker">Why is this here?</div>
              <div className="quote-src">“{beat.anchorSentence}”</div>
              {beat.chapterRef && <p className="cite">{beat.chapterRef}</p>}
            </div>
          )}
          {(scopeLabel || beat.depthNote) && beat.scopeFlag !== 'AT_GRADE' && (
            <p className="scope-note">
              {scopeLabel}
              {beat.depthNote ? ` — ${beat.depthNote}` : ''}
            </p>
          )}
          {beat.scopeFlag === 'AT_GRADE' && beat.depthNote && <p className="scope-note">{beat.depthNote}</p>}
          {beat.reflectionPrompt && <p className="reflect">{beat.reflectionPrompt}</p>}
          {beat.links.length > 0 && (
            <div className="link-row">
              {beat.links.map((link) => (
                <button key={link.id || link.url} type="button" className="btn" onClick={() => onLink(link)}>
                  {link.kind} · {link.label}
                </button>
              ))}
            </div>
          )}
          {beat.conceptVideos.length > 0 && (
            <div className="more-on">
              <div className="kicker">Concept video</div>
              {beat.conceptVideos.map((video) => (
                <button
                  key={video.id}
                  type="button"
                  className="related-card"
                  onClick={() => onConceptVideo(video)}
                >
                  {video.posterUrl && <img src={video.posterUrl} alt="" />}
                  <span>
                    <strong>{video.title}</strong>
                    <em>
                      {[video.gradeBand, video.surfaceSubject].filter(Boolean).join(' · ')}
                      {video.durationSec ? ` · ${fmtClock(video.durationSec)}` : ''}
                    </em>
                  </span>
                </button>
              ))}
            </div>
          )}
          <button type="button" className="btn" onClick={onPlay}>
            Play this moment
          </button>
          {related.length > 0 && (
            <div className="more-on">
              <div className="kicker">More on this</div>
              {related.map((card) => (
                <button key={card.videoId} type="button" className="related-card" onClick={() => onRelated(card)}>
                  {card.posterUrl && <img src={card.posterUrl} alt="" />}
                  <span>
                    <strong>{card.title}</strong>
                    <em>
                      {card.gradeBand || card.surfaceSubject || ''}
                      {card.sharedConcepts[0] ? ` · ${fmtClock(card.sharedConcepts[0].tIn)}` : ''}
                    </em>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function RelatedGroups({
  groups,
  playingId,
  onShow,
  onOpen,
  variant = 'strip',
}: {
  groups: { key: string; title: string; videos: XrayVideo[] }[];
  playingId?: string;
  onShow: (key: string) => void;
  onOpen: (video: XrayVideo) => void;
  variant?: 'strip' | 'overlay';
}) {
  const tiles = groups.flatMap((group) => group.videos.map((video) => ({ group: group.title, video })));
  const onShowRef = useRef(onShow);
  onShowRef.current = onShow;
  useEffect(() => {
    if (tiles.length) onShowRef.current('curated');
  }, [tiles.length]);
  if (!tiles.length) return null;
  const overlay = variant === 'overlay';
  return (
    <section
      className={overlay ? 'related-on-pause' : 'related-strip'}
      aria-label="Related videos"
    >
      <div className={overlay ? 'related-on-pause-head' : 'related-strip-head'}>
        <span>Related videos</span>
        {overlay ? null : <span>{tiles.length} to watch next</span>}
      </div>
      <div className={overlay ? 'related-on-pause-row' : 'related-strip-row'}>
        {tiles.map(({ group, video }) => (
          <button
            key={`${group}-${video.id}`}
            type="button"
            className={`related-tile${playingId === video.id ? ' is-playing' : ''}`}
            onClick={() => onOpen(video)}
          >
            <span className="related-thumb">
              {video.posterUrl ? (
                <img src={video.posterUrl} alt="" />
              ) : (
                <span className="related-fallback" aria-hidden>
                  {video.title.slice(0, 1)}
                </span>
              )}
              {video.durationSec ? <span className="related-dur">{fmtClock(video.durationSec)}</span> : null}
            </span>
            <strong>{video.title}</strong>
            {overlay ? null : (
              <em>{[group, video.gradeBand || video.surfaceSubject].filter(Boolean).join(' · ')}</em>
            )}
          </button>
        ))}
      </div>
    </section>
  );
}

function RelatedCards({
  title,
  cards,
  onShow,
  onOpen,
}: {
  title: string;
  cards: ConceptRelatedCard[];
  onShow: () => void;
  onOpen: (card: ConceptRelatedCard) => void;
}) {
  const onShowRef = useRef(onShow);
  onShowRef.current = onShow;
  useEffect(() => {
    onShowRef.current();
  }, [cards]);
  return (
    <section className="related-strip related-strip-more" aria-label={title}>
      <div className="related-strip-head">
        <span>{title}</span>
      </div>
      <div className="related-strip-row">
        {cards.map((card) => (
          <button key={card.videoId} type="button" className="related-tile" onClick={() => onOpen(card)}>
            <span className="related-thumb">
              {card.posterUrl ? (
                <img src={card.posterUrl} alt="" />
              ) : (
                <span className="related-fallback" aria-hidden>
                  {card.title.slice(0, 1)}
                </span>
              )}
              {card.durationSec ? <span className="related-dur">{fmtClock(card.durationSec)}</span> : null}
            </span>
            <strong>{card.title}</strong>
            <em>{card.gradeBand || ''}</em>
          </button>
        ))}
      </div>
    </section>
  );
}
