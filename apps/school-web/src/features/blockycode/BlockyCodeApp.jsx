'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from '@edinnoverse/ui';
import Header from './components/Header.jsx';
import './styles.css';
import WorkspaceChrome from './components/WorkspaceChrome.jsx';
import CreationHome from './components/CreationHome.jsx';
import CreationStudioShell from './components/CreationStudioShell.jsx';
import BoardPicker from './components/BoardPicker.jsx';
import BoardEmbedPanel from './components/BoardEmbedPanel.jsx';
import AiTrainPanel from './components/AiTrainPanel.jsx';
import AiLab from './components/ai/AiLab.jsx';
import AiSharePreview from './components/ai/AiSharePreview.jsx';
import ArduinoUnoStage from './components/ArduinoUnoStage.jsx';
import BlocklyWorkspace from './components/BlocklyWorkspace.jsx';
import WorkspaceSerialMonitor from './components/WorkspaceSerialMonitor.jsx';
import OutputPanel from './components/OutputPanel.jsx';
import PlatformTutorial from './components/PlatformTutorial.jsx';
import SampleProjectsLibrary from './components/SampleProjectsLibrary.jsx';
import ArduinoUploadPanel from './components/ArduinoUploadPanel.jsx';
import { isTutorialDone } from './tutorial/tourSteps.js';
import { generateArduinoSketch } from './blocks/arduinoBlocks.js';
import { getCreationById } from './creation/creationCatalog.js';
import { readShareIdFromLocation, clearShareQuery } from './ai/modelShare.js';
import {
  applyDocumentTheme, applyWorkspaceTheme, isDarkThemePreferred, saveThemePreference,
} from './themes/blockyThemes.js';import {
  runProgram, stopProgram, on,
  setMousePos, setMouseDown, fireStageClick, fireSpriteClick, downloadScreenshot,
  hitTestSpriteAt, dragSpriteTo, switchToSpriteUI, isProgramRunning, getSpriteById,
  updateSpriteFollow, endSpriteFollow, isSpriteFollowing, setAiTrainerOpener,
  setSimBoard, resetRuntime, renderStage,
} from './engine/runtime.js';
import {
  loadStarter, saveWorkspaceAsXmlFile, loadWorkspaceFromFile,
  filterToolbox, applyCreationToolbox, loadXmlStringIntoWorkspace,
} from './blocklyHelpers.js';
import { getBoardById, getBoardStarterXml } from './boards/boardConfig.js';

let consoleLineId = 0;

/**
 * @param {{ onBack?: () => void, highlightedCreationId?: string | null, initialCreationId?: string | null }} props
 */
