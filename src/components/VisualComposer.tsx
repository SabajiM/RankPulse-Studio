import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Image as ImageIcon,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { CURATED_ACCENTS, STUDIO_BACKDROPS } from '../lib/backdrops';
import type {
  ImageProviderStatusInfo,
  StockPhotoResult,
  VisualAspectRatio,
  VisualConfig,
  VisualTemplateId,
} from '../types';

interface VisualComposerProps {
  config: VisualConfig;
  onChange: (next: VisualConfig) => void;
  photoSearchQuery: string;
  hfImagePrompt: string;
  imageProviders: ImageProviderStatusInfo[];
  onCanvasReady?: (exporter: () => string | null) => void;
  disabled?: boolean;
}

const RATIO_SPECS: Record<
  VisualAspectRatio,
  { width: number; height: number; label: string; usage: string }
> = {
  '16:9': { width: 1200, height: 675, label: '16:9 Landscape', usage: 'Facebook · LinkedIn · Dev.to · X' },
  '1:1': { width: 1080, height: 1080, label: '1:1 Square', usage: 'Instagram · Facebook · Bluesky' },
  '4:5': { width: 1080, height: 1350, label: '4:5 Portrait', usage: 'Instagram Feed · Facebook' },
  '2:3': { width: 1000, height: 1500, label: '2:3 Pinterest Pin', usage: 'Pinterest Standard Pin' },
  '9:16': { width: 1080, height: 1920, label: '9:16 Vertical', usage: 'Instagram Reels · Pinterest Idea' },
};

const TEMPLATE_OPTIONS: Array<{ id: VisualTemplateId; label: string }> = [
  { id: 'editorial', label: 'Editorial' },
  { id: 'bold-poster', label: 'Bold Poster' },
  { id: 'minimal-stat', label: 'Minimal Card' },
  { id: 'quote-card', label: 'Quote Frame' },
];

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i).join(' ');
        let trimmed = rest;
        while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
          trimmed = trimmed.slice(0, -1);
        }
        lines.push(rest === trimmed ? trimmed : `${trimmed.trim()}…`);
        return lines;
      }
    }
  }
  lines.push(current);
  return lines;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const canvasRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = 0;
  let offsetY = 0;

  if (imgRatio > canvasRatio) {
    drawH = h;
    drawW = h * imgRatio;
    offsetX = (w - drawW) / 2;
  } else {
    drawW = w;
    drawH = w / imgRatio;
    offsetY = (h - drawH) / 2;
  }
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

