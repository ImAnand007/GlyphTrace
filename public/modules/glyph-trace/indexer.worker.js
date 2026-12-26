(() => {
  // Keep sampling and classification identical with and without Web Worker support.
  function measure(pixels) {
    let light = 0, balance = 0, squares = 0, count = 0;
    for (let i = 0; i < pixels.length; i += 16) {
      const value = .299 * pixels[i] + .587 * pixels[i+1] + .114 * pixels[i+2];
      light += value;
      squares += value * value;
      balance += pixels[i] - pixels[i+2];
      count++;
    }
    const mean = light / count;
    return {
      brightness: Math.round(mean),
      warmth: Math.min(100, Math.max(0, Math.round(50 + 140 * balance / (count * 255)))),
      contrast: Math.min(100, Math.round(Math.sqrt(Math.max(0, squares / count - mean * mean))))
    };
  }

  function tags({brightness, warmth, contrast}) {
    const result = [];
    if (brightness < 67) result.push('dark', 'moody');
    else if (brightness > 105) result.push('bright');
    else result.push('midtone');
    if (warmth >= 58) result.push('warm');
    else result.push(warmth <= 42 ? 'cool' : 'neutral');
    if (warmth >= 68) result.push('golden');
    if (contrast >= 55) result.push('high-contrast');
    else if (contrast < 30) result.push('low-contrast', 'soft');
    return result;
  }

  // A blob worker also runs when index.html was opened directly from disk.
  let worker;
  function analyze(data) {
    if (worker === undefined) {
      const code = `onmessage = e => postMessage((${measure})(e.data))`;
      const url = URL.createObjectURL(new Blob([code], {type:'text/javascript'}));
      try { worker = new Worker(url) } catch { worker = null }
      URL.revokeObjectURL(url);
    }
    if (!worker) return measure(data);
    // Only one video frame is decoded at a time.
    return new Promise(resolve => {
      worker.onmessage = e => resolve(e.data);
      worker.onerror = () => {
        worker.terminate();
        worker = null;
        resolve(measure(data));
      };
      worker.postMessage(data);
    });
  }

  function waitFor(video, event, signal) {
    return new Promise((resolve, reject) => {
      const clean = () => {
        clearTimeout(timer);
        video.removeEventListener(event, done);
        video.removeEventListener('error', fail);
        signal.removeEventListener('abort', fail);
      };
      const done = () => { clean(); resolve() };
      const fail = () => { clean(); reject(signal.reason || new Error('Cannot decode this video')) };
      const timer = setTimeout(fail, 15000);
      video.addEventListener(event, done);
      video.addEventListener('error', fail);
      signal.addEventListener('abort', fail);
    });
  }

  async function indexVideo(source, signal, onFrame) {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    try {
      const ready = waitFor(video, 'loadeddata', signal);
      video.src = source.url;
      await ready;
      if (video.duration === Infinity) {
        // Some MediaRecorder WebM files omit the duration header.
        const end = waitFor(video, 'seeked', signal);
        video.currentTime = Number.MAX_SAFE_INTEGER;
        await end;
      }
      if (!video.videoWidth || !Number.isFinite(video.duration) || !video.duration) {
        throw new Error('Missing video track or duration');
      }
      source.duration = video.duration;
      const step = Math.max(source.interval, source.duration / 120);
      source.total = Math.min(120, Math.ceil(source.duration / step));
      const scale = Math.min(1, 360 / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      for (let i = source.shots.length; i < source.total; i++) {
        signal.throwIfAborted();
        const timestamp = i * step;
        if (video.currentTime !== timestamp) {
          const readyFrame = waitFor(video, 'seeked', signal);
          video.currentTime = timestamp;
          await readyFrame;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const traits = await analyze(ctx.getImageData(0, 0, canvas.width, canvas.height).data);
        signal.throwIfAborted();
        onFrame({
          timestamp, duration: Math.min(step, source.duration - timestamp),
          thumbUrl: canvas.toDataURL('image/jpeg', .83), ...traits, tags: tags(traits)
        });
      }
    } finally {
      video.removeAttribute('src');
      video.load();
    }
  }
  Object.assign(window.GlyphTrace, { indexVideo, tags });
})();
