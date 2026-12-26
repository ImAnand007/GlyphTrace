(() => {
  'use strict';

  const { Galaxy, icon, tags, indexVideo, formatTimecode, buildExport, downloadFile } = window.GlyphTrace;
  const $ = id => document.getElementById(id);
  const list = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function iconButton(className, type, label, action) {
    const node = el('button', className);
    node.innerHTML = icon(type);
    node.title = label;
    node.setAttribute('aria-label', label);
    node.onclick = action;
    return node;
  }

  const titles = ['Summit at sunset', 'Alpine range', 'Window light', 'Breaking tide', 'Night drive',
    'Forest light', 'Sand dunes', 'In orbit', 'Rainy alley', 'Inside the wave', 'Wild horse',
    'Waterfall', 'City skyline', 'Red light', 'Mountain lake', 'Desert highway'];
  const scores = [[89,100,51],[71,1,44],[51,78,53],[88,33,68],[46,55,38],[51,52,44],
    [79,100,46],[76,33,71],[44,50,43],[124,27,64],[109,92,63],[92,40,52],[71,62,45],
    [29,81,20],[125,11,48],[100,67,54]];
  const sourceNames = ['Alpine_Escape.mp4', 'City_After_Dark.mp4', 'Beyond_the_Blue.mov'];
  const sourceIndexes = [0,0,1,2,1,0,0,2,1,2,0,2,1,1,2,2];
  const sampleTimes = [24,8,34,42,16,12,19,11,21,46,30,28,28,38,21,51];
  let sources = [], shots = [], matches = [], pins = [], sourceFilter = null;
  let sampleProject = true, view = 'galaxy', mood = '', format = 'edl';
  let nextId = 0, controller, queuedIndex = false, notifyTimer, draggedPin;
  const cloud = $('cloud'), grid = $('grid'), strip = $('gt-filmstrip'), search = $('gt-text-filter');
  const scene = $('gt-cluster-container'), viewer = $('gt-viewport'), preview = $('preview');
  const player = $('gt-video-player'), still = $('still'), exportDialog = $('gt-export-modal');
  const galaxy = new Galaxy(scene, value => {
    $('zoom-level').textContent = Math.round(value * 100) + '%';
    $('zoom-out').disabled = value <= .35;
    $('zoom-in').disabled = value >= 4;
  });

  function thumbnail(shot, className = '') {
    const thumb = el('span', 'thumb ' + className);
    if (shot?.sample != null) {
      thumb.classList.add('sample');
      thumb.style.backgroundPosition = ((shot.sample % 4) * 100 / 3) + '% ' +
        (Math.floor(shot.sample / 4) * 100 / 3) + '%';
    } else if (shot?.thumbUrl) {
      thumb.style.backgroundImage = 'url("' + shot.thumbUrl + '")';
    }
    return thumb;
  }

  function shotTitle(shot) {
    return shot.title || shot.fileName + ' at ' + formatTimecode(shot.timestamp);
  }

  function notify(message) {
    clearTimeout(notifyTimer);
    $('gt-toast').textContent = message;
    $('gt-toast').hidden = false;
    notifyTimer = setTimeout(() => { $('gt-toast').hidden = true }, 3500);
  }

  function setProject(useSample) {
    controller?.abort();
    queuedIndex = false;
    sources.forEach(source => { if (source.url) URL.revokeObjectURL(source.url) });
    sampleProject = useSample;
    sources = useSample ? sourceNames.map((name, sample) => ({
      id: ++nextId, name, sample, shots: [], state: 'done', duration: [72,62,84][sample]
    })) : [];
    if (useSample) {
      titles.forEach((title, sample) => {
        const source = sources[sourceIndexes[sample]];
        const [brightness, warmth, contrast] = scores[sample];
        const traits = { brightness, warmth, contrast };
        source.shots.push({
          id: ++nextId, sample, title, source, fileName: source.name,
          timestamp: sampleTimes[sample], duration: 2, ...traits, tags: tags(traits)
        });
      });
    }
    pins = [0,1,8,4,3].map(index => sources.flatMap(source => source.shots).find(s => s.sample === index)).filter(Boolean);
    $('project-name').textContent = useSample ? 'Sample project' : 'Local project';
    $('project-name').dataset.short = useSample ? 'Sample' : 'Local';
    resetFilters(false);
    galaxy.home();
    renderLibrary();
  }

  function renderSources() {
    const target = $('gt-file-list');
    const oldFocus = target.contains(document.activeElement) ? document.activeElement.dataset.focus : null;
    target.replaceChildren();
    $('source-count').textContent = sources.length;
    for (const source of sources) {
      const selected = sourceFilter === source.id;
      const row = el('div', 'source' + (selected ? ' selected' : ''));
      const control = el('button', 'plain source-main');
      control.dataset.focus = 'source-' + source.id;
      control.setAttribute('aria-pressed', selected);
      control.title = source.name;
      const copy = el('span', 'source-copy');
      let status = source.shots.length + (source.shots.length === 1 ? ' shot' : ' shots');
      if (source.state === 'error') status += ' · Cannot decode';
      else if (source.state !== 'done') status += ' · ' + source.state;
      else if (source.duration) status += ' · ' + formatTimecode(source.duration).split('.')[0];
      copy.append(el('span', 'name', source.name), el('span', 'meta', status));
      control.append(thumbnail(source.shots[0]), copy);
      control.onclick = () => {
        sourceFilter = selected ? null : source.id;
        renderSources();
        applyFilters();
        if (document.body.classList.contains('drawer')) toggleDrawer(false);
      };
      row.append(control);
      if (source.url) {
        const remove = iconButton('icon-btn', 'trash', 'Remove ' + source.name, () => {
          confirmAction('Remove video?', 'Its shots and pins will be removed from this session.', 'Remove', () => {
            if (workingSource === source) controller?.abort();
            sources = sources.filter(item => item !== source);
            pins = pins.filter(shot => shot.source !== source);
            if (sourceFilter === source.id) sourceFilter = null;
            URL.revokeObjectURL(source.url);
            renderLibrary();
            updateProgress();
          });
        });
        remove.dataset.focus = 'remove-' + source.id;
        row.append(remove);
      }
      target.append(row);
    }
    if (!sources.length) target.append(el('p', 'meta no-sources', 'Import a video to start exploring.'));
    if (oldFocus) list('button', target).find(node => node.dataset.focus === oldFocus)?.focus({ preventScroll: true });
  }

  const ranges = [['brightness','Brightness',255,'sun'],['warmth','Warmth',100,'temp'],['contrast','Contrast',100,'contrast']]
    .map(([key, label, max, symbol]) => {
      const row = el('div', 'range-row');
      const title = el('div', 'range-label');
      title.innerHTML = icon(symbol);
      const output = el('output');
      title.append(el('span', null, label), output);
      const track = el('div', 'range ' + key);
      const inputs = ['Minimum', 'Maximum'].map((bound, index) => {
        const input = el('input');
        input.type = 'range';
        input.min = '0';
        input.max = max;
        input.value = index ? max : 0;
        input.setAttribute('aria-label', bound + ' ' + label.toLowerCase());
        track.append(input);
        return input;
      });
      const [low, high] = inputs;
      const sync = () => {
        track.style.setProperty('--left', low.valueAsNumber / max * 100 + '%');
        track.style.setProperty('--right', (1 - high.valueAsNumber / max) * 100 + '%');
        output.textContent = low.value + '–' + high.value;
      };
      for (const input of inputs) input.oninput = () => {
        if (low.valueAsNumber > high.valueAsNumber) input.value = input === low ? high.value : low.value;
        sync();
        applyFilters();
      };
      track.onpointerdown = event => {
        if (event.target !== track) return;
        const box = track.getBoundingClientRect();
        const value = Math.round((event.clientX - box.left) / box.width * max);
        const input = Math.abs(value - low.value) < Math.abs(value - high.value) ? low : high;
        input.value = value;
        input.focus();
        input.oninput();
      };
      row.append(title, track);
      $('ranges').append(row);
      sync();
      return { key, max, low, high, sync };
    });

  function resetFilters(render = true) {
    sourceFilter = null;
    search.value = mood = '';
    for (const { max, low, high, sync } of ranges) {
      low.value = 0;
      high.value = max;
      sync();
    }
    if (render) { renderSources(); applyFilters() }
  }

  function shotCard(shot) {
    const item = el('div', 'shot' + (shot.sample === 0 ? ' featured' : ''));
    item.dataset.shot = shot.id;
    const frame = el('button', 'frame');
    frame.setAttribute('aria-label', 'Pin ' + shotTitle(shot));
    frame.title = shotTitle(shot) + ' · ' + formatTimecode(shot.timestamp);
    const badge = el('span', 'pin-mark');
    badge.innerHTML = icon('pin');
    frame.append(thumbnail(shot), el('span', 'stamp', formatTimecode(shot.timestamp)), badge);
    frame.onclick = event => {
      if (view === 'galaxy' && event.pointerType === 'touch') showPreview(shot, matches);
      else if (event.detail <= 2) togglePin(shot, event.detail !== 2);
    };
    frame.ondblclick = () => showPreview(shot, matches);
    frame.onkeydown = event => {
      if (event.code !== 'Space') return;
      event.preventDefault();
      if (!event.repeat) showPreview(shot, matches);
    };
    item.append(frame, iconButton('shot-play', 'play', 'Preview ' + shotTitle(shot), () => showPreview(shot, matches)));
    updateCard(item);
    return item;
  }

  function updateCard(item) {
    const active = pins.some(shot => shot.id === Number(item.dataset.shot));
    item.firstChild.classList.toggle('pinned', active);
    item.firstChild.setAttribute('aria-pressed', active);
    item.querySelector('.pin-mark').hidden = !active;
  }

  function renderLibrary() {
    shots = sources.flatMap(source => source.shots).sort((a, b) => {
      if (a.sample != null && b.sample != null) return a.sample - b.sample;
      return a.source.id - b.source.id || a.timestamp - b.timestamp;
    });
    renderSources();
    cloud.replaceChildren(...shots.map(shotCard));
    galaxy.setShots(shots);
    applyFilters();
    renderPins();
  }

  function applyFilters() {
    const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    matches = shots.filter(shot => {
      if (sourceFilter !== null && shot.source.id !== sourceFilter) return false;
      if (mood && !shot.tags.includes(mood)) return false;
      if (!ranges.every(({key, low, high}) => shot[key] >= low.valueAsNumber && shot[key] <= high.valueAsNumber)) return false;
      const haystack = [shot.title, shot.fileName, ...shot.tags].join(' ').toLowerCase();
      return terms.every(term => haystack.includes(term));
    });
    const visible = new Set(matches.map(shot => shot.id));
    for (const node of cloud.children) node.hidden = !visible.has(Number(node.dataset.shot));
    for (const chip of list('#gt-mood-chips button')) chip.setAttribute('aria-pressed', chip.dataset.query === mood);
    $('clear-search').hidden = !search.value;
    $('gt-stats-pill').textContent = matches.length + ' / ' + shots.length + ' shots';
    $('empty').hidden = Boolean(matches.length);
    const action = $('empty-action');
    if (!matches.length && shots.length) {
      $('empty-title').textContent = 'No matching shots';
      $('empty-description').textContent = 'Try a shorter search or reset your filters.';
      action.textContent = 'Reset filters';
      action.onclick = () => resetFilters();
    } else if (!matches.length) {
      $('empty-title').textContent = controller ? 'Indexing videos' : 'Your shots will appear here';
      $('empty-description').textContent = controller ? 'GlyphTrace is reading frames from your videos.' : 'Import a video or open the sample project.';
      action.textContent = 'Import videos';
      action.onclick = () => $('gt-video-input').click();
    }
    if (view === 'grid') renderGrid();
    $('gt-export-top').disabled = !matches.length && !pins.length;
    if (exportDialog.open) updateExport();
  }

  function renderGrid() {
    grid.replaceChildren(...matches.map(shot => {
      const card = el('div');
      const label = el('div', 'grid-label', shot.title || shot.fileName);
      label.title = label.textContent;
      card.append(shotCard(shot), label);
      return card;
    }));
  }

  function setView(mode) {
    view = mode;
    viewer.classList.toggle('grid-mode', mode === 'grid');
    $('grid-view').setAttribute('aria-pressed', mode === 'grid');
    $('galaxy-view').setAttribute('aria-pressed', mode === 'galaxy');
    scene.hidden = mode === 'grid';
    grid.hidden = mode !== 'grid';
    if (mode === 'grid') renderGrid();
    else galaxy.layout();
  }

  function togglePin(shot, announce = true) {
    const active = pins.includes(shot);
    pins = active ? pins.filter(item => item !== shot) : [...pins, shot];
    renderPins();
    if (announce) notify(active ? 'Shot removed from filmstrip' : 'Shot pinned to filmstrip');
  }

  function reorder(shot, index) {
    const from = pins.indexOf(shot);
    if (from < 0 || index < 0 || index >= pins.length || from === index) return;
    pins.splice(from, 1);
    pins.splice(index, 0, shot);
    renderPins();
    strip.querySelector('[data-id="' + shot.id + '"] .pin-open')?.focus({ preventScroll: true });
    notify('Shot moved to position ' + (index + 1));
  }

  function renderPins() {
    const scrolled = strip.scrollLeft;
    const fragment = document.createDocumentFragment();
    pins.forEach((shot, index) => {
      const card = el('div', 'pin-card');
      card.dataset.id = shot.id;
      card.draggable = true;
      const open = el('button', 'pin-open');
      open.title = 'Preview ' + shotTitle(shot);
      open.setAttribute('aria-label', open.title);
      open.append(thumbnail(shot), el('span', 'order', String(index + 1).padStart(2, '0')), el('span', 'stamp', formatTimecode(shot.timestamp)));
      open.onclick = () => showPreview(shot, pins);
      open.onkeydown = event => {
        if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        reorder(shot, index + (event.key === 'ArrowLeft' ? -1 : 1));
      };
      const controls = el('div', 'pin-controls');
      const left = iconButton('icon-btn', 'left', 'Move shot earlier', () => reorder(shot, index - 1));
      const right = iconButton('icon-btn', 'right', 'Move shot later', () => reorder(shot, index + 1));
      left.disabled = !index;
      right.disabled = index === pins.length - 1;
      controls.append(left, right);
      const unpin = iconButton('unpin icon-btn', 'close', 'Unpin ' + shotTitle(shot), () => {
        togglePin(shot);
        (strip.querySelectorAll('.pin-open')[Math.min(index, pins.length - 1)] || strip.querySelector('.add-pin')).focus();
      });
      card.append(open, controls, unpin);
      card.ondragstart = event => {
        draggedPin = shot;
        event.dataTransfer.setData('text/plain', String(shot.id));
        event.dataTransfer.effectAllowed = 'move';
        card.classList.add('is-dragged');
      };
      card.ondragover = event => {
        if (!draggedPin || draggedPin === shot) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        card.classList.add('is-target');
      };
      card.ondragleave = () => card.classList.remove('is-target');
      card.ondrop = event => {
        if (!draggedPin) return;
        event.preventDefault();
        reorder(draggedPin, index);
      };
      card.ondragend = () => {
        draggedPin = null;
        list('.is-dragged,.is-target', strip).forEach(node => node.classList.remove('is-dragged','is-target'));
      };
      fragment.append(card);
    });
    const add = el('button', 'add-pin');
    add.innerHTML = icon('plus') + (shots.length ? 'Pin a shot' : 'Import videos');
    add.onclick = () => {
      if (!shots.length) $('gt-video-input').click();
      else if (!matches.length) search.focus();
      else (view === 'grid' ? grid : cloud).querySelector('.shot:not([hidden]) .frame')?.focus();
    };
    fragment.append(add);
    strip.replaceChildren(fragment);
    strip.scrollLeft = scrolled;
    $('gt-pin-count').textContent = pins.length;
    $('play-sequence').disabled = $('gt-clear-pins').disabled = !pins.length;
    $('gt-export-top').disabled = !matches.length && !pins.length;
    list('.shot').forEach(updateCard);
    if (preview.open) updatePreviewPin();
  }

  let sequence = [], current = 0, playing = false, slideTimer;
  function updatePreviewPin() {
    const pinned = pins.includes(sequence[current]);
    $('preview-pin').setAttribute('aria-pressed', pinned);
    $('preview-pin').lastElementChild.textContent = pinned ? 'Unpin' : 'Pin';
  }

  function setPlaying(active) {
    clearTimeout(slideTimer);
    playing = active;
    const button = $('play');
    button.innerHTML = icon(active ? 'pause' : 'play');
    button.setAttribute('aria-label', active ? 'Pause' : 'Play');
    if (!active) { player.pause(); return }
    const shot = sequence[current];
    if (shot.sample != null) slideTimer = setTimeout(finishShot, shot.duration * 1000);
    else {
      if (player.currentTime < shot.timestamp || player.currentTime >= shot.timestamp + shot.duration) player.currentTime = shot.timestamp;
      player.play().catch(() => { if (sequence[current] === shot) setPlaying(false) });
    }
  }

  function finishShot() {
    if (playing && current < sequence.length - 1) displayShot(current + 1, true);
    else setPlaying(false);
  }

  function displayShot(index, autoplay = playing) {
    setPlaying(false);
    current = index;
    const shot = sequence[index];
    const sample = shot.sample != null;
    $('preview-title').textContent = shot.title || shot.fileName;
    $('preview-title').title = shot.fileName;
    $('shot-position').textContent = (index + 1) + ' / ' + sequence.length;
    $('time').textContent = formatTimecode(shot.timestamp);
    $('previous').disabled = index === 0;
    $('next').disabled = index === sequence.length - 1;
    $('shot-info').replaceChildren(
      el('span', null, 'Brightness ' + shot.brightness), el('span', null, 'Warmth ' + shot.warmth),
      el('span', null, 'Contrast ' + shot.contrast), el('span', null, shot.tags.join(' · '))
    );
    player.hidden = sample;
    still.hidden = !sample;
    still.replaceChildren(sample ? thumbnail(shot) : '');
    if (!sample) {
      player.poster = shot.thumbUrl;
      if (player.src !== shot.source.url) player.src = shot.source.url;
      player.currentTime = shot.timestamp;
    }
    updatePreviewPin();
    if (autoplay) setPlaying(true);
  }

  function showPreview(shot, playlist, autoplay = false) {
    sequence = [...playlist];
    const index = sequence.indexOf(shot);
    if (index === -1) return;
    displayShot(index, autoplay);
    if (!preview.open) preview.showModal();
  }

  player.ontimeupdate = () => {
    const shot = sequence[current];
    if (!preview.open || shot?.sample != null || !shot) return;
    $('time').textContent = formatTimecode(player.currentTime);
    if (playing && player.currentTime >= shot.timestamp + shot.duration - .03) finishShot();
  };
  player.onended = finishShot;
  player.onplay = () => {
    playing = true;
    $('play').innerHTML = icon('pause');
    $('play').setAttribute('aria-label', 'Pause');
  };
  player.onpause = () => { if (player.paused && !player.ended && playing) setPlaying(false) };
  player.onerror = () => {
    if (!preview.open || player.hidden) return;
    setPlaying(false);
    $('time').textContent = 'Video unavailable';
  };
  preview.onclose = () => {
    setPlaying(false);
    player.removeAttribute('src');
    player.load();
    sequence = [];
  };
  $('previous').onclick = () => displayShot(current - 1);
  $('next').onclick = () => displayShot(current + 1);
  $('play').onclick = () => setPlaying(!playing);
  $('preview-pin').onclick = () => togglePin(sequence[current]);
  $('play-sequence').onclick = () => showPreview(pins[0], pins, true);
  $('gt-clear-pins').onclick = () => { pins = []; renderPins(); notify('Filmstrip cleared') };
  $('collapse').onclick = () => {
    const hidden = strip.hidden = !strip.hidden;
    $('collapse').setAttribute('aria-expanded', !hidden);
    $('collapse').setAttribute('aria-label', hidden ? 'Expand filmstrip' : 'Collapse filmstrip');
  };

  function exportShots() {
    return exportDialog.querySelector('input[name=scope]:checked').value === 'pinned' ? pins : matches;
  }
  function updateExport() {
    $('gt-scope-pinned').textContent = pins.length;
    $('gt-scope-filtered').textContent = matches.length;
    $('gt-confirm-export').disabled = !exportShots().length;
    $('format-note').textContent = {
      edl: 'EDL uses 30 fps non-drop timecode.',
      csv: 'CSV includes the time ranges, visual traits, and tags.',
      json: 'JSON includes shot order, time ranges, visual traits, and tags.'
    }[format];
  }
  $('gt-export-top').onclick = () => {
    exportDialog.querySelector('input[value=' + (pins.length ? 'pinned' : 'filtered') + ']').checked = true;
    updateExport();
    exportDialog.showModal();
  };
  exportDialog.onchange = updateExport;
  for (const button of list('#gt-format-grid button')) button.onclick = () => {
    format = button.dataset.format;
    list('#gt-format-grid button').forEach(item => item.setAttribute('aria-pressed', item === button));
    updateExport();
  };
  $('gt-confirm-export').onclick = () => {
    const selected = exportShots();
    if (!selected.length) return;
    const file = buildExport(selected, format);
    downloadFile(file.content, 'glyphtrace-cut-list.' + file.ext, file.mime);
    exportDialog.close();
    notify('Cut list downloaded');
  };

  let workingSource;
  function updateProgress() {
    $('gt-progress-container').hidden = !controller;
    $('gt-start-index').hidden = Boolean(controller) || !sources.some(source => source.state === 'queued' || source.state === 'paused');
    const source = workingSource;
    if (controller && source) {
      $('gt-progress-label').textContent = source.total
        ? 'Indexing ' + source.shots.length + ' / ' + source.total
        : 'Reading video…';
      $('gt-progress-label').title = source.name;
      if (source.total) $('progress').value = source.shots.length / source.total * 100;
      else $('progress').removeAttribute('value');
    }
  }

  async function startIndex() {
    if (controller) return;
    controller = new AbortController();
    const { signal } = controller;
    updateProgress();
    applyFilters();
    let failures = 0, added = 0;
    try {
      for (const source of sources) {
        if (signal.aborted) break;
        if (!['queued','paused'].includes(source.state) || !sources.includes(source)) continue;
        workingSource = source;
        source.state = 'indexing';
        renderSources();
        updateProgress();
        try {
          await indexVideo(source, signal, frame => {
            source.shots.push({ ...frame, id: ++nextId, source, fileName: source.name });
            updateProgress();
            added++;
          });
          source.state = 'done';
        } catch {
          source.state = signal.aborted ? 'paused' : 'error';
          if (!signal.aborted) failures++;
        }
        renderLibrary();
      }
    } finally {
      workingSource = controller = null;
      updateProgress();
      applyFilters();
      if (failures) notify(failures + (failures === 1 ? ' video could' : ' videos could') + ' not be decoded by this browser');
      else if (added && !signal.aborted) notify(added + (added === 1 ? ' shot' : ' shots') + ' indexed');
      if (queuedIndex) { queuedIndex = false; startIndex() }
    }
  }

  function importFiles(files) {
    const videos = [...files].filter(file => file.type.startsWith('video/') || /\.(mp4|mov|mkv|m4v|avi|webm|ogv|mpeg|mpg|mts|m2ts|3gp)$/i.test(file.name));
    if (!videos.length) { notify('Choose a video file to import'); return }
    if (sampleProject) setProject(false);
    const interval = Number($('gt-interval').value);
    let added = 0;
    for (const file of videos) {
      const fingerprint = [file.name, file.size, file.lastModified].join('\0');
      if (sources.some(source => source.fingerprint === fingerprint)) continue;
      sources.push({ id: ++nextId, name: file.name, fingerprint, url: URL.createObjectURL(file), interval, shots: [], state: 'queued' });
      added++;
    }
    if (!added) { notify('These videos are already in the project'); return }
    if (controller?.signal.aborted) queuedIndex = true;
    renderSources();
    startIndex();
    if (document.body.classList.contains('drawer')) toggleDrawer(false);
  }

  const fileInput = $('gt-video-input');
  fileInput.onchange = () => { importFiles(fileInput.files); fileInput.value = '' };
  for (const id of ['gt-load-video','add-file']) $(id).onclick = () => fileInput.click();
  for (const interval of [.5,1,1.5,2,3,4,5,8,10]) {
    const option = el('option', null, interval + ' s');
    option.value = interval;
    $('gt-interval').append(option);
  }
  $('gt-interval').value = 2;
  $('gt-stop-index').onclick = () => controller?.abort();
  $('gt-start-index').onclick = startIndex;
  let dragDepth = 0;
  const drop = $('gt-drop-overlay');
  const isFileDrag = event => event.dataTransfer?.types.includes('Files');
  document.addEventListener('dragenter', event => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    dragDepth++;
    drop.hidden = false;
  });
  document.addEventListener('dragover', event => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  });
  document.addEventListener('dragleave', () => {
    if (dragDepth > 0 && --dragDepth === 0) drop.hidden = true;
  });
  document.addEventListener('drop', event => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    dragDepth = 0;
    drop.hidden = true;
    importFiles(event.dataTransfer.files);
  });

  for (const button of list('[data-close]')) button.onclick = () => button.closest('dialog').close();
  function confirmAction(title, description, label, action) {
    $('confirm-title').textContent = title;
    $('confirm-body').textContent = description;
    $('proceed').textContent = label;
    $('proceed').onclick = () => { $('confirm').close(); action() };
    $('confirm').showModal();
  }
  function toggleProjectMenu(open) {
    $('project-menu').hidden = !open;
    $('project-toggle').setAttribute('aria-expanded', open);
  }
  $('project-toggle').onclick = () => toggleProjectMenu($('project-menu').hidden);
  document.addEventListener('click', event => { if (!event.target.closest('.project')) toggleProjectMenu(false) });
  function changeProject(sample) {
    toggleProjectMenu(false);
    if (sources.some(source => source.url)) {
      confirmAction('Switch project?', 'Your imported videos and pinned shots will be cleared from this session.',
        'Switch project', () => setProject(sample));
    } else setProject(sample);
  }
  $('new-project').onclick = () => changeProject(false);
  $('sample').onclick = () => changeProject(true);

  function toggleDrawer(open) {
    document.body.classList.toggle('drawer', open);
    $('dismiss-sidebar').hidden = !open;
    $('open-sidebar').setAttribute('aria-expanded', open);
    $('sidebar').inert = !open && document.body.classList.contains('expanded');
    viewer.inert = open;
    $('tray').inert = open || document.body.classList.contains('expanded');
    document.querySelector('.topbar').inert = open || document.body.classList.contains('expanded');
    $(open ? 'close-sidebar' : 'open-sidebar').focus();
  }
  $('open-sidebar').onclick = () => toggleDrawer(true);
  for (const id of ['close-sidebar','dismiss-sidebar']) $(id).onclick = () => toggleDrawer(false);
  window.matchMedia('(max-width: 920px)').addEventListener('change', event => {
    if (!event.matches && document.body.classList.contains('drawer')) toggleDrawer(false);
  });

  function toggleExpand() {
    const open = document.body.classList.toggle('expanded');
    $('expand').innerHTML = icon(open ? 'shrink' : 'expand');
    $('expand').setAttribute('aria-pressed', open);
    $('expand').setAttribute('aria-label', open ? 'Exit expanded view' : 'Expand view');
    const canCover = !document.body.classList.contains('drawer');
    if (canCover) $('sidebar').inert = open;
    document.querySelector('.topbar').inert = open;
    $('tray').inert = open;
  }
  $('expand').onclick = toggleExpand;
  $('zoom-in').onclick = () => galaxy.zoomTo(galaxy.zoom * 1.2);
  $('zoom-out').onclick = () => galaxy.zoomTo(galaxy.zoom / 1.2);
  $('zoom-level').onclick = () => galaxy.zoomTo(1);
  $('gt-reset-cam').onclick = () => galaxy.home();
  $('gt-toggle-axes').onclick = () => {
    galaxy.axes = !galaxy.axes;
    $('gt-toggle-axes').setAttribute('aria-checked', galaxy.axes);
    if (galaxy.axes) setView('galaxy');
    galaxy.layout();
    galaxy.home();
  };
  $('galaxy-view').onclick = () => setView('galaxy');
  $('grid-view').onclick = () => setView('grid');
  search.oninput = applyFilters;
  $('clear-search').onclick = () => { search.value = ''; applyFilters(); search.focus() };
  $('gt-clear-filters').onclick = () => resetFilters();
  $('gt-mood-chips').onclick = event => {
    const chip = event.target.closest('[data-query]');
    if (!chip) return;
    mood = chip.dataset.query === mood ? '' : chip.dataset.query;
    applyFilters();
  };
  for (const id of ['help','shortcuts']) $(id).onclick = () => $('guide').showModal();

  document.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if (document.querySelector('dialog[open]')) return;
    if (key === 'escape') {
      if (document.body.classList.contains('drawer')) toggleDrawer(false);
      else if (!$('project-menu').hidden) { toggleProjectMenu(false); $('project-toggle').focus() }
      else if (document.body.classList.contains('expanded')) toggleExpand();
      return;
    }
    if (event.altKey || event.metaKey || event.ctrlKey || event.target.closest?.('input,select,textarea,[contenteditable]')) return;
    if (key === '/') { event.preventDefault(); search.focus() }
    else if (key === 'g') setView(view === 'galaxy' ? 'grid' : 'galaxy');
    else if (key === 'r') galaxy.home();
    else if (key === 'f') toggleExpand();
    else if (key === '?') $('guide').showModal();
    else if (key === '+' || key === '=') galaxy.zoomTo(galaxy.zoom * 1.2);
    else if (key === '-' || key === '−') galaxy.zoomTo(galaxy.zoom / 1.2);
  });

  setProject(true);
})();