export const VisualComposer: React.FC<VisualComposerProps> = ({
  config,
  onChange,
  photoSearchQuery,
  hfImagePrompt,
  imageProviders,
  onCanvasReady,
  disabled = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [generatedHfDataUrl, setGeneratedHfDataUrl] = useState<string>('');
  const [hfLoading, setHfLoading] = useState(false);
  const [hfPromptInput, setHfPromptInput] = useState(hfImagePrompt);
  const [stockQuery, setStockQuery] = useState(photoSearchQuery);
  const [stockProvider, setStockProvider] = useState<'pexels' | 'pixabay' | 'unsplash'>('pexels');
  const [stockResults, setStockResults] = useState<StockPhotoResult[]>([]);
  const [stockLoading, setStockLoading] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);

  useEffect(() => {
    if (photoSearchQuery) setStockQuery(photoSearchQuery);
  }, [photoSearchQuery]);

  useEffect(() => {
    if (hfImagePrompt) setHfPromptInput(hfImagePrompt);
  }, [hfImagePrompt]);

  const activeBackdrop =
    STUDIO_BACKDROPS.find((b) => b.id === config.backdropId) ?? STUDIO_BACKDROPS[0];

  const activeImageSrc = generatedHfDataUrl
    ? generatedHfDataUrl
    : config.externalImageUrl
      ? `/api/images/proxy?url=${encodeURIComponent(config.externalImageUrl)}`
      : activeBackdrop.src;

  useEffect(() => {
    if (!onCanvasReady) return;
    onCanvasReady(() => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      try {
        // Export JPEG at 0.88 quality so Bluesky's 1MB blob limit is always respected
        return canvas.toDataURL('image/jpeg', 0.88);
      } catch {
        return null;
      }
    });
  }, [onCanvasReady]);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const spec = RATIO_SPECS[config.aspectRatio] ?? RATIO_SPECS['16:9'];
    canvas.width = spec.width;
    canvas.height = spec.height;

    const renderScene = (img: HTMLImageElement | null) => {
      if (cancelled) return;
      const w = spec.width;
      const h = spec.height;
      const pad = Math.round(Math.min(w, h) * 0.085);

      // Base background
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, w, h);

      if (img && img.naturalWidth > 0) {
        drawCoverImage(ctx, img, w, h);
      } else {
        const fallbackGrad = ctx.createLinearGradient(0, 0, w, h);
        fallbackGrad.addColorStop(0, '#0F172A');
        fallbackGrad.addColorStop(1, '#1E293B');
        ctx.fillStyle = fallbackGrad;
        ctx.fillRect(0, 0, w, h);
      }

      if (config.template === 'editorial') {
        // Measured bottom-weighted contrast scrim
        const scrim = ctx.createLinearGradient(0, 0, 0, h);
        scrim.addColorStop(0, 'rgba(15, 23, 42, 0.25)');
        scrim.addColorStop(0.45, 'rgba(15, 23, 42, 0.52)');
        scrim.addColorStop(1, 'rgba(15, 23, 42, 0.88)');
        ctx.fillStyle = scrim;
        ctx.fillRect(0, 0, w, h);

        // Top subtle rule & kicker
        ctx.fillStyle = config.accentHex;
        ctx.fillRect(pad, pad, 56, 6);

        ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
        ctx.font = `600 ${Math.round(w * 0.021)}px "JetBrains Mono", monospace`;
        ctx.fillText((config.kicker || 'Editorial Guide').toUpperCase(), pad + 72, pad + 10);

        // Bottom typography stack
        const headlineSize = Math.round(Math.min(w, h) * (config.aspectRatio === '16:9' ? 0.088 : 0.068));
        ctx.font = `700 ${headlineSize}px "Plus Jakarta Sans", sans-serif`;
        const headlineLines = wrapTextLines(ctx, config.headline || 'SEO Campaign Headline', w - pad * 2, 3);
        const lineHeight = Math.round(headlineSize * 1.14);

        const subSize = Math.round(headlineSize * 0.38);
        ctx.font = `400 ${subSize}px "DM Sans", sans-serif`;
        const subLines = wrapTextLines(ctx, config.subline || '', w - pad * 2.2, 2);
        const subLineHeight = Math.round(subSize * 1.45);

        const footerReserve = Math.round(pad * 1.15);
        const totalBlockHeight =
          headlineLines.length * lineHeight +
          (subLines.length > 0 ? 22 + subLines.length * subLineHeight : 0);
        let y = h - footerReserve - totalBlockHeight;

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 ${headlineSize}px "Plus Jakarta Sans", sans-serif`;
        for (const line of headlineLines) {
          ctx.fillText(line, pad, y);
          y += lineHeight;
        }

        if (subLines.length > 0) {
          y += 14;
          ctx.fillStyle = 'rgba(226, 232, 240, 0.92)';
          ctx.font = `400 ${subSize}px "DM Sans", sans-serif`;
          for (const line of subLines) {
            ctx.fillText(line, pad, y);
            y += subLineHeight;
          }
        }

        // Bottom hairline & brand signature
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pad, h - pad * 0.72);
        ctx.lineTo(w - pad, h - pad * 0.72);
        ctx.stroke();

        ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
        ctx.font = `500 ${Math.round(w * 0.02)}px "JetBrains Mono", monospace`;
        ctx.fillText(config.brandHandle || '@rankpulse', pad, h - pad * 0.36);

        if (config.imageCredit) {
          const creditWidth = ctx.measureText(config.imageCredit).width;
          ctx.fillStyle = 'rgba(203, 213, 225, 0.75)';
          ctx.fillText(config.imageCredit, w - pad - creditWidth, h - pad * 0.36);
        }
      } else if (config.template === 'bold-poster') {
        // Architectural split layout: solid studio ink panel on left/bottom, crisp photo on opposite
        ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
        ctx.fillRect(0, 0, w, h);

        const isWide = w > h;
        if (isWide) {
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(0, 0, Math.round(w * 0.58), h);
          ctx.fillStyle = config.accentHex;
          ctx.fillRect(Math.round(w * 0.58), 0, 8, h);
        } else {
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(0, Math.round(h * 0.46), w, Math.round(h * 0.54));
          ctx.fillStyle = config.accentHex;
          ctx.fillRect(0, Math.round(h * 0.46), w, 8);
        }

        const textMaxW = isWide ? Math.round(w * 0.58) - pad * 1.6 : w - pad * 2;
        const startY = isWide ? pad * 1.35 : Math.round(h * 0.46) + pad * 1.1;

        ctx.fillStyle = config.accentHex;
        ctx.font = `600 ${Math.round(Math.min(w, h) * 0.028)}px "JetBrains Mono", monospace`;
        ctx.fillText((config.kicker || 'Campaign Brief').toUpperCase(), pad, startY);

        const headSize = Math.round(Math.min(w, h) * 0.072);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 ${headSize}px "Plus Jakarta Sans", sans-serif`;
        const lines = wrapTextLines(ctx, config.headline || 'Headline', textMaxW, 4);
        let y = startY + Math.round(headSize * 1.15);
        for (const line of lines) {
          ctx.fillText(line, pad, y);
          y += Math.round(headSize * 1.14);
        }

        const subSize = Math.round(headSize * 0.38);
        ctx.fillStyle = '#CBD5E1';
        ctx.font = `400 ${subSize}px "DM Sans", sans-serif`;
        const subLines = wrapTextLines(ctx, config.subline || '', textMaxW, 3);
        y += 16;
        for (const line of subLines) {
          ctx.fillText(line, pad, y);
          y += Math.round(subSize * 1.45);
        }

        ctx.fillStyle = '#94A3B8';
        ctx.font = `500 ${Math.round(Math.min(w, h) * 0.026)}px "JetBrains Mono", monospace`;
        ctx.fillText(config.brandHandle || '@rankpulse', pad, h - pad * 0.6);
      } else if (config.template === 'minimal-stat') {
        // Framed crisp white editorial card floating on darkened photography
        ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.fillRect(0, 0, w, h);

        const cardMargin = Math.round(Math.min(w, h) * 0.1);
        const cardW = w - cardMargin * 2;
        const cardH = h - cardMargin * 2;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(cardMargin, cardMargin, cardW, cardH);

        // Top accent bar inside frame
        ctx.fillStyle = config.accentHex;
        ctx.fillRect(cardMargin, cardMargin, cardW, 10);

        const innerPad = Math.round(cardMargin * 0.85);
        const x = cardMargin + innerPad;
        const maxW = cardW - innerPad * 2;

        ctx.fillStyle = '#475569';
        ctx.font = `600 ${Math.round(Math.min(w, h) * 0.025)}px "JetBrains Mono", monospace`;
        ctx.fillText(
          (config.kicker || 'SEO INSIGHT').toUpperCase(),
          x,
          cardMargin + innerPad + 16
        );

        const headSize = Math.round(Math.min(w, h) * 0.072);
        ctx.fillStyle = '#0F172A';
        ctx.font = `700 ${headSize}px "Plus Jakarta Sans", sans-serif`;
        const lines = wrapTextLines(ctx, config.headline || 'Headline', maxW, 3);
        let y = cardMargin + cardH * 0.44;
        for (const line of lines) {
          ctx.fillText(line, x, y);
          y += Math.round(headSize * 1.15);
        }

        const subSize = Math.round(headSize * 0.39);
        ctx.fillStyle = '#475569';
        ctx.font = `400 ${subSize}px "DM Sans", sans-serif`;
        const subLines = wrapTextLines(ctx, config.subline || '', maxW, 2);
        y += 16;
        for (const line of subLines) {
          ctx.fillText(line, x, y);
          y += Math.round(subSize * 1.45);
        }

        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, cardMargin + cardH - innerPad * 0.9);
        ctx.lineTo(x + maxW, cardMargin + cardH - innerPad * 0.9);
        ctx.stroke();

        ctx.fillStyle = '#0F172A';
        ctx.font = `600 ${Math.round(Math.min(w, h) * 0.025)}px "JetBrains Mono", monospace`;
        ctx.fillText(config.brandHandle || '@rankpulse', x, cardMargin + cardH - innerPad * 0.38);
      } else {
        // Quote Frame: dark atmospheric scrim with centered editorial statement
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.fillRect(0, 0, w, h);

        const framePad = Math.round(Math.min(w, h) * 0.075);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 2;
        ctx.strokeRect(framePad, framePad, w - framePad * 2, h - framePad * 2);

        ctx.textAlign = 'center';
        const cx = w / 2;
        const maxW = w - framePad * 3.2;

        ctx.fillStyle = config.accentHex;
        ctx.fillRect(cx - 32, framePad + Math.round(h * 0.14), 64, 5);

        ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
        ctx.font = `500 ${Math.round(Math.min(w, h) * 0.026)}px "JetBrains Mono", monospace`;
        ctx.fillText(
          (config.kicker || 'KEY TAKEAWAY').toUpperCase(),
          cx,
          framePad + Math.round(h * 0.21)
        );

        const headSize = Math.round(Math.min(w, h) * 0.068);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 ${headSize}px "Plus Jakarta Sans", sans-serif`;
        const lines = wrapTextLines(ctx, `"${config.headline || 'Headline'}"`, maxW, 4);
        const totalH = lines.length * Math.round(headSize * 1.18);
        let y = h / 2 - totalH / 2 + headSize * 0.6;
        for (const line of lines) {
          ctx.fillText(line, cx, y);
          y += Math.round(headSize * 1.18);
        }

        ctx.fillStyle = 'rgba(203, 213, 225, 0.88)';
        ctx.font = `500 ${Math.round(Math.min(w, h) * 0.028)}px "JetBrains Mono", monospace`;
        ctx.fillText(config.brandHandle || '@rankpulse', cx, h - framePad - Math.round(h * 0.07));
        ctx.textAlign = 'left';
      }
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => renderScene(img);
    img.onerror = () => renderScene(null);
    img.src = activeImageSrc;

    return () => {
      cancelled = true;
    };
  }, [config, activeImageSrc]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `${(config.headline || 'social-graphic')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 40)}-${config.aspectRatio.replace(':', 'x')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleStockSearch = async () => {
    setMediaError(null);
    setStockLoading(true);
    try {
      const resp = await fetch('/api/images/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: stockProvider, query: stockQuery }),
      });
      const data = (await resp.json()) as { results?: StockPhotoResult[]; error?: string };
      if (!resp.ok) {
        throw new Error(data.error || 'Stock search failed.');
      }
      setStockResults(data.results ?? []);
      if ((data.results ?? []).length === 0) {
        setMediaError('No photos matched that query. Try a broader keyword.');
      }
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Stock search failed.');
    } finally {
      setStockLoading(false);
    }
  };

  const handleGenerateHf = async () => {
    setMediaError(null);
    setHfLoading(true);
    try {
      const resp = await fetch('/api/images/generate-hf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: hfPromptInput, aspectRatio: config.aspectRatio }),
      });
      const data = (await resp.json()) as { dataUrl?: string; error?: string };
      if (!resp.ok || !data.dataUrl) {
        throw new Error(data.error || 'Hugging Face generation failed.');
      }
      setGeneratedHfDataUrl(data.dataUrl);
      onChange({
        ...config,
        externalImageUrl: '',
        imageCredit: 'FLUX.1 Schnell (Hugging Face)',
      });
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Image generation failed.');
    } finally {
      setHfLoading(false);
    }
  };

  const hfConfigured = imageProviders.some((p) => p.id === 'huggingface' && p.configured);
  const activeStockConfigured = imageProviders.some(
    (p) => p.id === stockProvider && p.configured
  );
  const spec = RATIO_SPECS[config.aspectRatio] ?? RATIO_SPECS['16:9'];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Social Media Visual Studio</h3>
          <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
            {spec.label} · {spec.width}×{spec.height}px · {spec.usage}
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadPng}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Download PNG
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Live Canvas Preview */}
        <div className="xl:col-span-7 bg-slate-100 border border-slate-200 rounded-xl p-4 flex items-center justify-center min-h-[320px]">
          <canvas
            ref={canvasRef}
            className="max-w-full max-h-[460px] w-auto h-auto rounded-lg shadow-sm border border-slate-200/80"
          />
        </div>

        {/* Visual Controls */}
        <div className="xl:col-span-5 space-y-5">
          {/* Aspect Ratio */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              Platform Format
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
              {(Object.keys(RATIO_SPECS) as VisualAspectRatio[]).map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  disabled={disabled}
                  onClick={() => onChange({ ...config, aspectRatio: ratio })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    config.aspectRatio === ratio
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {RATIO_SPECS[ratio].label}
                </button>
              ))}
            </div>
          </div>

          {/* Layout Template */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              Editorial Layout
            </label>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
              {TEMPLATE_OPTIONS.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onChange({ ...config, template: tpl.id })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    config.template === tpl.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          {/* Curated Local Studio Backdrops */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-slate-700">Studio Backdrops</label>
              {(config.externalImageUrl || generatedHfDataUrl) && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setGeneratedHfDataUrl('');
                    onChange({ ...config, externalImageUrl: '', imageCredit: '' });
                  }}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900"
                >
                  <X className="w-3 h-3" />
                  Reset to backdrop
                </button>
              )}
            </div>
            <div className="grid grid-cols-4 gap-2">
              {STUDIO_BACKDROPS.map((b) => {
                const isSelected =
                  !generatedHfDataUrl && !config.externalImageUrl && config.backdropId === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setGeneratedHfDataUrl('');
                      onChange({
                        ...config,
                        backdropId: b.id,
                        externalImageUrl: '',
                        imageCredit: '',
                      });
                    }}
                    className={`group relative aspect-square rounded-lg overflow-hidden border transition-all ${
                      isSelected
                        ? 'border-blue-700 ring-2 ring-blue-700/25'
                        : 'border-slate-200 hover:border-slate-400'
                    }`}
                    title={b.label}
                  >
                    <img
                      src={b.src}
                      alt={b.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accent Color */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">Accent Color</label>
            <div className="flex items-center gap-2">
              {CURATED_ACCENTS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  disabled={disabled}
                  onClick={() => onChange({ ...config, accentHex: c.hex })}
                  aria-label={c.name}
                  title={c.name}
                  className={`w-7 h-7 rounded-md border transition-transform ${
                    config.accentHex.toLowerCase() === c.hex.toLowerCase()
                      ? 'ring-2 ring-offset-2 ring-slate-900 border-white scale-105'
                      : 'border-slate-300 hover:scale-105'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          {/* Overlay Copy Fields */}
          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Kicker</label>
                <input
                  type="text"
                  disabled={disabled}
                  maxLength={60}
                  value={config.kicker}
                  onChange={(e) => onChange({ ...config, kicker: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Brand Handle</label>
                <input
                  type="text"
                  disabled={disabled}
                  maxLength={60}
                  value={config.brandHandle}
                  onChange={(e) => onChange({ ...config, brandHandle: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Cover Headline
              </label>
              <input
                type="text"
                disabled={disabled}
                maxLength={140}
                value={config.headline}
                onChange={(e) => onChange({ ...config, headline: e.target.value })}
                className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Subline</label>
              <textarea
                rows={2}
                disabled={disabled}
                maxLength={220}
                value={config.subline}
                onChange={(e) => onChange({ ...config, subline: e.target.value })}
                className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700 resize-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Free External Image APIs Bar */}
      <div className="pt-5 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Free AI Image Generation via Hugging Face */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-900">
              Free AI Visual Generator (Hugging Face FLUX)
            </span>
            <span className={`text-xs font-medium ${hfConfigured ? 'text-emerald-700' : 'text-amber-700'}`}>
              {hfConfigured ? 'Connected' : 'Requires HF_API_TOKEN'}
            </span>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              disabled={disabled}
              value={hfPromptInput}
              onChange={(e) => setHfPromptInput(e.target.value)}
              placeholder="Describe the background photography..."
              className="flex-1 min-w-0 px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
            <button
              type="button"
              disabled={disabled || hfLoading || !hfConfigured}
              onClick={handleGenerateHf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {hfLoading ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              Generate
            </button>
          </div>
        </div>

        {/* Free Commercial Stock Photo Search */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-900">
              Free Royalty-Free Stock Photos
            </span>
            <span
              className={`text-xs font-medium ${
                activeStockConfigured ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {activeStockConfigured
                ? `${stockProvider.charAt(0).toUpperCase() + stockProvider.slice(1)} Connected`
                : `Configure in Settings > Secrets`}
            </span>
          </div>
          <div className="flex gap-2">
            <select
              value={stockProvider}
              disabled={disabled}
              onChange={(e) =>
                setStockProvider(e.target.value as 'pexels' | 'pixabay' | 'unsplash')
              }
              className="px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
            >
              <option value="pexels">Pexels</option>
              <option value="pixabay">Pixabay</option>
              <option value="unsplash">Unsplash</option>
            </select>
            <input
              type="text"
              disabled={disabled}
              value={stockQuery}
              onChange={(e) => setStockQuery(e.target.value)}
              placeholder="Search commercial-free photos..."
              className="flex-1 min-w-0 px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
            <button
              type="button"
              disabled={disabled || stockLoading || !activeStockConfigured}
              onClick={handleStockSearch}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {stockLoading ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Search className="w-3.5 h-3.5" />
              )}
              Search
            </button>
          </div>
        </div>
      </div>

      {mediaError && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {mediaError}
        </p>
      )}

      {stockResults.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-slate-500">
            Select a photo to composite onto your social canvas
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {stockResults.map((photo) => (
              <button
                key={photo.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  setGeneratedHfDataUrl('');
                  onChange({
                    ...config,
                    externalImageUrl: photo.fullUrl,
                    imageCredit: `Photo by ${photo.photographer}`,
                  });
                }}
                className={`group relative aspect-[4/3] rounded-lg overflow-hidden border text-left transition-all ${
                  config.externalImageUrl === photo.fullUrl
                    ? 'border-blue-700 ring-2 ring-blue-700/25'
                    : 'border-slate-200 hover:border-slate-400'
                }`}
              >
                <img
                  src={`/api/images/proxy?url=${encodeURIComponent(photo.previewUrl)}`}
                  alt={photo.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent px-2 py-1.5">
                  <span className="block text-[11px] text-white truncate">
                    {photo.photographer}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {!hfConfigured && stockResults.length === 0 && (
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ImageIcon className="w-3.5 h-3.5 shrink-0 text-slate-400" />
          <span>
            Studio backdrops work immediately. Visit Free API Channels in the sidebar to see how to attach free Hugging Face, Pexels, Pixabay, or Unsplash keys in Settings &gt; Secrets.
          </span>
        </div>
      )}
    </div>
  );
};
