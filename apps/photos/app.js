import { VFS } from '../../src/system/fs.js';
import { glyph } from '../../src/system/icons.js';
import { chooseFile, toast } from '../../src/system/ui.js';

export const photosApp = {
  id: 'photos',
  name: 'Photos',
  icon: 'photos',
  width: 900,
  height: 640,
  render(root, api) {
    let currentId = api.options.fileId || null;
    let zoom = 1;

    root.innerHTML = `
      <div class="photos">
        <div class="photos-toolbar">
          <span class="photos-title">${glyph('photos')}<b id="photoName">Photos</b></span>
          <span class="photos-count" id="photoCount"></span>
          <span class="menubar-spacer"></span>
          <button class="btn small" id="photoOpen">${glyph('open')}Open</button>
        </div>
        <div class="photos-stage" id="photoStage">
          <img id="photoImage" alt="Photo" hidden>
          <div class="photos-empty" id="photoEmpty">
            ${glyph('photos')}
            <b>No photo open</b>
            <span>Open an image from Pictures or File Explorer.</span>
            <button class="btn primary" id="photoEmptyOpen">Open a photo</button>
          </div>
          <button class="photo-nav prev" id="photoPrev" aria-label="Previous photo">‹</button>
          <button class="photo-nav next" id="photoNext" aria-label="Next photo">›</button>
        </div>
        <div class="photos-thumbs" id="photoThumbs"></div>
        <div class="photos-zoom">
          <button class="tool-btn" id="zoomOut" aria-label="Zoom out">${glyph('minus')}</button>
          <span id="zoomLabel">100%</span>
          <button class="tool-btn" id="zoomIn" aria-label="Zoom in">${glyph('plus')}</button>
          <button class="btn small" id="zoomFit">Fit</button>
          <span class="menubar-spacer"></span>
          <span class="photos-hint">Double-click the picture to zoom</span>
        </div>
      </div>`;

    const img = root.querySelector('#photoImage');
    const empty = root.querySelector('#photoEmpty');
    const nameEl = root.querySelector('#photoName');
    const countEl = root.querySelector('#photoCount');
    const thumbs = root.querySelector('#photoThumbs');
    const zoomLabel = root.querySelector('#zoomLabel');
    const stage = root.querySelector('#photoStage');

    function siblings() {
      const item = currentId ? VFS.get(currentId) : null;
      const parentId = item ? item.parentId : 'pictures';
      return VFS.children(parentId).filter(entry => entry.kind === 'image');
    }

    function applyZoom() {
      img.style.transform = `scale(${zoom})`;
      zoomLabel.textContent = Math.round(zoom * 100) + '%';
    }

    function renderThumbs() {
      const list = siblings();
      thumbs.innerHTML = list.map(item => `<button class="photo-thumb${item.id === currentId ? ' active' : ''}" data-id="${item.id}" title="${item.name}"><img src="${item.content}" alt=""></button>`).join('');
      thumbs.querySelectorAll('[data-id]').forEach(button => {
        button.onclick = () => show(button.dataset.id);
      });
      const index = list.findIndex(item => item.id === currentId);
      countEl.textContent = index >= 0 ? `${index + 1} of ${list.length}` : '';
      root.querySelector('#photoPrev').disabled = list.length < 2;
      root.querySelector('#photoNext').disabled = list.length < 2;
    }

    function show(id) {
      const item = VFS.get(id);
      if (!item || item.kind !== 'image') {
        toast('That file is not an image');
        return;
      }
      currentId = id;
      VFS.touch(id);
      img.src = item.content;
      img.hidden = false;
      empty.hidden = true;
      nameEl.textContent = item.name;
      api.setTitle(item.name + ' — Photos');
      zoom = 1;
      applyZoom();
      renderThumbs();
    }

    function step(direction) {
      const list = siblings();
      if (!list.length) return;
      const index = list.findIndex(item => item.id === currentId);
      const next = list[(index + direction + list.length) % list.length];
      if (next) show(next.id);
    }

    function openPicker() {
      chooseFile({ title: 'Open a photo', kind: 'image' }).then(item => {
        if (item) show(item.id);
      });
    }

    root.querySelector('#photoOpen').onclick = openPicker;
    root.querySelector('#photoEmptyOpen').onclick = openPicker;
    root.querySelector('#zoomIn').onclick = () => { zoom = Math.min(3, zoom + 0.25); applyZoom(); };
    root.querySelector('#zoomOut').onclick = () => { zoom = Math.max(0.25, zoom - 0.25); applyZoom(); };
    root.querySelector('#zoomFit').onclick = () => { zoom = 1; applyZoom(); };
    root.querySelector('#photoPrev').onclick = () => step(-1);
    root.querySelector('#photoNext').onclick = () => step(1);
    img.addEventListener('dblclick', () => { zoom = zoom > 1 ? 1 : 2; applyZoom(); });
    stage.addEventListener('wheel', event => {
      if (img.hidden) return;
      event.preventDefault();
      zoom = Math.max(0.25, Math.min(3, zoom + (event.deltaY < 0 ? 0.15 : -0.15)));
      applyZoom();
    }, { passive: false });

    api.onReopen = options => {
      if (options && options.fileId) show(options.fileId);
    };

    if (currentId) show(currentId);
    else {
      const first = siblings()[0];
      if (first) show(first.id);
      else renderThumbs();
    }
  }
};
