import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  SFCheck,
  SFCode,
  SFCopy,
  SFDoc,
  SFDownload,
  SFFileJson,
  SFLink,
  SFPhoto,
  SFPrinter,
  SFUpload,
  SFVector,
  SFX,
} from '../icons/AppleIcons';
import { AnimatePresence, motion } from 'motion/react';
import { useWorkspace } from '../../store/workspaceStore';
import {
  downloadTextFile,
  exportBoardToMarkdown,
  exportBoardToPng,
  exportBoardToSvg,
  exportWorkspaceToJson,
  parseImportedWorkspaceJson,
} from '../../utils/export';
import { encodeSharePayload } from '../../utils/share';

interface ExportShareModalProps {
  open: boolean;
  initialTab?: 'export' | 'share';
  onClose: () => void;
}

export const ExportShareModal: React.FC<ExportShareModalProps> = ({
  open,
  initialTab = 'export',
  onClose,
}) => {
  const { workspace, activeBoard, selectedCardIds, replaceWorkspace, showToast } = useWorkspace();
  const [tab, setTab] = useState<'export' | 'share'>(initialTab);
  const [exportScope, setExportScope] = useState<'board' | 'selection'>('board');
  const [exportScale, setExportScale] = useState<1 | 2 | 3 | 4>(2);
  const [bgMode, setBgMode] = useState<'board' | 'white' | 'transparent'>('board');
  const [includeGrid, setIncludeGrid] = useState<boolean>(activeBoard.showGrid);
  const [includeArrows, setIncludeArrows] = useState<boolean>(true);
  const [exportingPng, setExportingPng] = useState(false);
  const [exportingSvg, setExportingSvg] = useState(false);
  const [anyoneCanView, setAnyoneCanView] = useState(true);
  const [allowDuplicate, setAllowDuplicate] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setIncludeGrid(activeBoard.showGrid);
      setExportScope(selectedCardIds.length > 0 ? 'selection' : 'board');
    }
  }, [open, initialTab, activeBoard.showGrid, selectedCardIds.length]);

  const shareInfo = useMemo(() => {
    if (!open) return { url: '', tooLarge: false };
    return encodeSharePayload(activeBoard, workspace.cards, workspace.connections);
  }, [open, activeBoard, workspace.cards, workspace.connections]);

  const slug =
    activeBoard.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'atelier-board';

  const onlyIds =
    exportScope === 'selection' && selectedCardIds.length > 0 ? selectedCardIds : undefined;

  const embedHtml = `<iframe src="${shareInfo.url}" width="100%" height="640" style="border:1px solid rgba(0,0,0,0.08);border-radius:16px;" allowfullscreen></iframe>`;

  const copyText = (key: string, value: string, msg: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    showToast(msg);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleExportPng = async () => {
    try {
      setExportingPng(true);
      const blob = await exportBoardToPng(
        activeBoard,
        workspace.cards,
        workspace.connections,
        workspace.theme === 'dark',
        {
          scale: exportScale,
          backgroundMode: bgMode,
          includeGrid,
          includeConnections: includeArrows,
          onlyCardIds: onlyIds,
        }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${slug}${onlyIds ? '-selection' : ''}-${exportScale}x.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`Exported ${exportScale}x PNG`);
    } catch {
      showToast('Failed to export PNG');
    } finally {
      setExportingPng(false);
    }
  };

  const handleExportSvg = async () => {
    try {
      setExportingSvg(true);
      const svg = await exportBoardToSvg(
        activeBoard,
        workspace.cards,
        workspace.connections,
        workspace.theme === 'dark',
        {
          backgroundMode: bgMode,
          includeGrid,
          includeConnections: includeArrows,
          onlyCardIds: onlyIds,
        }
      );
      downloadTextFile(`${slug}${onlyIds ? '-selection' : ''}.svg`, svg, 'image/svg+xml;charset=utf-8');
      showToast('Exported Vector SVG');
    } catch {
      showToast('Failed to export SVG');
    } finally {
      setExportingSvg(false);
    }
  };

  const handleExportMarkdown = () => {
    const md = exportBoardToMarkdown(activeBoard, workspace.cards, onlyIds);
    downloadTextFile(`${slug}${onlyIds ? '-selection' : ''}.md`, md, 'text/markdown;charset=utf-8');
    showToast('Exported Markdown document');
  };

  const handleExportJson = async () => {
    const json = await exportWorkspaceToJson(workspace);
    downloadTextFile(`atelier-workspace-backup.json`, json, 'application/json');
    showToast('Exported workspace JSON backup');
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const restored = await parseImportedWorkspaceJson(text);
      replaceWorkspace(restored);
      showToast('Workspace restored from backup');
      onClose();
    } catch {
      showToast('Invalid JSON backup file');
    }
  };

  const handlePrint = () => {
    onClose();
    window.setTimeout(() => {
      window.print();
    }, 120);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onPointerDown={onClose}
          className="no-print fixed inset-0 z-50 bg-black/35 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onPointerDown={(e) => e.stopPropagation()}
            className="font-sf-pro w-full max-w-xl rounded-2xl bg-white/85 dark:bg-[#1C1C1E]/90 backdrop-blur-2xl backdrop-saturate-180 border border-black/[0.08] dark:border-white/[0.12] shadow-[0_24px_64px_rgba(0,0,0,0.24)] overflow-hidden max-h-[90vh] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08] shrink-0">
              <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-[#E5E5EA]/80 dark:bg-[#2C2C2E]">
                <button
                  type="button"
                  onClick={() => setTab('export')}
                  className={`font-sf-compact px-4 py-1.5 rounded-full text-[12.5px] font-medium transition-colors ${
                    tab === 'export'
                      ? 'bg-white dark:bg-[#3A3A3C] text-[#1D1D1F] dark:text-white shadow-2xs'
                      : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-white'
                  }`}
                >
                  Export
                </button>
                <button
                  type="button"
                  onClick={() => setTab('share')}
                  className={`font-sf-compact px-4 py-1.5 rounded-full text-[12.5px] font-medium transition-colors ${
                    tab === 'share'
                      ? 'bg-white dark:bg-[#3A3A3C] text-[#1D1D1F] dark:text-white shadow-2xs'
                      : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-white'
                  }`}
                >
                  Share Link
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#6E6E73] dark:text-[#98989D] transition-colors"
              >
                <SFX className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            {tab === 'export' ? (
              <div className="p-5 space-y-4 overflow-y-auto atelier-scroll">
                {/* Export Controls */}
                <div className="p-3.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08] space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-sf-compact text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                      Scope
                    </span>
                    <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
                      <button
                        type="button"
                        onClick={() => setExportScope('board')}
                        className={`px-3 py-1 rounded-full font-sf-compact text-[11.5px] font-medium transition-colors ${
                          exportScope === 'board'
                            ? 'bg-white dark:bg-[#3A3A3C] text-[#1D1D1F] dark:text-white shadow-2xs'
                            : 'text-[#6E6E73] dark:text-[#98989D]'
                        }`}
                      >
                        Entire Board
                      </button>
                      <button
                        type="button"
                        disabled={selectedCardIds.length === 0}
                        onClick={() => setExportScope('selection')}
                        className={`px-3 py-1 rounded-full font-sf-compact text-[11.5px] font-medium transition-colors disabled:opacity-40 ${
                          exportScope === 'selection'
                            ? 'bg-white dark:bg-[#3A3A3C] text-[#1D1D1F] dark:text-white shadow-2xs'
                            : 'text-[#6E6E73] dark:text-[#98989D]'
                        }`}
                      >
                        Selection ({selectedCardIds.length})
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="font-sf-compact text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                      PNG Resolution
                    </span>
                    <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
                      {([1, 2, 3, 4] as const).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setExportScale(s)}
                          className={`px-2.5 py-1 rounded-full font-sf-mono text-[11px] font-medium transition-colors ${
                            exportScale === s
                              ? 'bg-white dark:bg-[#3A3A3C] text-[#1D1D1F] dark:text-white shadow-2xs'
                              : 'text-[#6E6E73] dark:text-[#98989D]'
                          }`}
                        >
                          {s}x
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="font-sf-compact text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                      Background
                    </span>
                    <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
                      {(
                        [
                          { id: 'board', label: 'Board' },
                          { id: 'white', label: 'White' },
                          { id: 'transparent', label: 'Transparent' },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setBgMode(m.id)}
                          className={`px-2.5 py-1 rounded-full font-sf-compact text-[11.5px] font-medium transition-colors ${
                            bgMode === m.id
                              ? 'bg-white dark:bg-[#3A3A3C] text-[#1D1D1F] dark:text-white shadow-2xs'
                              : 'text-[#6E6E73] dark:text-[#98989D]'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="font-sf-compact text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                      Include Layers
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIncludeGrid((v) => !v)}
                        className={`px-3 py-1 rounded-full font-sf-compact text-[11.5px] font-medium border transition-colors ${
                          includeGrid
                            ? 'bg-[#1D1D1F] text-white dark:bg-white dark:text-[#1D1D1F] border-transparent'
                            : 'bg-white dark:bg-[#2C2C2E] border-black/[0.08] dark:border-white/[0.1] text-[#6E6E73]'
                        }`}
                      >
                        Dot Grid
                      </button>
                      <button
                        type="button"
                        onClick={() => setIncludeArrows((v) => !v)}
                        className={`px-3 py-1 rounded-full font-sf-compact text-[11.5px] font-medium border transition-colors ${
                          includeArrows
                            ? 'bg-[#1D1D1F] text-white dark:bg-white dark:text-[#1D1D1F] border-transparent'
                            : 'bg-white dark:bg-[#2C2C2E] border-black/[0.08] dark:border-white/[0.1] text-[#6E6E73]'
                        }`}
                      >
                        Arrows
                      </button>
                    </div>
                  </div>
                </div>

                {/* Format Buttons in Logical Order */}
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={exportingPng}
                    onClick={handleExportPng}
                    className="w-full p-3.5 rounded-2xl border border-black/[0.07] dark:border-white/[0.1] hover:border-[#007AFF] dark:hover:border-[#0A84FF] hover:bg-white dark:hover:bg-[#2C2C2E] flex items-center justify-between text-left transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] flex items-center justify-center text-[#007AFF] dark:text-[#0A84FF]">
                        <SFPhoto className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[13.5px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                          {exportingPng ? `Rendering ${exportScale}x PNG…` : `Export PNG Image (${exportScale}x)`}
                        </p>
                        <p className="font-sf-compact text-[12px] text-[#6E6E73] dark:text-[#98989D]">
                          High-resolution raster export with custom surface & grid
                        </p>
                      </div>
                    </div>
                    <SFDownload className="w-4 h-4 text-[#8E8E93]" />
                  </button>

                  <button
                    type="button"
                    disabled={exportingSvg}
                    onClick={handleExportSvg}
                    className="w-full p-3.5 rounded-2xl border border-black/[0.07] dark:border-white/[0.1] hover:border-[#007AFF] dark:hover:border-[#0A84FF] hover:bg-white dark:hover:bg-[#2C2C2E] flex items-center justify-between text-left transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] flex items-center justify-center text-[#007AFF] dark:text-[#0A84FF]">
                        <SFVector className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[13.5px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                          {exportingSvg ? 'Generating Vector SVG…' : 'Export Vector Graphic (.svg)'}
                        </p>
                        <p className="font-sf-compact text-[12px] text-[#6E6E73] dark:text-[#98989D]">
                          Infinite resolution vector output for Figma or Illustrator
                        </p>
                      </div>
                    </div>
                    <SFDownload className="w-4 h-4 text-[#8E8E93]" />
                  </button>

                  <button
                    type="button"
                    onClick={handlePrint}
                    className="w-full p-3.5 rounded-2xl border border-black/[0.07] dark:border-white/[0.1] hover:border-[#007AFF] dark:hover:border-[#0A84FF] hover:bg-white dark:hover:bg-[#2C2C2E] flex items-center justify-between text-left transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] flex items-center justify-center text-[#007AFF] dark:text-[#0A84FF]">
                        <SFPrinter className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[13.5px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                          Print / Save as PDF
                        </p>
                        <p className="font-sf-compact text-[12px] text-[#6E6E73] dark:text-[#98989D]">
                          Clean landscape editorial layout for PDF printing
                        </p>
                      </div>
                    </div>
                    <SFDownload className="w-4 h-4 text-[#8E8E93]" />
                  </button>

                  <button
                    type="button"
                    onClick={handleExportMarkdown}
                    className="w-full p-3.5 rounded-2xl border border-black/[0.07] dark:border-white/[0.1] hover:border-[#007AFF] dark:hover:border-[#0A84FF] hover:bg-white dark:hover:bg-[#2C2C2E] flex items-center justify-between text-left transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] flex items-center justify-center text-[#007AFF] dark:text-[#0A84FF]">
                        <SFDoc className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[13.5px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                          Export Markdown (.md)
                        </p>
                        <p className="font-sf-compact text-[12px] text-[#6E6E73] dark:text-[#98989D]">
                          Structured notes, columns, checklists, and links
                        </p>
                      </div>
                    </div>
                    <SFDownload className="w-4 h-4 text-[#8E8E93]" />
                  </button>
                </div>

                <div className="pt-2.5 border-t border-black/[0.06] dark:border-white/[0.08] grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="font-sf-compact px-3 py-2.5 rounded-full border border-black/[0.08] dark:border-white/[0.1] hover:bg-[#F2F2F7] dark:hover:bg-[#2C2C2E] flex items-center justify-center gap-2 text-[12.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors"
                  >
                    <SFFileJson className="w-4 h-4 text-[#6E6E73] dark:text-[#98989D]" />
                    Backup All (.json)
                  </button>
                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="font-sf-compact px-3 py-2.5 rounded-full border border-black/[0.08] dark:border-white/[0.1] hover:bg-[#F2F2F7] dark:hover:bg-[#2C2C2E] flex items-center justify-center gap-2 text-[12.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors"
                  >
                    <SFUpload className="w-4 h-4 text-[#6E6E73] dark:text-[#98989D]" />
                    Restore (.json)
                  </button>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImportJson(f);
                    }}
                  />
                </div>
              </div>
            ) : (
              <div className="p-5 space-y-4">
                <div className="space-y-2">
                  <label className="flex items-center justify-between p-3 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E] border border-black/[0.06] dark:border-white/[0.08] cursor-pointer">
                    <span className="text-[13px] text-[#1D1D1F] dark:text-[#F5F5F7]">
                      Anyone with link can view
                    </span>
                    <input
                      type="checkbox"
                      checked={anyoneCanView}
                      onChange={(e) => setAnyoneCanView(e.target.checked)}
                      className="accent-[#007AFF] dark:accent-[#0A84FF] w-4 h-4"
                    />
                  </label>
                  <label className="flex items-center justify-between p-3 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E] border border-black/[0.06] dark:border-white/[0.08] cursor-pointer">
                    <span className="text-[13px] text-[#1D1D1F] dark:text-[#F5F5F7]">
                      Allow duplicating template
                    </span>
                    <input
                      type="checkbox"
                      checked={allowDuplicate}
                      onChange={(e) => setAllowDuplicate(e.target.checked)}
                      className="accent-[#007AFF] dark:accent-[#0A84FF] w-4 h-4"
                    />
                  </label>
                </div>

                {anyoneCanView ? (
                  <>
                    <div>
                      <p className="font-sf-compact text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D] mb-1.5 flex items-center gap-1.5">
                        <SFLink className="w-3.5 h-3.5" />
                        Read-only Snapshot Link (opens directly in a new tab)
                      </p>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          readOnly
                          value={shareInfo.url}
                          className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-[#F2F2F7] dark:bg-[#121214] font-sf-mono text-[11.5px] text-[#3A3A3C] dark:text-[#D1D1D6]"
                        />
                        <button
                          type="button"
                          onClick={() => copyText('url', shareInfo.url, 'Share link copied')}
                          className="font-sf-compact px-3.5 py-2 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white text-[12px] font-medium flex items-center gap-1.5 shrink-0 hover:opacity-90 transition-opacity"
                        >
                          {copiedKey === 'url' ? (
                            <SFCheck className="w-3.5 h-3.5" />
                          ) : (
                            <SFCopy className="w-3.5 h-3.5" />
                          )}
                          {copiedKey === 'url' ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                      {shareInfo.tooLarge && (
                        <p className="mt-1 font-sf-compact text-[11px] text-[#FF9500]">
                          Board is large; consider exporting a .json backup for full fidelity.
                        </p>
                      )}
                    </div>

                    <div>
                      <p className="font-sf-compact text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D] mb-1.5 flex items-center gap-1.5">
                        <SFCode className="w-3.5 h-3.5" />
                        Embed HTML
                      </p>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          readOnly
                          value={embedHtml}
                          className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-[#F2F2F7] dark:bg-[#121214] font-sf-mono text-[11.5px] text-[#3A3A3C] dark:text-[#D1D1D6]"
                        />
                        <button
                          type="button"
                          onClick={() => copyText('embed', embedHtml, 'Embed HTML copied')}
                          className="font-sf-compact px-3.5 py-2 rounded-full border border-black/[0.08] dark:border-white/[0.1] text-[12px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center gap-1.5 shrink-0 hover:bg-[#F2F2F7] dark:hover:bg-[#2C2C2E] transition-colors"
                        >
                          {copiedKey === 'embed' ? (
                            <SFCheck className="w-3.5 h-3.5 text-[#34C759]" />
                          ) : (
                            <SFCode className="w-3.5 h-3.5" />
                          )}
                          Copy
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-[12.5px] text-[#6E6E73] dark:text-[#98989D] p-3 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E]">
                    Public link sharing is disabled. Enable &ldquo;Anyone with link can view&rdquo; to generate a shareable URL.
                  </p>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
