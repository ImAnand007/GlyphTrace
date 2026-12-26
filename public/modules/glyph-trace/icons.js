(() => {
  const paths = {
    down: 'M6 9l6 6 6-6',
    plus: 'M5 12h14M12 5v14',
    minus: 'M5 12h14',
    close: 'M6 6l12 12M18 6 6 18',
    help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 4.6 2.5c-1.4.8-1.6 1.2-1.6 2.5M12 17h.01',
    download: 'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
    upload: 'M12 16V3m-5 5 5-5 5 5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
    film: 'M4 3h16q1 0 1 1v16q0 1-1 1H4q-1 0-1-1V4q0-1 1-1ZM7 3v18M17 3v18M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4',
    sliders: 'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h3m4 0h11M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm7 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm-8 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
    reset: 'M3 4v6h6M3.6 9A9 9 0 1 1 4 16',
    axis: 'M12 3v10l8 4M12 13l-8 4M10 5l2-2 2 2M7 18l-3-1 1-3m14 0 1 3-3 1',
    keyboard: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM6 9h.2m3.8 0h.2m3.8 0h.2m3.8 0h.2M6 12h.2m3.8 0h.2m3.8 0h.2m3.8 0h.2M9 15h6',
    search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Zm-2 5.5 5 5',
    orbit: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm-1-9.5A10 10 0 0 1 22 12m-1.5 5A10 10 0 0 1 8 21M4 18a10 10 0 0 1 5-15.5M15 3a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM7 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm16-5a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
    grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5',
    moon: 'M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z',
    flame: 'M12 22c-7 0-10-7-5-13 0 3 2 4 2 4 4-5-1-8 3-11 0 5 7 6 7 13a7 7 0 0 1-7 7Z',
    snow: 'M12 2v20M9 4l3 3 3-3M9 20l3-3 3 3M3 7l18 10M3 10l4.1-1.1L6 5M18 19l-1.1-4 4.1-1M3 17 21 7M6 19l1-4-4-1M18 5l-1 4 4 1',
    contrast: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0ZM12 2.5v19',
    temp: 'M9 4a3 3 0 0 1 6 0v8.5a5 5 0 1 1-6 0ZM12 10v7m1 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z',
    pin: 'M14 3l7 7-2 1-4 4v4L5 9h4l4-4zM10 14l-7 7',
    mouse: 'M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0ZM12 2v8M5 10h14',
    wheel: 'M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0ZM12 7v4',
    focus: 'M8 3H5Q3 3 3 5v3m13-5h3q2 0 2 2v3M3 16v3q0 2 2 2h3m8 0h3q2 0 2-2v-3M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
    expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',
    shrink: 'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6',
    play: 'M6 4.5q0-1.5 1.5-.7l13 7.4q1.4.8 0 1.6l-13 7.4q-1.5.8-1.5-.7Z',
    pause: 'M8 5v14M16 5v14',
    next: 'M4 5v14l11-7ZM19 5v14',
    previous: 'M20 5v14L9 12ZM5 5v14',
    more: 'M5 12h.1m6.9 0h.1m6.9 0h.1',
    check: 'M4 12l5 5L20 6',
    left: 'M15 6l-6 6 6 6',
    right: 'M9 6l6 6-6 6',
    trash: 'M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7'
  };
  function icon(name) {
    const fill = name === 'contrast' ? '<path fill="currentColor" d="M12 2.5a9.5 9.5 0 0 0 0 19Z"/>' : '';
    return `<svg class="ic i-${name}" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="${paths[name]}"/>${fill}</svg>`;
  }
  window.GlyphTrace.icon = icon;
  document.querySelectorAll('[data-icon]').forEach(el => el.outerHTML = icon(el.dataset.icon));
})();
