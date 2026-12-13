import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Download, ZoomIn, ZoomOut } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfCanvasViewerProps {
  blob: Blob;
  fileName: string;
  onDownload: () => void;
}

const MIN_ZOOM = 0.6;
const MAX_ZOOM = 2.0;
const ZOOM_STEP = 0.2;

export const PdfCanvasViewer: React.FC<PdfCanvasViewerProps> = ({
  blob,
  fileName,
  onDownload,
}) => {
  const pagesContainerRef = useRef<HTMLDivElement | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1.1);
  const [loadingDoc, setLoadingDoc] = useState(true);
  const [renderingPages, setRenderingPages] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  // Load PDF binary document from Blob
  useEffect(() => {
    let cancelled = false;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
    let loadedProxy: pdfjsLib.PDFDocumentProxy | null = null;

    async function loadPdf() {
      setLoadingDoc(true);
      setRenderError(null);
      setNumPages(0);
      setPdfDoc(null);

      try {
        const buffer = await blob.arrayBuffer();
        if (cancelled) return;

        loadingTask = pdfjsLib.getDocument({
          data: new Uint8Array(buffer),
          useSystemFonts: true,
        });
        const doc = await loadingTask.promise;
        if (cancelled) {
          void loadingTask.destroy();
          return;
        }
        loadedProxy = doc;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
      } catch {
        if (!cancelled) {
          setRenderError(
            'Dokumen PDF tidak dapat dirender di pratinjau. Silakan unduh berkas untuk membukanya.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingDoc(false);
        }
      }
    }

    void loadPdf();

    return () => {
      cancelled = true;
      if (loadedProxy) {
        void loadedProxy.cleanup();
      }
      if (loadingTask) {
        void loadingTask.destroy();
      }
    };
  }, [blob]);

  // Render all pages onto crisp HiDPI canvases whenever document or zoom changes
  useEffect(() => {
    if (!pdfDoc || !pagesContainerRef.current) return;

    const container = pagesContainerRef.current;
    let cancelled = false;
    const activeTasks: pdfjsLib.RenderTask[] = [];

    async function renderPages() {
      if (!pdfDoc) return;
      setRenderingPages(true);
      container.innerHTML = '';

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const maxAvailableWidth = Math.max(300, container.clientWidth - 24);

      try {
        for (let pageNumber = 1; pageNumber <= pdfDoc.numPages; pageNumber++) {
          if (cancelled) return;
          const page = await pdfDoc.getPage(pageNumber);
          if (cancelled) return;

          const baseViewport = page.getViewport({ scale: 1 });
          const fitScale = Math.min(1.35, maxAvailableWidth / baseViewport.width);
          const effectiveScale = Math.max(0.4, fitScale * zoom);
          const viewport = page.getViewport({ scale: effectiveScale });

          const pageWrapper = document.createElement('div');
          pageWrapper.className =
            'overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs';

          const canvas = document.createElement('canvas');
          canvas.width = Math.floor(viewport.width * dpr);
          canvas.height = Math.floor(viewport.height * dpr);
          canvas.style.width = `${Math.floor(viewport.width)}px`;
          canvas.style.height = `${Math.floor(viewport.height)}px`;
          canvas.className = 'block';
          canvas.setAttribute(
            'aria-label',
            `${fileName} - Halaman ${pageNumber}`
          );

          pageWrapper.appendChild(canvas);
          container.appendChild(pageWrapper);

          const renderTask = page.render({
            canvas,
            viewport,
            transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
          });
          activeTasks.push(renderTask);
          await renderTask.promise;
        }
      } catch (err) {
        const isCancelled =
          err instanceof Error && err.name === 'RenderingCancelledException';
        if (!cancelled && !isCancelled) {
          setRenderError(
            'Terjadi kendala saat menampilkan halaman PDF. Gunakan tombol Unduh untuk membuka dokumen.'
          );
        }
      } finally {
        if (!cancelled) {
          setRenderingPages(false);
        }
      }
    }

    void renderPages();

    return () => {
      cancelled = true;
      for (const task of activeTasks) {
        task.cancel();
      }
      container.innerHTML = '';
    };
  }, [fileName, pdfDoc, zoom]);

  if (renderError) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-center text-xs text-amber-900">
        <p>{renderError}</p>
        <button
          type="button"
          onClick={onDownload}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Unduh PDF</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Compact Viewer Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs">
        <span className="font-medium text-slate-600 tabular-nums">
          {loadingDoc
            ? 'Memuat dokumen PDF...'
            : `${numPages} halaman${renderingPages ? ' · merender...' : ''}`}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={zoom <= MIN_ZOOM}
            onClick={() =>
              setZoom((z) => Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2))))
            }
            title="Perkecil tampilan"
            aria-label="Perkecil tampilan PDF"
            className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1.1)}
            title="Reset zoom"
            className="min-w-[54px] rounded-md border border-slate-200 px-2 py-1 font-mono text-[11px] font-medium text-slate-700 hover:bg-slate-50 tabular-nums cursor-pointer"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            disabled={zoom >= MAX_ZOOM}
            onClick={() =>
              setZoom((z) => Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(2))))
            }
            title="Perbesar tampilan"
            aria-label="Perbesar tampilan PDF"
            className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Rendered Canvas Pages */}
      <div className="max-h-[60vh] overflow-auto rounded-lg border border-slate-200 bg-slate-100/80 p-3 sm:p-4">
        {loadingDoc && (
          <div className="flex h-64 items-center justify-center text-xs text-slate-500">
            Merender halaman PDF...
          </div>
        )}
        <div
          ref={pagesContainerRef}
          className="flex flex-col items-center gap-4"
        />
      </div>
    </div>
  );
};
