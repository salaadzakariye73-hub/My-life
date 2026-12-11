import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Highlighter,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { Button, Modal, TextArea, Input } from './ui/DesignSystem';
import { loadFileBlobOfflineFirst } from '../lib/syncEngine';
import { useLifeOS } from '../context/LifeOSContext';
import type { LearningMaterial } from '../shared/types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface Props {
  material: LearningMaterial | null;
  onClose: () => void;
  onAskAI?: (material: LearningMaterial) => void;
}

export const DocumentReaderModal: React.FC<Props> = ({ material, onClose, onAskAI }) => {
  const { user, dict, saveRecord, notify } = useLifeOS();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [textBody, setTextBody] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [zoom, setZoom] = useState(1.2);
  const [bookmarks, setBookmarks] = useState<number[]>([]);
  const [readingNotes, setReadingNotes] = useState('');
  const [highlightText, setHighlightText] = useState('');

  useEffect(() => {
    if (!material || !user) return;
    setPage(material.lastPage && material.lastPage > 0 ? material.lastPage : 1);
    setTotalPages(material.totalPages || 1);
    setBookmarks(material.bookmarks || []);
    setReadingNotes(material.readingNotes || '');
    setPdfDoc(null);
    setImageUrl(null);
    setTextBody(material.inlineText || null);
    setError(null);

    if (!material.fileId) return;

    let revokedUrl: string | null = null;
    setLoading(true);
    void (async () => {
      try {
        const res = await loadFileBlobOfflineFirst(user.uid, material.fileId!, true, false);
        if (!res) {
          setError('File unavailable offline. Connect to internet to download and cache it.');
          return;
        }
        if (res.mimeType === 'application/pdf' || material.fileName?.toLowerCase().endsWith('.pdf')) {
          const buf = await res.blob.arrayBuffer();
          const doc = await pdfjsLib.getDocument({ data: buf }).promise;
          setPdfDoc(doc);
          setTotalPages(doc.numPages);
          const resume = material.lastPage && material.lastPage <= doc.numPages ? material.lastPage : 1;
          setPage(resume);
        } else if (res.mimeType.startsWith('image/')) {
          revokedUrl = URL.createObjectURL(res.blob);
          setImageUrl(revokedUrl);
        } else {
          const txt = await res.blob.text();
          setTextBody(txt);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to open document.');
      } finally {
        setLoading(false);
      }
    })();

    return () => {
      if (revokedUrl) URL.revokeObjectURL(revokedUrl);
    };
  }, [material, user]);

  // Render active PDF page onto canvas
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;
    void (async () => {
      try {
        const pdfPage = await pdfDoc.getPage(page);
        if (cancelled || !canvasRef.current) return;
        const viewport = pdfPage.getViewport({ scale: zoom });
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        await pdfPage.render({ canvasContext: ctx, viewport, canvas }).promise;
      } catch (err) {
        console.warn('PDF page render error:', err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, page, zoom]);

  if (!material) return null;

  const persistReaderState = async (patch: Partial<LearningMaterial>) => {
    await saveRecord('materials', {
      ...material,
      lastPage: page,
      totalPages,
      bookmarks,
      readingNotes,
      ...patch,
    });
  };

  const toggleBookmark = async () => {
    const next = bookmarks.includes(page)
      ? bookmarks.filter((p) => p !== page)
      : [...bookmarks, page].sort((a, b) => a - b);
    setBookmarks(next);
    await persistReaderState({ bookmarks: next });
    notify(dict.common.savedSuccess, 'success');
  };

  const addHighlight = async () => {
    if (!highlightText.trim()) return;
    const next = [
      ...(material.highlights || []),
      { id: `${Date.now()}`, page, text: highlightText.trim().slice(0, 500) },
    ];
    await persistReaderState({ highlights: next });
    setHighlightText('');
    notify(dict.common.savedSuccess, 'success');
  };

  const handleSaveNotes = async () => {
    await persistReaderState({ readingNotes, lastPage: page, totalPages });
    notify(dict.common.savedSuccess, 'success');
  };

  const handleClose = async () => {
    await persistReaderState({ lastPage: page, totalPages, readingNotes });
    onClose();
  };

  return (
    <Modal
      open={Boolean(material)}
      onClose={() => void handleClose()}
      title={material.title}
      subtitle={`${material.fileType} · ${material.fileName || 'Note'}`}
      maxWidth="xl"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Document Viewport */}
        <div className="lg:col-span-8 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-3 py-2">
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="font-mono text-xs px-2">
                {dict.education.page} {page} / {totalPages}
              </span>
              <Button
                size="sm"
                variant="secondary"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex items-center gap-1.5">
              <Button size="sm" variant="secondary" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(1)))}>
                <ZoomOut className="w-4 h-4" />
              </Button>
              <span className="font-mono text-xs w-12 text-center">{Math.round(zoom * 100)}%</span>
              <Button size="sm" variant="secondary" onClick={() => setZoom((z) => Math.min(2.4, +(z + 0.2).toFixed(1)))}>
                <ZoomIn className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant={bookmarks.includes(page) ? 'primary' : 'secondary'}
                onClick={() => void toggleBookmark()}
              >
                <Bookmark className="w-3.5 h-3.5" />
                {dict.education.bookmarkPage}
              </Button>
            </div>
          </div>

          <div className="min-h-[360px] max-h-[60vh] overflow-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 flex items-start justify-center p-4">
            {loading ? (
              <p className="text-sm text-slate-500 py-16">{dict.common.loading}</p>
            ) : error ? (
              <p className="text-sm text-amber-600 dark:text-amber-400 py-16 text-center max-w-md">{error}</p>
            ) : pdfDoc ? (
              <canvas ref={canvasRef} className="shadow-md max-w-full h-auto bg-white" />
            ) : imageUrl ? (
              <img src={imageUrl} alt={material.title} className="max-w-full h-auto rounded-lg" referrerPolicy="no-referrer" />
            ) : textBody ? (
              <pre className="w-full whitespace-pre-wrap font-sans text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                {textBody}
              </pre>
            ) : (
              <p className="text-sm text-slate-500 py-16">{material.description || dict.common.noData}</p>
            )}
          </div>

          {bookmarks.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span>Bookmarks:</span>
              {bookmarks.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setPage(b)}
                  className="font-mono px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 cursor-pointer"
                >
                  p.{b}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notes, Highlights & AI Actions */}
        <div className="lg:col-span-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={material.completed ? 'secondary' : 'primary'}
              onClick={() => void persistReaderState({ completed: !material.completed })}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {material.completed ? dict.common.completed : 'Mark Completed'}
            </Button>
            {onAskAI && (
              <Button size="sm" variant="ai" onClick={() => onAskAI(material)}>
                <Sparkles className="w-3.5 h-3.5" />
                {dict.education.askEducationAI}
              </Button>
            )}
          </div>

          <div className="space-y-2">
            <TextArea
              label={dict.education.readingNotes}
              value={readingNotes}
              onChange={(e) => setReadingNotes(e.target.value)}
              rows={5}
            />
            <Button size="sm" variant="secondary" onClick={() => void handleSaveNotes()}>
              {dict.common.save}
            </Button>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Input
              label={dict.education.addHighlight}
              placeholder="Paste key excerpt from this page..."
              value={highlightText}
              onChange={(e) => setHighlightText(e.target.value)}
            />
            <Button size="sm" variant="secondary" onClick={() => void addHighlight()}>
              <Highlighter className="w-3.5 h-3.5" />
              {dict.education.addHighlight}
            </Button>
            {(material.highlights || []).length > 0 && (
              <div className="space-y-2 max-h-40 overflow-y-auto pt-2">
                {(material.highlights || []).map((h) => (
                  <div
                    key={h.id}
                    className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 p-2.5 text-xs text-slate-800 dark:text-amber-100"
                  >
                    <span className="font-mono text-[11px] text-amber-700 dark:text-amber-400">p.{h.page} · </span>
                    {h.text}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};
