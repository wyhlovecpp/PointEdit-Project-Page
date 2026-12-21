(() => {
  'use strict';

  const data = window.POINTEDIT_CASES;
  const palette = ['#ff6241', '#37d5f7', '#ffcf38'];
  const ns = 'http://www.w3.org/2000/svg';
  const taskNames = ['Move', 'Rotate', 'Scale', 'Articulate', 'Insert', 'Remove'];
  const asset = (item, key) => `assets/preview_cases/${item.id}/${item.files[key]}`;
  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  };
  const svg = (tag, attributes) => {
    const element = document.createElementNS(ns, tag);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
    return element;
  };

  function picture(item, key, alt, loading = 'lazy') {
    const image = node('img', '');
    const reference = key === 'reference';
    image.src = asset(item, key);
    image.alt = alt;
    image.width = reference ? item.ref_w : item.w;
    image.height = reference ? item.ref_h : item.h;
    image.loading = loading;
    image.decoding = 'async';
    return image;
  }

  function overlay(item, slot, showSource) {
    const width = slot === 1 ? item.ref_w : item.w;
    const height = slot === 1 ? item.ref_h : item.h;
    const artwork = svg('svg', {
      class: 'overlay',
      viewBox: `0 0 ${width} ${height}`,
      'aria-hidden': 'true',
    });
    const normalRadius = Math.hypot(width, height) * 0.0086;
    item.pairs.forEach(({ slot: sourceSlot, src, dst }, index) => {
      const color = dst ? palette[index % palette.length] : palette[0];
      const distance = dst && sourceSlot === slot ? Math.hypot(dst[0] - src[0], dst[1] - src[1]) : Infinity;
      const radius = distance > 0 ? Math.min(normalRadius, distance / 3) : normalRadius;
      const compact = distance > 0 && distance < normalRadius * 4;
      const marker = compact ? { class: 'compact' } : {};
      if (slot === 0 && dst && showSource && sourceSlot === slot) {
        const [x1, y1] = src;
        const [x2, y2] = dst;
        const line = { x1, y1, x2, y2, 'stroke-linecap': 'round' };
        artwork.append(svg('line', { ...line, stroke: '#15171a', 'stroke-width': radius * 0.42 }));
        artwork.append(svg('line', { ...line, stroke: color, 'stroke-width': radius * 0.22 }));
      }
      if (slot === 0 && dst) {
        artwork.append(
          svg('circle', {
            ...marker,
            cx: dst[0],
            cy: dst[1],
            r: radius,
            fill: 'none',
            stroke: '#15171a',
            'stroke-width': radius * 0.53,
          }),
        );
        artwork.append(
          svg('circle', {
            ...marker,
            cx: dst[0],
            cy: dst[1],
            r: radius,
            fill: 'none',
            stroke: color,
            'stroke-width': radius * 0.31,
          }),
        );
      }
      if (showSource && sourceSlot === slot) {
        artwork.append(
          svg('circle', {
            ...marker,
            cx: src[0],
            cy: src[1],
            r: radius,
            fill: color,
            stroke: 'white',
            'stroke-width': radius * 0.19,
          }),
        );
      }
    });
    return artwork;
  }

  function media(item, key, label, points = false) {
    const reference = key === 'reference';
    const frame = node('figure', 'case-media');
    frame.style.setProperty('--native-width', (reference ? item.ref_w : item.w) + 'px');
    frame.style.setProperty('--ratio', reference ? item.ref_w / item.ref_h : item.w / item.h);
    const wrap = node('div', 'case-image');
    wrap.append(picture(item, key, label));
    if (points) wrap.append(overlay(item, reference ? 1 : 0, reference || key === 'input'));
    const caption = node('figcaption', '', label);
    const original = node(
      'a',
      'native',
      (reference ? item.ref_w : item.w) + ' × ' + (reference ? item.ref_h : item.h) + ' ↗',
    );
    original.href = asset(item, key);
    original.rel = 'noopener';
    original.target = '_blank';
    original.setAttribute('aria-label', 'Open ' + label + ' at original resolution in a new tab');
    caption.append(original);
    frame.append(wrap, caption);
    return frame;
  }

  function toggleButton(text, active, onChange) {
    const button = node('button', 'pill', text);
    button.type = 'button';
    const update = () => {
      button.classList.toggle('on', active);
      button.setAttribute('aria-pressed', String(active));
    };
    button.onclick = () => {
      active = !active;
      update();
      onChange(active);
    };
    update();
    return button;
  }

  function selector(cases, strip, select) {
    const tabs = cases.map((item, index) => {
      const button = node('button', item.files ? 'tab' : 'chip');
      button.type = 'button';
      if (item.files) {
        const removal = item.task === 'Remove';
        const thumb = picture(item, removal ? 'input' : 'ours', '');
        // Keep the subject visible when a portrait photo fills a landscape thumbnail.
        if (item.w / item.h < 1.5 && item.pairs?.length) {
          const focus = item.pairs.reduce((y, pair) => y + (pair.dst || pair.src)[1], 0);
          thumb.style.objectPosition = '50% ' + (100 * focus) / item.pairs.length / item.h + '%';
        }
        button.append(thumb);
      }
      button.append(node('span', '', item.tab_label || item.label));
      button.onclick = () => {
        tabs.forEach((tab, i) => {
          tab.classList.toggle('on', i === index);
          tab.setAttribute('aria-pressed', String(i === index));
        });
        select(item);
        if (strip.classList.contains('reel') && document.activeElement === button)
          button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      };
      return button;
    });
    strip.replaceChildren(...tabs);
    tabs[0].click();
  }

  function credits(item) {
    const result = node('div', 'case-credits');
    item.credits.forEach(({ creator, url, license }, index) => {
      const link = node('a', '', `${creator || 'Original photograph'} · ${license}`);
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const line = node('div', '');
      line.append(
        node('span', '', item.files.reference ? (index ? 'Reference: ' : 'Input: ') : 'Photo: '),
        link,
      );
      result.append(line);
    });
    return result;
  }

  const $ = (id) => document.getElementById(id);
  const menu = document.querySelector('.menu');
  function fold(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.textContent = open ? 'Close' : 'Menu';
    $('links').classList.toggle('open', open);
  }
  menu.onclick = () => fold(!$('links').classList.contains('open'));
  $('links').onclick = () => fold(false);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') fold(false);
  });

  const dialog = $('lightbox');
  let trigger, moveDetail;
  const [previous, next, dismiss] = dialog.querySelectorAll('button');
  previous.onclick = () => moveDetail(-1);
  next.onclick = () => moveDetail(1);
  dismiss.onclick = () => dialog.close();
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return;
    const b = dialog.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      dialog.close();
  });
  dialog.onkeydown = (e) => {
    if (e.key === 'ArrowRight') moveDetail(1);
    if (e.key === 'ArrowLeft') moveDetail(-1);
  };
  dialog.onclose = () => trigger?.focus({ preventScroll: true });
  const name = (item) => item.tab_label || item.task;
  function showCase(item, button, method, list = [item]) {
    trigger = button;
    function render(c) {
      $('caseTitle').textContent = [name(c), c.series || c.benchmark || 'PointEdit-Real'].join('  /  ');
      const grid = node('div', 'detail-grid');
      if (c.files.reference) grid.append(media(c, 'reference', 'Reference', true));
      grid.append(
        media(c, 'input', 'Input and points', true),
        media(c, method?.[0] || 'ours', method?.[1] || 'PointEdit'),
      );
      const controls = toggleButton('Points', true, (v) => grid.classList.toggle('hide-points', !v));
      const info = node('div', 'detail-info');
      info.append(node('p', 'instruction', c.text), controls);
      $('caseDetail').replaceChildren(info, grid, credits(c));
      previous.hidden = next.hidden = list.length < 2;
      moveDetail = (delta) => render(list[(list.indexOf(c) + delta + list.length) % list.length]);
    }
    render(item);
    dialog.showModal();
  }

  // Drag either handle to replay the recorded edit. Only the guides move along
  // the paired trajectories. Both photographs keep their original framing.
  const covers = [
    ['v5e_wm_61714140_rotate_0', 'Turn the cup clockwise', 'Drag to turn', 'above'],
    ['desk-clock-turn', 'Turn the clock to the right', 'Drag to turn', 'left'],
    ['pub__dbsr_0060', 'Open the monkey’s mouth', 'Drag to open', 'right'],
    ['pub__OBER_Wild__118', 'Remove the stone bridge and its reflection', 'Tap to remove', 'left'],
    ['v4_iso_9861_rotate_0', 'Turn the scoop and its peppercorns', 'Drag to turn', 'below'],
  ];
  const photos = [...data.covers, ...data.sets.transform];
  const opening = covers.map(([id, label, hint, side]) => {
    const item = photos.find((photo) => photo.id === id);
    return { ...item, tab_label: label, hint, side };
  });
  const scene = $('scene');
  let current = 0;
  $('sceneName').onclick = () => showCase(opening[current], $('sceneName'), null, opening);

  function slide(index) {
    current = (index + opening.length) % opening.length;
    const item = opening[current];
    const { w, h, tab_label: label, hint, side } = item;
    const tapOnly = item.task === 'Remove';
    const stage = node('button', tapOnly ? 'stage tap-only' : 'stage');
    stage.type = 'button';
    const input = picture(item, 'input', label + ' — original photograph', 'eager');
    input.fetchPriority = 'high';
    const result = picture(item, 'ours', label + ' — PointEdit result', 'eager');
    result.className = 'result';
    const path = node('span', 'path');
    path.append(input, result);
    const shortDrag = item.pairs.some(
      ({ src, dst }) => dst && Math.hypot(dst[0] - src[0], dst[1] - src[1]) < w * 0.08,
    );
    scene.classList.toggle('small-guides', w === h || shortDrag);
    scene.style.aspectRatio = w + ' / ' + h;
    scene.style.width = 'min(100%, ' + (100 * w) / h / 1.5 + '%, ' + w + 'px)';
    const left = (x) => (x / w) * 100 + '%';
    const top = (y) => (y / h) * 100 + '%';
    const handles = item.pairs.map(({ src: [x, y], dst }, i) => {
      const group = node('span', 'guide' + (i ? ' secondary' : ''));
      group.setAttribute('aria-hidden', 'true');
      const source = node('span', 'source');
      source.style.left = left(x);
      source.style.top = top(y);
      group.append(source);
      path.append(group);
      if (!dst) return { source, x, y, dx: 0, dy: 0 };
      const [a, b] = dst;
      const target = node('span', 'target');
      const trail = node('span', 'trail');
      trail.style.left = left(x);
      trail.style.top = top(y);
      target.style.left = left(a);
      target.style.top = top(b);
      source.style.setProperty('--tx', left(a));
      source.style.setProperty('--ty', top(b));
      const length = Math.hypot(a - x, b - y);
      if (length < w * 0.04) group.classList.add('compact');
      trail.style.width = left(length);
      trail.style.transform = 'rotate(' + Math.atan2(b - y, a - x) + 'rad)';
      group.prepend(trail, target);
      return { source, x, y, dx: a - x, dy: b - y };
    });
    const pointer = node('span', 'pointer');
    const cursor = svg('svg', { viewBox: '0 0 24 26', width: 24, height: 26 });
    cursor.append(
      svg('path', {
        d: 'M2 2L21 15 12 16 7 24Z',
        fill: '#191919',
        stroke: 'white',
        'stroke-width': 1.8,
        'stroke-linejoin': 'round',
      }),
    );
    pointer.append(cursor);
    handles[0].source.append(node('span', 'hint ' + side, hint), pointer);
    stage.append(path, node('span', 'replay', '↺  Replay'));
    function reveal(active) {
      stage.classList.toggle('edited', active);
      stage.setAttribute(
        'aria-label',
        active
          ? 'Replay ' + label
          : label + (tapOnly ? ' — tap to reveal the result' : ' — drag or tap to reveal the result'),
      );
      stage.setAttribute('aria-pressed', String(active));
    }
    const move = (progress) => {
      for (const { source, x, y, dx, dy } of handles) {
        source.style.left = left(x + dx * progress);
        source.style.top = top(y + dy * progress);
      }
    };
    let drag = null,
      ignoreClick = false;
    stage.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      ignoreClick = false;
      if (tapOnly || stage.classList.contains('edited')) return;
      const rect = path.getBoundingClientRect();
      const sx = rect.width / w,
        sy = rect.height / h;
      const px = e.clientX - rect.left,
        py = e.clientY - rect.top;
      const distance = (p) => Math.hypot(px - p.x * sx, py - p.y * sy);
      const nearest = handles.reduce((a, b) => (distance(a) < distance(b) ? a : b));
      if (distance(nearest) > 42) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: nearest.dx * sx, dy: nearest.dy * sy };
      stage.setPointerCapture(e.pointerId);
      stage.classList.add('dragging');
    };
    function progress(e) {
      const { x, y, dx, dy } = drag;
      const t = ((e.clientX - x) * dx + (e.clientY - y) * dy) / (dx * dx + dy * dy);
      return Math.max(0, Math.min(1, t));
    }
    stage.onpointermove = (e) => {
      if (drag?.id === e.pointerId) move(progress(e));
    };
    function reset(e) {
      if (drag?.id !== e.pointerId) return;
      drag = null;
      stage.classList.remove('dragging');
      move(0);
    }
    stage.onpointerup = (e) => {
      if (drag?.id !== e.pointerId) return;
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) >= 6) {
        if (progress(e) >= 0.48) reveal(true);
        ignoreClick = true;
      }
      reset(e);
    };
    stage.onpointercancel = reset;
    stage.onlostpointercapture = reset;
    stage.onclick = (e) => {
      if (e.detail && ignoreClick) return;
      reveal(!stage.classList.contains('edited'));
    };
    reveal(false);
    scene.replaceChildren(stage);
    $('sceneNum').textContent =
      String(current + 1).padStart(2, '0') + ' / ' + String(opening.length).padStart(2, '0');
    $('sceneName').textContent = label;
    $('sceneName').setAttribute('aria-label', 'View full images for ' + label);
  }
  function stepCover(direction) {
    slide(current + direction);
    if (location.hash.startsWith('#cover/')) history.replaceState(null, '', '#cover/' + (current + 1));
  }
  document.querySelector('.back').onclick = () => stepCover(-1);
  document.querySelector('.next').onclick = () => stepCover(1);
  slide(0);

  const studio = $('studio');
  const reel = $('reel');
  let pointsOn = true,
    wipe = false,
    renderStudio;
  const pointToggle = toggleButton('Points', true, (active) => {
    pointsOn = active;
    studio.classList.toggle('hide-points', !active);
  });
  $('tools').append(
    pointToggle,
    toggleButton('Slider', false, (active) => {
      wipe = active;
      renderStudio();
    }),
  );
  function slider(item) {
    const box = node('div', 'case-image wipe');
    const output = picture(item, 'ours', 'PointEdit output', 'eager');
    output.className = 'split-output';
    const r = node('input', 'split-range');
    r.type = 'range';
    r.min = 0;
    r.max = 1000;
    r.value = 500;
    r.setAttribute('aria-label', 'Input and result split');
    r.oninput = () => {
      box.style.setProperty('--split', r.value / 10 + '%');
      r.setAttribute('aria-valuetext', Math.round(r.value / 10) + '% input');
    };
    r.oninput();
    box.append(
      picture(item, 'input', 'Original image', 'eager'),
      output,
      overlay(item, 0, true),
      node('span', 'divider', '‹ ›'),
      r,
    );
    return box;
  }
  const types = [
    { hash: '#examples', label: 'Transform', items: data.sets.transform },
    { hash: '#insert', label: 'Insert', items: data.sets.insert },
    { hash: '#remove', label: 'Remove', items: data.sets.remove },
  ];
  const descriptions = {
    v4c_pc_6405_move_rotate_0: 'Move the right ear of corn to the open space and turn it clockwise.',
    v4c_iso_9919_move_scale_0: 'Move the cupcake to the right and make it smaller.',
    v4_ins_wm_61916973_to_wm_62053230_0: 'Place the pink sunglasses in front of the jar.',
    v4i_wp_212277_to_wm_61731868_0: 'Put the basket at the far end of the bench.',
    v5i_wp_168311_to_pc_6866_0: 'Set the glass terrarium to the left of the plant.',
    pub__OBER_Wild__033: 'Remove the hourglass and its shadow from the desk.',
    v5e_wp_232947_remove_0: 'Remove the lantern to reveal the valley behind it.',
    v5e_wp_115469_remove_0: 'Remove the jet ski from the shallow water.',
    pub__3dedit_0003: 'Turn the foreground chair to face slightly left.',
  };
  const exampleKey = (item) => item.tab_label.toLowerCase().replaceAll(' ', '-');
  let currentGroup;
  function chooseKind(group) {
    currentGroup = group;
    reel.style.setProperty('--columns', Math.ceil(group.items.length / 2));
    reel.scrollLeft = 0;
    selector(group.items, reel, (item) => {
      renderStudio = () => {
        const row = node(
          'div',
          'images' + (wipe ? ' sliding' : '') + (item.files.reference ? ' with-ref' : ''),
        );
        if (item.files.reference) row.append(media(item, 'reference', 'Reference', true));
        if (wipe) {
          const fig = node('figure', 'case-media');
          fig.style.setProperty('--native-width', item.w + 'px');
          fig.style.setProperty('--ratio', item.w / item.h);
          fig.append(slider(item), node('figcaption', '', 'Input  /  PointEdit'));
          row.append(fig);
        } else row.append(media(item, 'input', 'Input', true), media(item, 'ours', 'PointEdit'));
        const foot = node('div', 'example-caption');
        const expand = node('button', 'expand', 'View full images ↗');
        expand.onclick = () => showCase(item, expand, null, group.items);
        foot.append(node('p', '', descriptions[item.id] || item.text || item.tab_label), expand);
        studio.classList.toggle('hide-points', !pointsOn);
        studio.replaceChildren(row, foot);
      };
      renderStudio();
    });
  }
  selector(types, $('kinds'), chooseKind);
  $('kinds').addEventListener('click', (event) => {
    if (!event.isTrusted) return;
    const index = Array.from($('kinds').children).indexOf(event.target.closest('button'));
    if (index >= 0) history.replaceState(null, '', types[index].hash);
  });
  reel.addEventListener('click', (event) => {
    if (!event.isTrusted) return;
    const pos = Array.from(reel.children).indexOf(event.target.closest('button'));
    if (pos >= 0) history.replaceState(null, '', currentGroup.hash + '/' + exampleKey(currentGroup.items[pos]));
  });
  function openExampleGroup() {
    const [section, key] = location.hash.split('/');
    if (location.hash === '#remove/stone-bridge') {
      history.replaceState(null, '', '#cover/4');
      slide(3);
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    if (section === '#cover') {
      const pos = Number(key) - 1;
      if (Number.isInteger(pos) && opening[pos]) {
        slide(pos);
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
      return;
    }
    const legacyLink = section === '#turns';
    const index = types.findIndex((group) => group.hash === (legacyLink ? '#examples' : section));
    if (index < 0) return;
    $('kinds').children[index].click();
    const selectedKey = legacyLink ? 'alarm-clock' : key;
    const pos = currentGroup.items.findIndex((item) => exampleKey(item) === selectedKey);
    if (pos >= 0) {
      const button = reel.children[pos];
      button.click();
      button.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
      if (legacyLink) history.replaceState(null, '', '#examples/alarm-clock');
    }
    if (selectedKey || index > 0) $('examples').scrollIntoView({ behavior: 'instant' });
  }
  window.addEventListener('hashchange', openExampleGroup);
  openExampleGroup();

  const film = $('player');
  const chapters = [
    [4, 'Move'],
    [10, 'Articulate'],
    [20, 'Rotate'],
    [28, 'Scale'],
    [32, 'Insert'],
    [46, 'Remove'],
  ];
  const splash = $('playFilm');
  function startFilm(time) {
    film.currentTime = time;
    splash.hidden = true;
    film.play().catch(() => {
      if (!film.paused) return;
      film.controls = true;
    });
    film.scrollIntoView({ block: 'center' });
  }
  splash.onclick = () => startFilm(0);
  film.addEventListener('play', () => (splash.hidden = true));
  film.addEventListener('ended', () => {
    splash.hidden = false;
  });
  splash.hidden = false;
  const buttons = chapters.map(([time, text]) => {
    const b = node('button', 'chapter');
    b.append(
      node('span', 'mono', Math.floor(time / 60) + ':' + String(time % 60).padStart(2, '0')),
      node('strong', '', text),
    );
    b.onclick = () => startFilm(time);
    return b;
  });
  film.ontimeupdate = () =>
    buttons.forEach((b, i) =>
      b.classList.toggle(
        'active',
        film.currentTime >= chapters[i][0] && film.currentTime < (chapters[i + 1]?.[0] ?? Infinity),
      ),
    );
  $('chapters').replaceChildren(...buttons);
  $('watch').onclick = (event) => {
    event.preventDefault();

    startFilm(0);
  };
  // The diagram only permutes target indices. Scores summarize the paired study in the paper.
  const pairMap = $('pairMap');
  const rows = [65, 128, 191];
  for (const [x, title] of [
    [60, 'Source'],
    [420, 'Target'],
  ]) {
    const label = svg('text', { x, y: 19, 'text-anchor': 'middle', class: 'pair-label' });
    label.textContent = title;
    pairMap.append(label);
  }
  const connectors = rows.map((y) => {
    const path = svg('path', { d: 'M60 ' + y + ' H420', stroke: 'currentColor', 'stroke-width': 2.3 });
    pairMap.append(path);
    return path;
  });
  function endpoint(x, y, index, filled) {
    const circle = svg('circle', {
      cx: x,
      cy: y,
      r: 18,
      stroke: 'currentColor',
      'stroke-width': 2.8,
      fill: filled ? 'currentColor' : 'var(--paper)',
    });
    const text = svg('text', {
      x,
      y: y + 6,
      'text-anchor': 'middle',
      fill: filled ? '#fff' : 'currentColor',
    });
    text.textContent = String(index + 1);
    pairMap.append(circle, text);
    return text;
  }
  const targets = rows.map((y, i) => {
    endpoint(60, y, i, true);
    return endpoint(420, y, i, false);
  });
  selector(
    [
      { label: 'Matched', shift: 0, score: '52.16%' },
      { label: 'Cycled', shift: 1, score: '23.74%' },
    ],
    $('pairModes'),
    ({ shift, score }) => {
      connectors.forEach((line, i) => {
        const j = (i + shift) % rows.length;
        line.setAttribute('d', 'M60 ' + rows[i] + ' L420 ' + rows[j]);
        targets[j].textContent = String(i + 1);
      });
      $('pairScore').replaceChildren(node('span', '', 'PCK@1% '), node('strong', '', score));
    },
  );

  const compare = document.getElementById('compareStudio');
  const compareStrip = node('div', 'tabs');
  const compareBody = node('div', 'cmp-body');
  const compareFoot = node('div', 'cmp-foot');
  const methods = [
    ['nano', 'Nano Banana 2'],
    ['nano3', 'Nano Banana 3'],
    ['gpt', 'GPT-Image-2.5'],
    ['flux3', 'FLUX.3 [klein] base'],
    ['ours', 'PointEdit'],
  ];
  const rings = toggleButton('Target rings', true, (active) =>
    compareBody.classList.toggle('no-rings', !active),
  );
  compareFoot.append(
    node('p', '', 'Open any result to compare it with the input at full resolution.'),
    rings,
  );
  compare.append(compareStrip, compareBody, compareFoot);
  selector(data.compare, compareStrip, (item) => {
    const inputs = node('div', 'cmp-in');
    if (item.files.reference) {
      const ref = node('a', 'cmp-reference');
      ref.href = asset(item, 'reference');
      ref.target = '_blank';
      ref.rel = 'noopener';
      const frame = node('span', 'case-image');
      frame.append(picture(item, 'reference', ''), overlay(item, 1, true));
      ref.append(frame, node('span', '', 'Reference ↗'));
      inputs.append(ref);
    }
    inputs.append(node('p', 'instruction', item.text));
    const grid = node('div', 'cmp-grid');
    grid.append(media(item, 'input', 'Input and points', true));
    methods.forEach((method) => {
      const button = node('button', `cmp-result${method[0] === 'ours' ? ' ours' : ''}`);
      button.type = 'button';
      const frame = node('span', 'case-image');
      frame.append(picture(item, method[0], ''), overlay(item, 0, false));
      button.append(frame, node('span', 'result-label', method[1]));
      button.onclick = () => showCase(item, button, method, data.compare);
      grid.append(button);
    });
    compareBody.replaceChildren(inputs, grid);
  });

  const nums = document.getElementById('chart');
  const resultTabs = node('div', 'chart-head');
  const table = node('table', 'results-table');
  const tableScroll = node('div', 'table-scroll');
  const methodsData = [
    [
      'PointEdit (FLUX.3)',
      ['8.64', '8.60', '9.32', '64.1', '31.6'],
      ['8.45', '8.77', '9.65', '43.4', '39.3'],
    ],
    [
      'PointEdit (FLUX.2)',
      ['8.10', '7.97', '8.96', '61.0', '31.1'],
      ['8.14', '8.40', '9.55', '43.5', '40.2'],
    ],
    [
      'FLUX.3 [klein] 5.6B (base)',
      ['7.87', '8.53', '9.44', '47.2', '32.1'],
      ['6.80', '8.41', '9.47', '35.7', '38.1'],
    ],
    ['Nano Banana 3', ['6.69', '8.75', '9.54', '15.3', '34.6'], ['6.47', '8.70', '9.18', '12.9', '38.3']],
    ['GPT-Image-2.5', ['5.97', '8.48', '8.56', '5.7', '23.7'], ['5.80', '8.68', '9.02', '6.7', '32.6']],
    ['Nano Banana 2', ['4.98', '7.97', '8.73', '5.0', '25.1'], ['5.09', '8.37', '8.79', '7.0', '32.2']],
    [
      'Qwen-Image-Edit-2511',
      ['4.12', '6.82', '7.15', '3.3', '20.1'],
      ['3.67', '7.61', '8.02', '4.3', '28.8'],
    ],
    [
      'FLUX.2 [klein] 9B (base)',
      ['3.71', '6.35', '7.82', '1.8', '24.0'],
      ['3.32', '7.27', '8.44', '3.3', '31.7'],
    ],
    [
      'FLUX.1 Kontext [dev]',
      ['2.70', '6.28', '5.43', '2.3', '19.7'],
      ['2.92', '7.33', '6.60', '2.6', '23.0'],
    ],
    [
      'FLUX.2 [klein] 4B (base)',
      ['2.67', '6.47', '6.74', '1.2', '21.0'],
      ['2.41', '7.27', '7.50', '3.7', '26.4'],
    ],
  ];
  const caption = node('caption', 'sr-only');
  const thead = node('thead', '');
  const headingRow = node('tr', '');
  ['Method', 'Precision ↑', 'Identity ↑', 'Background ↑', 'PCK@1% ↑', 'BG PSNR ↑'].forEach((name) => {
    const cell = node('th', '', name);
    cell.scope = 'col';
    headingRow.append(cell);
  });
  const tbody = node('tbody', '');
  thead.append(headingRow);
  table.append(caption, thead, tbody);
  tableScroll.append(table);
  nums.append(
    resultTabs,
    tableScroll,
    node(
      'p',
      'chart-note',
      'Precision, identity, and background are judge scores from 0 to 10. PCK@1% averages the percentage of points within 1% of the image diagonal of their targets over eligible edits. BG PSNR is in dB.',
    ),
    node(
      'p',
      'chart-note',
      'We evaluated Nano Banana 3 after the paper on the same 879 edits. Both Nano Banana versions received the instruction, a five-point visual guide and a mask. Version 3 also received numeric coordinates.',
    ),
  );
  const tableButtons = ['PointEdit-Real', 'PointEdit-Render'].map((name, index) => {
    const button = node('button', 'pill', name);
    button.type = 'button';
    button.onclick = () => {
      tableButtons.forEach((tab, i) => {
        tab.classList.toggle('on', i === index);
        tab.setAttribute('aria-pressed', String(i === index));
      });
      caption.textContent = name;
      const values = methodsData.map((row) => row[index + 1]);
      const best = values[0].map((_, column) => Math.max(...values.map((row) => Number(row[column]))));
      tbody.replaceChildren(
        ...methodsData.map(([method], i) => {
          const tr = node('tr', i < 2 ? 'our-row' : '');
          const th = node('th', '', method);
          th.scope = 'row';
          tr.append(th);
          values[i].forEach((value, column) =>
            tr.append(node('td', Number(value) === best[column] ? 'metric-best' : '', value)),
          );
          return tr;
        }),
      );
    };
    resultTabs.append(button);
    return button;
  });
  tableButtons[0].click();

  const publicRows = [
    ['Move', 'ObjectMover-A', 'RoPEMover', 'DreamSim ↓', '0.124', '0.119'],
    ['2D edit', 'VOCEdits', 'POEM', 'IoU ↑', '0.421', '0.733'],
    ['Insertion', 'DreamEditBench', 'SHINE', 'DreamSim ↓', '0.386', '0.303'],
    ['Insertion', 'TF-ICON', 'TF-ICON', 'DINOv2 ↑', '0.854', '0.894'],
    ['Insertion', 'ObjectMover-A', 'Insert Anything', 'PSNR ↑', '26.86', '27.40'],
    ['Removal', 'OBER-Test', 'ObjectClear', 'LPIPS ↓', '0.034', '0.026'],
    ['Removal', 'OBER-Wild', 'ObjectClear', 'ReMOVE+ ↑', '0.847', '0.900'],
    ['Removal', 'RORD-Val', 'ObjectClear', 'PSNR ↑', '26.24', '27.72'],
    ['Drag', 'ReD', 'DragFlow', 'MD₁ ↓', '19.81', '13.80'],
    ['Drag', 'Drag100', 'GoodDrag', 'DAI ↓', '0.0731', '0.0451'],
  ];
  publicRows.forEach(([task, bench, prior, metric, score, ours]) => {
    const row = node('tr');
    row.append(
      node('th', '', bench),
      ...[task, metric, prior, score, ours].map((v, i) => node('td', i === 4 ? 'metric-best' : '', v)),
    );
    $('publicGrid').append(row);
  });

  const gallery = $('galleryGrid');
  // Use the same framing for both sides of a hover comparison. Reference
  // points live in another photograph, so only their destinations apply here.
  function thumbnailFocus(item) {
    // Keep the duckling’s head in the crop while the wings extend sideways.
    if (item.id === 'pub__dbsr_0024') return 'center top';
    const points = item.pairs.flatMap(({ slot, src, dst }) => [slot ? null : src, dst].filter(Boolean));
    if (!points.length) return 'center';
    return [item.w, item.h].map((size, axis) => {
      const values = points.map((point) => point[axis]);
      const center = (Math.min(...values) + Math.max(...values)) / (2 * size);
      return Math.max(0, Math.min(100, (center - 0.5) * 165 + 50)) + '%';
    }).join(' ');
  }

  function drawGallery(items, task) {
    const visible = items.filter((item) => task === 'All edits' || item.task === task);
    const more = $('more');
    const pageSize = 16;
    let offset = 0;
    gallery.replaceChildren();
    function page() {
      const batch = visible.slice(offset, offset + pageSize);
      batch.forEach((item) => {
        const tile = node('button', 'g-item');
        tile.type = 'button';
        tile.setAttribute('aria-label', 'View ' + (item.text || item.task + ' edit on ' + item.benchmark));
        const frame = node('span', 'gallery-image');
        const focus = thumbnailFocus(item);
        for (const key of ['ours', 'input']) {
          const image = picture(item, key, '');
          image.style.objectPosition = focus;
          frame.append(image);
        }
        const cap = node('span', 'g-cap', item.task);
        cap.append(node('span', 'case-origin', item.series || item.benchmark || 'PointEdit-Real'));
        tile.append(frame, cap);
        tile.onclick = () => showCase(item, tile, null, visible);
        gallery.append(tile);
      });
      offset += batch.length;
      const next = Math.min(pageSize, visible.length - offset);
      $('tally').textContent = `Showing ${offset} of ${visible.length} ${visible.length === 1 ? 'edit' : 'edits'}`;
      more.hidden = !next;
      more.textContent = next ? `Show ${next} more ↓` : '';
    }
    more.onclick = page;
    page();
  }
  selector(
    [
      { label: 'All photos', items: data.gallery },
      { label: 'PointEdit', items: data.gallery.filter((q) => !q.benchmark) },
      { label: 'Public benchmarks', items: data.gallery.filter((q) => q.benchmark) },
    ],
    $('gallerySources'),
    ({ items }) => {
      const tasks = ['All edits', ...taskNames, 'Combined'].filter(
        (task) => task === 'All edits' || items.some((q) => q.task === task),
      );
      selector(
        tasks.map((label) => ({ label })),
        $('galleryFilter'),
        ({ label }) => drawGallery(items, label),
      );
    },
  );
  const sourceRoutes = ['#gallery', '#gallery/pointedit', '#gallery/public'];
  const sourceButtons = Array.from($('gallerySources').children);
  function openGallerySource() {
    const index = sourceRoutes.indexOf(location.hash);
    if (index < 0) return;
    if (!sourceButtons[index].classList.contains('on')) sourceButtons[index].click();
    if (index > 0) $('gallery').scrollIntoView({ behavior: 'instant' });
  }
  $('gallerySources').addEventListener('click', (event) => {
    if (!event.isTrusted) return;
    const index = sourceButtons.indexOf(event.target.closest('button'));
    if (index >= 0) history.replaceState(null, '', sourceRoutes[index]);
  });
  window.addEventListener('hashchange', openGallerySource);
  openGallerySource();

  const copy = document.getElementById('bibCopy');
  copy.onclick = async () => {
    const bib = document.getElementById('bibText');
    try {
      await navigator.clipboard.writeText(bib.textContent);
      copy.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(bib);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
    }
  };
})();