export default function BlockyCodeApp({ onBack, highlightedCreationId = null, initialCreationId = null }){
  const canvasRef = useRef(null);
  const workspaceRef = useRef(null);
  const initialPickDone = useRef(false);

  const [initError, setInitError] = useState(null);
  const [showCreationHome, setShowCreationHome] = useState(() => !getCreationById(initialCreationId));
  const [activeCreationId, setActiveCreationId] = useState(() =>
    getCreationById(initialCreationId) ? initialCreationId : null,
  );
  const [showBoardPicker, setShowBoardPicker] = useState(false);
  const [showAiTrainer, setShowAiTrainer] = useState(false);
  const [aiShareId, setAiShareId] = useState(() => readShareIdFromLocation());
  const [aiPendingSample, setAiPendingSample] = useState(null);
  const [selectedBoardId, setSelectedBoardId] = useState(null);
  const [showWelcomeTip, setShowWelcomeTip] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showSamples, setShowSamples] = useState(false);
  const [showArduinoUpload, setShowArduinoUpload] = useState(false);
  const [arduinoSketch, setArduinoSketch] = useState('');
  const [dark, setDark] = useState(() => isDarkThemePreferred());
  const [blockCount, setBlockCount] = useState(0);
  const [projectName, setProjectName] = useState('Untitled project');
  const [fps, setFps] = useState(0);
  const [coord, setCoord] = useState({ x: 0, y: 0 });
  const [consoleLines, setConsoleLines] = useState([]);
  const [codeText, setCodeText] = useState('');
  const [running, setRunning] = useState(false);

  const activeCreation = getCreationById(activeCreationId);
  const selectedBoard = getBoardById(selectedBoardId);
  const boardEmbedUrl = selectedBoard?.embedUrl || null;
  const showBoardEmbed = Boolean(boardEmbedUrl);
  const showUnoStage =
    activeCreationId === 'hardware' &&
    selectedBoard?.simulator === 'arduino-uno' &&
    !showBoardEmbed;
  const inBlocklyWorkspace = !showCreationHome && activeCreation?.workspace === 'blockly';
  const inStudioShell = !showCreationHome && activeCreation?.workspace === 'studio';
  const inAiLab = !showCreationHome && activeCreation?.workspace === 'ai-lab' && !aiShareId;
  useEffect(() => {
    const linkId = 'blockycode-nunito-font';
    if (!document.getElementById(linkId)) {
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800&display=swap';
      document.head.appendChild(link);
    }
    return () => {
      document.body.classList.remove('dark', 'stage-fs-open', 'tour-open');
      document.documentElement.style.colorScheme = '';
    };
  }, []);

  useEffect(() => {
    applyDocumentTheme(dark);
    try { renderStage(); } catch { /* stage may not be ready yet */ }
  }, [dark]);

  useEffect(() => {
    const offConsole = on('console', ({ msg, cls }) => {
      consoleLineId += 1;
      setConsoleLines((lines) => [...lines, { id: consoleLineId, msg, cls }]);
    });
    const offClear = on('consoleClear', () => setConsoleLines([]));
    const offCode = on('code', (code) => setCodeText(code));
    const offFps = on('fps', (f) => setFps(f));
    const offStarted = on('started', () => setShowWelcomeTip(false));
    return () => { offConsole(); offClear(); offCode(); offFps(); offStarted(); };
  }, []);

  /* The engine has no "stopped" event, so poll while the board view is up. */
  useEffect(() => {
    if (!showUnoStage) return undefined;
    const id = setInterval(() => setRunning(isProgramRunning()), 200);
    return () => clearInterval(id);
  }, [showUnoStage]);

  useEffect(() => {
    setAiTrainerOpener(() => setShowAiTrainer(true));
    return () => setAiTrainerOpener(null);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !inBlocklyWorkspace) return undefined;

    let dragId = null;
    let dragOffsetX = 0;
    let dragOffsetY = 0;
    let didDrag = false;
    let pointerDown = false;

    const canvasXY = (e) => {
      const r = canvas.getBoundingClientRect();
      const scaleX = canvas.width / r.width;
      const scaleY = canvas.height / r.height;
      return {
        cx: (e.clientX - r.left) * scaleX,
        cy: (e.clientY - r.top) * scaleY,
      };
    };

    /* Canvas pixels -> stage coordinates (centre origin, y up). */
    const toStage = (cx, cy) => ({ sx: cx - 200, sy: 200 - cy });

    const handleMove = (e) => {
      if (!canvas) return;
      const { cx, cy } = canvasXY(e);
      const r = canvas.getBoundingClientRect();
      const over =
        e.clientX >= r.left && e.clientX <= r.right &&
        e.clientY >= r.top && e.clientY <= r.bottom;

      if (over) {
        setMousePos(cx, cy);
        setCoord({ x: Math.round(cx - 200), y: Math.round(200 - cy) });
      }

      if (isSpriteFollowing() && !isProgramRunning()) {
        if (over) {
          updateSpriteFollow(cx, cy);
          canvas.style.cursor = 'move';
        }
        return;
      }

      if (pointerDown && dragId) {
        didDrag = true;
        const { sx, sy } = toStage(cx, cy);
        dragSpriteTo(dragId, sx - dragOffsetX, sy - dragOffsetY);
        canvas.style.cursor = 'grabbing';
      } else if (over) {
        const hitId = hitTestSpriteAt(cx, cy);
        canvas.style.cursor = hitId ? 'grab' : 'crosshair';
      }
    };

    const handleDown = (e) => {
      const running = isProgramRunning();
      if (!running && isSpriteFollowing()) {
        endSpriteFollow();
        return;
      }
      const { cx, cy } = canvasXY(e);
      const hitId = hitTestSpriteAt(cx, cy);
      pointerDown = true;
      didDrag = false;
      if (hitId) {
        dragId = hitId;
        const spr = getSpriteById(hitId);
        const { sx, sy } = toStage(cx, cy);
        dragOffsetX = sx - (spr?.x ?? 0);
        dragOffsetY = sy - (spr?.y ?? 0);
        /* Selecting a sprite mid-run would retarget key/message scripts. */
        if (!running) switchToSpriteUI(hitId);
        canvas.style.cursor = 'grabbing';
        e.preventDefault();
      } else {
        dragId = null;
        setMouseDown(true);
      }
    };

    const handleUp = () => {
      pointerDown = false;
      dragId = null;
      setMouseDown(false);
      canvas.style.cursor = 'crosshair';
    };

    const handleClick = (e) => {
      if (didDrag) { didDrag = false; return; }
      const { cx, cy } = canvasXY(e);
      const hitId = hitTestSpriteAt(cx, cy);
      if (hitId) fireSpriteClick(hitId);
      else fireStageClick(cx, cy);
    };

    canvas.addEventListener('pointerdown', handleDown);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    canvas.addEventListener('click', handleClick);

    return () => {
      canvas.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
      canvas.removeEventListener('click', handleClick);
    };
  }, [inBlocklyWorkspace]);

  useEffect(() => {
    if (!showCreationHome && inBlocklyWorkspace){
      setShowWelcomeTip(true);
      const id = setTimeout(() => setShowWelcomeTip(false), 4500);
      if (!isTutorialDone() && activeCreationId === 'games') {
        const tourId = setTimeout(() => setShowTutorial(true), 600);
        return () => {
          clearTimeout(id);
          clearTimeout(tourId);
        };
      }
      return () => clearTimeout(id);
    }
    return undefined;
  }, [showCreationHome, inBlocklyWorkspace, activeCreationId]);

  const handleWorkspaceReady = useCallback((ws, err) => {
    if (err){ setInitError(err); return; }
    workspaceRef.current = ws;
    applyWorkspaceTheme(ws, isDarkThemePreferred());
  }, []);

  const goHome = () => {
    stopProgram(true);
    setShowCreationHome(true);
    setActiveCreationId(null);
    setShowAiTrainer(false);
    setShowBoardPicker(false);
    setShowSamples(false);
    setShowArduinoUpload(false);
    setShowTutorial(false);
    setAiShareId(null);
    clearShareQuery();
  };

  const pickCreation = (creationId) => {
    const creation = getCreationById(creationId);
    if (!creation || creation.comingSoon) return;

    setActiveCreationId(creationId);
    setShowCreationHome(false);
    setProjectName(creation.title ? `My ${creation.title}` : 'Untitled project');

    if (creation.workspace === 'studio' || creation.workspace === 'ai-lab') return;

    const apply = () => {
      const ws = workspaceRef.current;
      if (!ws) return;

      if (creation.chooseBoard) {
        /* Blocks depend on the board, so ask before filling the toolbox. */
        setSelectedBoardId(null);
        setSimBoard(null);
        applyCreationToolbox(creationId, null, ws);
        ws.clear();
        setShowBoardPicker(true);
      } else if (creation.boardId) {
        setSelectedBoardId(creation.boardId);
        setSimBoard(creation.boardId);
        applyCreationToolbox(creationId, creation.boardId, ws);
        loadXmlStringIntoWorkspace(getBoardStarterXml(creation.boardId), ws);
      } else {
        setSelectedBoardId(null);
        setSimBoard(null);
        applyCreationToolbox(creationId, null, ws);
        loadStarter(creation.starterMode || 'blank', ws);
      }

      consoleLineId += 1;
      setConsoleLines((lines) => [
        ...lines,
        {
          id: consoleLineId,
          msg: `✨ ${creation.title} studio ready — Edinno gave you the right tools.`,
          cls: 'log',
        },
      ]);
    };

    if (workspaceRef.current) apply();
    else {
      let tries = 0;
      const timer = setInterval(() => {
        tries += 1;
        if (workspaceRef.current || tries > 40) {
          clearInterval(timer);
          apply();
        }
      }, 50);
    }
  };

  useEffect(() => {
    if (initialPickDone.current || !getCreationById(initialCreationId)) return;
    initialPickDone.current = true;
    pickCreation(initialCreationId);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open the requested creation once on mount
  }, []);

  const withWs = (fn) => () => { if (workspaceRef.current) fn(workspaceRef.current); };

  const handleClear = withWs((ws) => {
    const count = ws.getAllBlocks(false).length;
    if (!count) {
      toast.info('There are no blocks to clear.', 'Workspace is empty');
      return;
    }
    stopProgram(true);
    ws.clear();
    resetRuntime();
    try { ws.scrollCenter(); } catch { /* ignore */ }
    toast.success(
      `Removed ${count} block${count === 1 ? '' : 's'}. Click Undo to bring them back.`,
      'Workspace cleared',
    );
  });
  const handleSave = withWs((ws) => saveWorkspaceAsXmlFile(ws, projectName));
  const handleLoadFile = (file) => {
    if (!workspaceRef.current) return;
    const base = String(file.name || '').replace(/\.xml$/i, '').trim();
    if (base) setProjectName(base);
    loadWorkspaceFromFile(file, workspaceRef.current).catch((err) => alert('Could not load that file: ' + err.message));
  };
  const handleZoom = withWs((ws) => { ws.zoomToFit(); ws.scrollCenter(); });

  const handleSelectBoard = (boardId) => {
    const board = getBoardById(boardId);
    if (board?.comingSoon) return;

    setSelectedBoardId(boardId);
    setShowBoardPicker(false);

    /* External editor boards (Robospark → nerdeditor.com) skip in-app Blockly tools. */
    if (board?.embedUrl) {
      setSimBoard(null);
      consoleLineId += 1;
      setConsoleLines((lines) => [
        ...lines,
        { id: consoleLineId, msg: `🌐 Opening ${board.name} editor…`, cls: 'log' },
      ]);
      return;
    }

    setSimBoard(boardId);
    const ws = workspaceRef.current;
    if (!ws) return;
    applyCreationToolbox(activeCreationId || 'hardware', boardId, ws);
    if (boardId) {
      loadXmlStringIntoWorkspace(getBoardStarterXml(boardId), ws);
      if (board) {
        consoleLineId += 1;
        setConsoleLines((lines) => [
          ...lines,
          { id: consoleLineId, msg: `📟 Board selected: ${board.name} — board blocks added to toolbox.`, cls: 'log' },
        ]);
      }
    } else {
      consoleLineId += 1;
      setConsoleLines((lines) => [
        ...lines,
        { id: consoleLineId, msg: '📟 Board cleared — hardware block categories hidden.', cls: 'log' },
      ]);
    }
  };

  const handlePickSample = (project) => {
    if (activeCreationId === 'ai' || project?.modality) {
      if (project?.modality) setAiPendingSample(project);
      setShowSamples(false);
      return;
    }
    const ws = workspaceRef.current;
    if (!ws || !project?.xml) return;
    if (project.name) setProjectName(project.name);
    const boardId = project.boardId || null;
    if (boardId) {
      setSelectedBoardId(boardId);
      setSimBoard(boardId);
      applyCreationToolbox('hardware', boardId, ws);
    } else {
      applyCreationToolbox(activeCreationId || 'games', null, ws);
    }
    loadXmlStringIntoWorkspace(project.xml, ws);
    setShowSamples(false);
    consoleLineId += 1;
    setConsoleLines((lines) => [
      ...lines,
      {
        id: consoleLineId,
        msg: `📦 Loaded sample: ${project.name}${boardId ? ' — board tools ready. Press ▶ Run!' : ' — press ▶ Run!'}`,
        cls: 'log',
      },
    ]);
  };

  const toggleDark = () => {
    setDark((d) => {
      const next = !d;
      saveThemePreference(next);
      applyDocumentTheme(next);
      applyWorkspaceTheme(workspaceRef.current, next);
      try { renderStage(); } catch { /* ignore */ }
      return next;
    });
  };

  return (
    <div id="blockycode-root" className={'blockycode-root' + (dark ? ' dark' : '')}>
      {aiShareId && (
        <AiSharePreview
          shareId={aiShareId}
          onClose={() => {
            setAiShareId(null);
            clearShareQuery();
            setShowCreationHome(true);
            setActiveCreationId(null);
          }}
        />
      )}

      {!aiShareId && showCreationHome && (
        <CreationHome
          onPick={pickCreation}
          dark={dark}
          onToggleDark={toggleDark}
          onLeave={onBack}
          highlightedId={highlightedCreationId}
        />
      )}
      {!aiShareId && inStudioShell && (
        <CreationStudioShell creationId={activeCreationId} onBackHome={goHome} onLeave={onBack} />
      )}
      {!aiShareId && inAiLab && (
        <AiLab
          onBackHome={goHome}
          onLeave={onBack}
          onOpenTutorial={() => setShowTutorial(true)}
          onOpenSamples={() => setShowSamples(true)}
          pendingSample={aiPendingSample}
          onPendingSampleHandled={() => setAiPendingSample(null)}
          projectName={projectName}
          onProjectNameChange={setProjectName}
        />
      )}

      {!aiShareId && (inAiLab || inBlocklyWorkspace) && (
        <>
          <PlatformTutorial
            open={showTutorial}
            onClose={() => setShowTutorial(false)}
            domain={activeCreationId || 'games'}
          />
          <SampleProjectsLibrary
            open={showSamples}
            onClose={() => setShowSamples(false)}
            onPick={handlePickSample}
            domain={activeCreationId || 'games'}
          />
        </>
      )}

      <div
        className={'app-workspace-root' + (inBlocklyWorkspace && !aiShareId ? ' is-active' : ' is-hidden')}
        aria-hidden={!inBlocklyWorkspace || !!aiShareId}
      >
        {initError && (
          <div id="cdn-fail-banner" className="show">
            ⚠️ Could not start the Blockly workspace ({initError.message}). Try reloading the page.
          </div>
        )}
        <BoardPicker
          open={showBoardPicker}
          selectedBoardId={selectedBoardId}
          onSelect={handleSelectBoard}
          onClose={() => {
            setShowBoardPicker(false);
            /* Hardware needs a board to have any blocks at all. */
            if (activeCreationId === 'hardware' && !selectedBoardId) goHome();
          }}
        />
        <AiTrainPanel open={showAiTrainer} onClose={() => setShowAiTrainer(false)} />
        <ArduinoUploadPanel
          open={showArduinoUpload}
          onClose={() => setShowArduinoUpload(false)}
          sketch={arduinoSketch}
          boardName={selectedBoard?.name || ''}
        />

        <Header
          creationTitle={activeCreation?.title}
          onHome={goHome}
          onBack={onBack}
          projectName={projectName}
          onProjectNameChange={setProjectName}
          onSave={handleSave}
          onLoadFile={handleLoadFile}
          onOpenArduinoUpload={() => {
            setArduinoSketch(generateArduinoSketch(workspaceRef.current) || '');
            setShowArduinoUpload(true);
          }}
          showHardwareTools={activeCreationId === 'hardware' && !showBoardEmbed}
          dark={dark}
          onToggleDark={toggleDark}
        />

        {showBoardEmbed ? (
          <main id="app-body" className="is-board-embed">
            <BoardEmbedPanel
              src={boardEmbedUrl}
              title="Nerd Editor"
              boardName={selectedBoard?.name || 'Edinno Robospark'}
            />
          </main>
        ) : (
          <main id="app-body">
            <div id="workspace-panel">
              <WorkspaceChrome
                onHome={goHome}
                onUndo={withWs((ws) => ws.undo(false))}
                onRedo={withWs((ws) => ws.undo(true))}
                onZoom={handleZoom}
                onScreenshot={downloadScreenshot}
                onOpenTutorial={() => setShowTutorial(true)}
                onOpenSamples={() => setShowSamples(true)}
              />
              <div className="workspace-body">
                <div className="workspace-toolbox-search" data-tour="search">
                  <span aria-hidden="true">🔎</span>
                  <input
                    type="text"
                    placeholder="Search blocks…"
                    aria-label="Search toolbox blocks"
                    onChange={(e) => {
                      if (workspaceRef.current) {
                        filterToolbox(e.target.value, workspaceRef.current, activeCreationId || 'games', selectedBoardId);
                      }
                    }}
                  />
                </div>
                <div className="workspace-meta">
                  <span className="workspace-block-count" id="block-count-badge">{blockCount} blocks</span>
                  <button
                    type="button"
                    className="workspace-clear-btn"
                    data-tour="clear"
                    onClick={handleClear}
                    aria-label="Clear all blocks"
                  >
                    Clear all blocks
                  </button>
                </div>
                <BlocklyWorkspace canvasRef={canvasRef} onReady={handleWorkspaceReady} onBlockCountChange={setBlockCount} />
                {showUnoStage && <WorkspaceSerialMonitor />}
              </div>
            </div>

            <OutputPanel
              canvasRef={canvasRef}
              showWelcomeTip={showWelcomeTip}
              fps={fps}
              coord={coord}
              consoleLines={consoleLines}
              codeText={codeText}
              onRun={runProgram}
              onStop={() => stopProgram(true)}
              showDevPanels={false}
              hardwareStage={
                showUnoStage
                  ? (
                    <ArduinoUnoStage
                      running={running}
                      workspaceRef={workspaceRef}
                      blockCount={blockCount}
                    />
                  )
                  : null
              }
            />
          </main>
        )}
      </div>
    </div>
  );
}
