import React, { useEffect, useRef, useState } from 'react';
import { playClick, playSuccess, playToggle } from '../utils/sfx';

interface SpriteCropperProps {
  isCream: boolean;
}

export const SpriteCropper: React.FC<SpriteCropperProps> = ({ isCream }) => {
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState<string>('sprite_sheet');
  const [cols, setCols] = useState<number>(4);
  const [rows, setRows] = useState<number>(2);
  const [fps, setFps] = useState<number>(8);
  const [playing, setPlaying] = useState<boolean>(true);
  const [flipX, setFlipX] = useState<boolean>(false);
  const [frameIdx, setFrameIdx] = useState<number>(0);
  const [disabledFrames, setDisabledFrames] = useState<number[]>([]);
  const [pad, setPad] = useState<number>(0);

  const sheetCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const totalFrames = Math.max(1, cols * rows);
  const activeFrames = Array.from({ length: totalFrames }, (_, i) => i).filter((i) => !disabledFrames.includes(i));

  const onFile = (file: File | undefined) => {
    if (!file) return;
    setFileName(file.name.replace(/\.[^.]+$/, ''));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setImgEl(img);
      setDisabledFrames([]);
      setFrameIdx(0);
      playSuccess();
    };
    img.src = url;
  };

  // Animation loop for live sprite preview
  useEffect(() => {
    if (!playing || !imgEl || activeFrames.length === 0) return;
    const id = window.setInterval(() => {
      setFrameIdx((cur) => (cur + 1) % activeFrames.length);
    }, Math.max(40, Math.round(1000 / fps)));
    return () => clearInterval(id);
  }, [playing, fps, imgEl, activeFrames.length]);

  // Draw full sprite sheet with grid overlay
  useEffect(() => {
    const cv = sheetCanvasRef.current;
    if (!cv || !imgEl) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const maxW = 680;
    const scale = Math.min(1, maxW / imgEl.width);
    cv.width = Math.round(imgEl.width * scale);
    cv.height = Math.round(imgEl.height * scale);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(imgEl, 0, 0, cv.width, cv.height);

    const cw = cv.width / cols;
    const ch = cv.height / rows;
    const currentCell = activeFrames[frameIdx % Math.max(1, activeFrames.length)] ?? 0;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const x = c * cw;
        const y = r * ch;
        const isOff = disabledFrames.includes(idx);
        const isCur = idx === currentCell;
        if (isOff) {
          ctx.fillStyle = 'rgba(0,0,0,0.62)';
          ctx.fillRect(x, y, cw, ch);
        }
        ctx.strokeStyle = isCur ? '#4ECDC4' : isOff ? '#ef4444' : 'rgba(240, 204, 102, 0.65)';
        ctx.lineWidth = isCur ? 2.4 : 1;
        ctx.strokeRect(x + pad * scale, y + pad * scale, Math.max(4, cw - pad * 2 * scale), Math.max(4, ch - pad * 2 * scale));
        ctx.fillStyle = isCur ? '#4ECDC4' : '#F0CC66';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(`#${idx + 1}`, x + 4, y + 12);
      }
    }
  }, [imgEl, cols, rows, pad, frameIdx, disabledFrames, activeFrames]);

  // Draw cropped live animated frame
  useEffect(() => {
    const cv = previewCanvasRef.current;
    if (!cv || !imgEl || activeFrames.length === 0) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const cellIdx = activeFrames[frameIdx % activeFrames.length] ?? 0;
    const c = cellIdx % cols;
    const r = Math.floor(cellIdx / cols);
    const sw = imgEl.width / cols - pad * 2;
    const sh = imgEl.height / rows - pad * 2;
    const sx = c * (imgEl.width / cols) + pad;
    const sy = r * (imgEl.height / rows) + pad;

    cv.width = 180;
    cv.height = 180;
    ctx.clearRect(0, 0, 180, 180);
    ctx.imageSmoothingEnabled = false;
    const fit = Math.min(156 / Math.max(1, sw), 156 / Math.max(1, sh));
    const dw = sw * fit;
    const dh = sh * fit;
    ctx.save();
    ctx.translate(90, 90);
    if (flipX) ctx.scale(-1, 1);
    ctx.drawImage(imgEl, sx, sy, Math.max(1, sw), Math.max(1, sh), -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }, [imgEl, cols, rows, pad, frameIdx, flipX, activeFrames]);

  const exportCurrentFramePng = () => {
    if (!imgEl || activeFrames.length === 0) return;
    const cellIdx = activeFrames[frameIdx % activeFrames.length] ?? 0;
    const c = cellIdx % cols;
    const r = Math.floor(cellIdx / cols);
    const sw = Math.max(1, Math.round(imgEl.width / cols - pad * 2));
    const sh = Math.max(1, Math.round(imgEl.height / rows - pad * 2));
    const sx = c * (imgEl.width / cols) + pad;
    const sy = r * (imgEl.height / rows) + pad;

    const out = document.createElement('canvas');
    out.width = sw;
    out.height = sh;
    const octx = out.getContext('2d');
    if (!octx) return;
    if (flipX) {
      octx.translate(sw, 0);
      octx.scale(-1, 1);
    }
    octx.drawImage(imgEl, sx, sy, sw, sh, 0, 0, sw, sh);
    const a = document.createElement('a');
    a.href = out.toDataURL('image/png');
    a.download = `${fileName}_frame_${cellIdx + 1}.png`;
    a.click();
    playSuccess();
  };

  const exportCleanStripPng = () => {
    if (!imgEl || activeFrames.length === 0) return;
    const sw = Math.max(1, Math.round(imgEl.width / cols - pad * 2));
    const sh = Math.max(1, Math.round(imgEl.height / rows - pad * 2));
    const out = document.createElement('canvas');
    out.width = sw * activeFrames.length;
    out.height = sh;
    const octx = out.getContext('2d');
    if (!octx) return;
    activeFrames.forEach((cellIdx, i) => {
      const c = cellIdx % cols;
      const r = Math.floor(cellIdx / cols);
      const sx = c * (imgEl.width / cols) + pad;
      const sy = r * (imgEl.height / rows) + pad;
      octx.drawImage(imgEl, sx, sy, sw, sh, i * sw, 0, sw, sh);
    });
    const a = document.createElement('a');
    a.href = out.toDataURL('image/png');
    a.download = `${fileName}_strip_${activeFrames.length}f.png`;
    a.click();
    playSuccess();
  };

  const borderCls = isCream ? 'border-[#2B241C]/35 bg-[#EAD9B7]/75' : 'border-[#EBE4D6]/20 bg-[#18161E]/85';

  return (
    <div className={`flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden ${isCream ? 'bg-[#EFE1C6] text-[#221C16]' : 'bg-[#141218] text-[#F2ECE1]'}`}>
      <aside className={`lg:col-span-3 border-r p-4 space-y-3 overflow-y-auto ${borderCls}`}>
        <div className="font-mono text-xs font-bold uppercase text-[#F0CC66]">SPRITE CROPPER &amp; ANIMATOR</div>
        <p className="text-[11px] opacity-75 leading-relaxed">
          Load a character sheet for Librarian avatars or Bible stories, slice by grid, toggle frames, preview animation, and export PNGs.
        </p>
        <label className="block cursor-pointer border border-dashed border-current/40 p-3 text-center font-mono text-[10px] uppercase hover:border-[#F0CC66]">
          + UPLOAD SPRITE SHEET (PNG/JPG)
          <input type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
        <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
          <label className="space-y-1">
            <span>COLS: {cols}</span>
            <input type="range" min={1} max={12} value={cols} onChange={(e) => setCols(Number(e.target.value))} className="w-full accent-[#F0CC66]" />
          </label>
          <label className="space-y-1">
            <span>ROWS: {rows}</span>
            <input type="range" min={1} max={10} value={rows} onChange={(e) => setRows(Number(e.target.value))} className="w-full accent-[#F0CC66]" />
          </label>
          <label className="space-y-1">
            <span>FPS: {fps}</span>
            <input type="range" min={1} max={24} value={fps} onChange={(e) => setFps(Number(e.target.value))} className="w-full accent-[#4ECDC4]" />
          </label>
          <label className="space-y-1">
            <span>TRIM PAD: {pad}px</span>
            <input type="range" min={0} max={24} value={pad} onChange={(e) => setPad(Number(e.target.value))} className="w-full accent-[#4ECDC4]" />
          </label>
        </div>
        <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
          <button onClick={() => { playToggle(); setPlaying((p) => !p); }} className="px-2.5 py-1 border border-current/30 uppercase">
            {playing ? '■ PAUSE' : '▶ PLAY'}
          </button>
          <button onClick={() => { playClick(); setFlipX((f) => !f); }} className={`px-2.5 py-1 border uppercase ${flipX ? 'border-[#4ECDC4] text-[#4ECDC4]' : 'border-current/30'}`}>
            FLIP X
          </button>
        </div>
        <div className="space-y-1.5 pt-2 border-t border-current/15 font-mono text-[10px]">
          <button
            onClick={exportCurrentFramePng}
            disabled={!imgEl}
            className="w-full py-1.5 border border-[#F0CC66] bg-[#F0CC66] text-[#141218] font-bold uppercase disabled:opacity-40"
          >
            EXPORT CURRENT FRAME (.PNG)
          </button>
          <button
            onClick={exportCleanStripPng}
            disabled={!imgEl}
            className="w-full py-1.5 border border-[#4ECDC4] text-[#4ECDC4] font-bold uppercase disabled:opacity-40"
          >
            EXPORT CLEAN STRIP ({activeFrames.length}F .PNG)
          </button>
        </div>
      </aside>

      <main className="lg:col-span-6 p-4 flex flex-col items-center justify-center overflow-auto">
        {imgEl ? (
          <div className="space-y-2 text-center">
            <div className="font-mono text-[10px] opacity-65">Click any grid cell below to include/skip that frame</div>
            <canvas
              ref={sheetCanvasRef}
              onClick={(e) => {
                const cv = sheetCanvasRef.current;
                if (!cv) return;
                const rect = cv.getBoundingClientRect();
                const mx = e.clientX - rect.left;
                const my = e.clientY - rect.top;
                const c = Math.floor((mx / rect.width) * cols);
                const r = Math.floor((my / rect.height) * rows);
                const idx = r * cols + c;
                playClick();
                setDisabledFrames((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));
              }}
              className="border border-current/25 cursor-pointer max-w-full"
            />
          </div>
        ) : (
          <div className="text-center font-mono text-xs opacity-60 max-w-sm space-y-2">
            <div>NO SPRITE SHEET LOADED</div>
            <div className="text-[10px]">Upload a PNG/JPG sheet on the left to slice frames, preview animations, and export clean sprites.</div>
          </div>
        )}
      </main>

      <aside className={`lg:col-span-3 border-l p-4 flex flex-col items-center justify-center gap-3 ${borderCls}`}>
        <div className="font-mono text-[10px] font-bold uppercase tracking-wider opacity-75">LIVE ANIMATION PREVIEW</div>
        <canvas ref={previewCanvasRef} className="w-44 h-44 border border-current/25 bg-black/30" />
        <div className="font-mono text-[10px] opacity-70">
          ACTIVE FRAMES: {activeFrames.length} / {totalFrames}
        </div>
      </aside>
    </div>
  );
};
