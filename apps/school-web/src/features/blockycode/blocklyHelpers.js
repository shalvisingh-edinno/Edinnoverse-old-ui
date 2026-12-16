/* Small Blockly-facing helpers used by App.jsx: XML save/load, starter/template
   loading, domain toolboxes, and live toolbox search-filtering. */
import * as Blockly from 'blockly';
import {
  GAMES_TOOLBOX_XML,
  HARDWARE_LOGIC_XML,
  ARDUINO_UNO_TOOLBOX_XML,
  STARTER_XML,
  GAME_TEMPLATES,
} from './toolboxAndTemplates.js';
import { getBoardById } from './boards/boardConfig.js';
import { registerScratchVariablesCategory } from './blocks/scratchDataBlocks.js';
import { registerArduinoVariablesCategory } from './blocks/arduinoVariables.js';
import { registerMyBlocksCategory } from './blocks/myBlocks.js';
import { polishToolboxUi } from './themes/toolboxUi.js';

/** Resolve toolbox XML for a creation domain. */
export function buildToolboxXml(creationId, boardId) {
  if (creationId === 'hardware') {
    const board = getBoardById(boardId);
    if (!board) return HARDWARE_LOGIC_XML;
    /* Arduino ships its own full toolbox so its categories mirror sketch
       structure instead of the Scratch control/operator set. */
    if (board.toolboxXml) return board.toolboxXml;
    return HARDWARE_LOGIC_XML.replace('</xml>', `${board.categoryXml}\n</xml>`);
  }
  // games, ai (for now), or unknown → Scratch / Games toolbox only
  return GAMES_TOOLBOX_XML;
}

export function applyCreationToolbox(creationId, boardId, workspace) {
  if (!workspace) return;
  /* Register dynamic-category callbacks before swapping the toolbox so
     custom="ARDUINO_VARIABLE" / SCRATCH_VARIABLE resolve on first open. */
  registerScratchVariablesCategory(workspace);
  registerArduinoVariablesCategory(workspace);
  registerMyBlocksCategory(workspace);
  workspace.updateToolbox(Blockly.utils.xml.textToDom(buildToolboxXml(creationId, boardId)));
  requestAnimationFrame(() => polishToolboxUi(workspace));
}

/** @deprecated Prefer applyCreationToolbox — kept for older call sites. */
export function applyBoardToolbox(boardId, workspace) {
  applyCreationToolbox(boardId ? 'hardware' : 'games', boardId, workspace);
}

export function loadXmlStringIntoWorkspace(xmlText, workspace){
  const dom = Blockly.utils.xml.textToDom(xmlText);
  workspace.clear();
  Blockly.Xml.domToWorkspace(dom, workspace);
  workspace.scrollCenter();
}

export function loadStarter(mode, workspace){
  loadXmlStringIntoWorkspace(STARTER_XML[mode] || STARTER_XML.blank, workspace);
}

export function loadTemplate(key, workspace){
  const xml = GAME_TEMPLATES[key];
  if (!xml) return;
  loadXmlStringIntoWorkspace(xml, workspace);
}

export function saveWorkspaceAsXmlFile(workspace, projectName){
  const dom = Blockly.Xml.workspaceToDom(workspace);
  const text = Blockly.Xml.domToPrettyText(dom);
  const blob = new Blob([text], { type: 'text/xml' });
  const link = document.createElement('a');
  const safe = String(projectName || 'Untitled project')
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 60) || 'Untitled-project';
  link.download = `${safe}.xml`;
  link.href = URL.createObjectURL(blob);
  link.click();
}

export function loadWorkspaceFromFile(file, workspace){
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const dom = Blockly.utils.xml.textToDom(ev.target.result);
        workspace.clear();
        Blockly.Xml.domToWorkspace(dom, workspace);
        resolve();
      } catch (err) { reject(err); }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

let cachedSearchDom = null;
let cachedSearchKey = undefined;

export function filterToolbox(term, workspace, creationId, boardId){
  term = term.trim().toLowerCase();
  const toolboxXml = buildToolboxXml(creationId, boardId);
  const cacheKey = `${creationId || 'games'}::${boardId || ''}`;
  if (!term){
    registerScratchVariablesCategory(workspace);
    registerArduinoVariablesCategory(workspace);
    registerMyBlocksCategory(workspace);
    workspace.updateToolbox(Blockly.utils.xml.textToDom(toolboxXml));
    requestAnimationFrame(() => polishToolboxUi(workspace));
    return;
  }
  if (cachedSearchKey !== cacheKey || !cachedSearchDom){
    cachedSearchDom = Blockly.utils.xml.textToDom(toolboxXml);
    cachedSearchKey = cacheKey;
  }
  const allBlocksXml = cachedSearchDom.querySelectorAll('block');
  const matches = [];
  allBlocksXml.forEach((b) => {
    const type = b.getAttribute('type');
    if (type && type.toLowerCase().indexOf(term) !== -1) matches.push(b.cloneNode(true));
  });
  if (!matches.length) return;
  // Blockly can't swap a category toolbox for a flat one, so results go in a single category.
  const wrapper = Blockly.utils.xml.createElement('xml');
  const category = Blockly.utils.xml.createElement('category');
  category.setAttribute('name', 'Search results');
  category.setAttribute('colour', '#4C97FF');
  matches.forEach((m) => category.appendChild(m));
  wrapper.appendChild(category);
  workspace.updateToolbox(wrapper);
  requestAnimationFrame(() => polishToolboxUi(workspace));
}
