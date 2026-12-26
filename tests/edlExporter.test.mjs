import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const window = {};
const exporter = new URL('../public/modules/glyph-trace/edlExporter.js', import.meta.url);
runInNewContext(readFileSync(exporter, 'utf8'), { window });
const { buildExport } = window.GlyphTrace;

function shot(timestamp, duration) {
  return { fileName: 'clip.mp4', timestamp, duration, tags: [] };
}

function cuts(shots) {
  return buildExport(shots, 'edl').content.split('\n')
    .filter(line => /^\d+  /.test(line))
    .map(line => line.split(/\s+/).slice(-4));
}

test('reordered samples use the exact source frame count on the record timeline', () => {
  // A 125-second clip sampled at the indexer's 120-shot cap.
  const step = 125 / 120;
  assert.deepEqual(cuts([shot(3 * step, step), shot(0, step)]), [
    ['00:00:03:03', '00:00:04:05', '00:00:00:00', '00:00:01:02'],
    ['00:00:00:00', '00:00:01:01', '00:00:01:02', '00:00:02:03']
  ]);
});

test('a partial final frame stays visible and the next cut starts immediately', () => {
  assert.deepEqual(cuts([shot(2, 0.01), shot(59)]), [
    ['00:00:02:00', '00:00:02:01', '00:00:00:00', '00:00:00:01'],
    ['00:00:59:00', '00:01:01:00', '00:00:00:01', '00:00:02:01']
  ]);
});

test('frame-aligned timestamps survive floating-point conversion', () => {
  const frame = 1 / 30;
  assert.deepEqual(cuts([shot(123 * frame, frame)]), [
    ['00:00:04:03', '00:00:04:04', '00:00:00:00', '00:00:00:01']
  ]);
});
