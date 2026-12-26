// Local cut-list formats. Preserve the order of the filmstrip in every format.
window.GlyphTrace = (() => {
  function formatTimecode(seconds) {
    const safe = Math.max(0, Number(seconds) || 0);
    const h = Math.floor(safe / 3600);
    const m = Math.floor((safe % 3600) / 60);
    const s = Math.floor(safe % 60);
    const ms = Math.floor((safe % 1) * 1000 + 1e-7);
    const core = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
    return h > 0 ? `${String(h).padStart(2, '0')}:${core}` : core;
  }

  const fps = 30;

  function frameAt(seconds) {
    const frames = Math.max(0, Number(seconds) || 0) * fps;
    // Allow for rounding at exact frame boundaries (4.1 * 30 is just under 123).
    return Math.floor(frames + 4 * Number.EPSILON * frames);
  }

  function formatSMPTE(totalFrames) {
    const ff = totalFrames % fps;
    const totalSec = Math.floor(totalFrames / fps);
    const ss = totalSec % 60;
    const mm = Math.floor(totalSec / 60) % 60;
    const hh = Math.floor(totalSec / 3600);
    return [hh, mm, ss, ff].map(n => String(n).padStart(2, '0')).join(':');
  }

  function csvCell(val) {
    return `"${String(val ?? '').replace(/"/g, '""')}"`;
  }

  function buildExport(shots, format) {
    if (format === 'json') {
      return {
        ext: 'json',
        mime: 'application/json',
        content: JSON.stringify({
          app: 'GlyphTrace',
          exportedAt: new Date().toISOString(),
          shotCount: shots.length,
          shots: shots.map((s, idx) => ({
            order: idx + 1,
            file: s.fileName,
            inTime: Number(s.timestamp.toFixed(3)),
            outTime: Number((s.timestamp + (s.duration || 2)).toFixed(3)),
            timecode: formatTimecode(s.timestamp),
            brightness: s.brightness,
            warmth: s.warmth,
            contrast: s.contrast,
            tags: s.tags
          }))
        }, null, 2)
      };
    }

    if (format === 'csv') {
      const header = ['Order', 'File', 'InTimecode', 'OutTimecode', 'InSeconds', 'OutSeconds', 'Brightness', 'Warmth', 'Contrast', 'Tags'].join(',');
      const rows = shots.map((s, idx) => {
        const outSec = s.timestamp + (s.duration || 2);
        return [
          idx + 1,
          csvCell(s.fileName),
          formatTimecode(s.timestamp),
          formatTimecode(outSec),
          s.timestamp.toFixed(3),
          outSec.toFixed(3),
          s.brightness,
          s.warmth,
          s.contrast,
          csvCell(s.tags.join(' '))
        ].join(',');
      });
      return { ext: 'csv', mime: 'text/csv;charset=utf-8', content: [header, ...rows].join('\n') };
    }

    // CMX 3600 EDL
    const lines = ['TITLE: GLYPHTRACE CUT LIST', 'FCM: NON-DROP FRAME', ''];
    let recordIn = 0;
    shots.forEach((s, idx) => {
      const sourceIn = frameAt(s.timestamp);
      const sourceOut = Math.max(sourceIn + 1, frameAt(s.timestamp + (s.duration || 2)));
      // Use the same whole-frame duration on both sides of the cut.
      const recordOut = recordIn + (sourceOut - sourceIn);
      const ev = String(idx + 1).padStart(3, '0');
      const reel = (s.fileName.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 8) || 'AX').padEnd(8, ' ');
      lines.push(`${ev}  ${reel} V     C        ${formatSMPTE(sourceIn)} ${formatSMPTE(sourceOut)} ${formatSMPTE(recordIn)} ${formatSMPTE(recordOut)}`);
      lines.push(`* FROM CLIP NAME: ${s.fileName}`);
      if (s.tags.length) lines.push(`* COMMENT: ${s.tags.join(', ')} (B:${s.brightness} W:${s.warmth} C:${s.contrast})`);
      lines.push('');
      recordIn = recordOut;
    });
    return { ext: 'edl', mime: 'text/plain;charset=utf-8', content: lines.join('\n') };
  }

  function downloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 100);
  }

  return { formatTimecode, buildExport, downloadFile };
})();
