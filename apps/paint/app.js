import { VFS } from '../../src/system/fs.js';
import { glyph } from '../../src/system/icons.js';
import { toast } from '../../src/system/ui.js';

const SWATCHES = ['#0b1e33', '#ffffff', '#4cc2ff', '#7ad7ff', '#43e0c8', '#a98bff', '#ff8ac2', '#ffc45c', '#ff7b7b', '#68e08c'];

export const paintApp = {
  id: 'paint',
  name: 'Paint',
  icon: 'paint',
  width: 900,
  height: 640,
  render(root, api) {
    let color = '#4cc2ff';
    let size = 6;
    let erasing = false;
    let drawing = false;
    let last = null;

    root.innerHTML = `
      <div class="paint">
        <div class="paint-toolbar">
          <label class="paint-color" title="Brush colour"><input type="color" id="paintColor" value="${color}"><span>${glyph('brush')}</span></label>
          <div class="paint-swatches">${SWATCHES.map(hex => `<button class="paint-swatch${hex === color ? ' active' : ''}" style="--swatch:${hex}" data-color="${hex}" aria-label="Colour ${hex}"></button>`).join('')}</div>
          <label class="paint-size">Size <input type="range" id="brushSize" min="1" max="40" value="${size}"><span id="sizeLabel">${size}</span></label>
          <button class="tool-btn" id="eraserBtn" aria-label="Eraser" title="Eraser">${glyph('eraser')}</button>
          <button class="tool-btn" id="clearBtn" aria-label="Clear canvas" title="Clear">${glyph('trash')}</button>
          <span class="menubar-spacer"></span>
          <button class="btn small primary" id="saveBtn">${glyph('save')}Save to Pictures</button>
        </div>
        <div class="paint-stage"><canvas id="paintCanvas" width="1000" height="620"></canvas></div>
        <div class="statusbar"><span id="paintStatus">Brush · 6 px</span><span class="status-right">${glyph('brush')} Draw with the mouse or a pen</span></div>
      </div>`;

    const canvas = root.querySelector('#paintCanvas');
    const ctx = canvas.getContext('2d');
    const colorInput = root.querySelector('#paintColor');
    const sizeInput = root.querySelector('#brushSize');
    const sizeLabel = root.querySelector('#sizeLabel');
    const eraserBtn = root.querySelector('#eraserBtn');
    const status = root.querySelector('#paintStatus');

    function fillWhite() {
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }

    function updateStatus() {
      status.textContent = erasing ? `Eraser · ${size} px` : `Brush · ${size} px`;
    }

    fillWhite();

    function point(event) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (event.clientX - rect.left) * (canvas.width / rect.width),
        y: (event.clientY - rect.top) * (canvas.height / rect.height)
      };
    }

    function stroke(from, to) {
      ctx.strokeStyle = erasing ? '#ffffff' : color;
      ctx.fillStyle = erasing ? '#ffffff' : color;
      ctx.lineWidth = size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(to.x, to.y, size / 2, 0, Math.PI * 2);
      ctx.fill();
    }

    canvas.addEventListener('pointerdown', event => {
      drawing = true;
      last = point(event);
      stroke(last, { x: last.x + 0.1, y: last.y + 0.1 });
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', event => {
      if (!drawing) return;
      const next = point(event);
      stroke(last, next);
      last = next;
    });
    const stop = () => { drawing = false; last = null; };
    canvas.addEventListener('pointerup', stop);
    canvas.addEventListener('pointercancel', stop);

    colorInput.oninput = () => {
      color = colorInput.value;
      erasing = false;
      eraserBtn.classList.remove('active');
      root.querySelectorAll('[data-color]').forEach(button => button.classList.remove('active'));
      updateStatus();
    };

    root.querySelectorAll('[data-color]').forEach(button => {
      button.onclick = () => {
        color = button.dataset.color;
        colorInput.value = color;
        erasing = false;
        eraserBtn.classList.remove('active');
        root.querySelectorAll('[data-color]').forEach(other => other.classList.toggle('active', other === button));
        updateStatus();
      };
    });

    sizeInput.oninput = () => {
      size = Number(sizeInput.value);
      sizeLabel.textContent = size;
      updateStatus();
    };

    eraserBtn.onclick = () => {
      erasing = !erasing;
      eraserBtn.classList.toggle('active', erasing);
      updateStatus();
    };

    root.querySelector('#clearBtn').onclick = () => {
      fillWhite();
      toast('Canvas cleared');
    };

    root.querySelector('#saveBtn').onclick = () => {
      const count = VFS.children('pictures').filter(item => item.name.startsWith('Painting')).length + 1;
      const item = VFS.create('pictures', {
        name: `Painting ${count}.png`,
        type: 'file',
        kind: 'image',
        content: canvas.toDataURL('image/png')
      });
      toast(`Saved ${item.name} to Pictures`);
    };

    updateStatus();
  }
};
