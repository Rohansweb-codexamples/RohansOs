const SYMBOLS = { '/': '÷', '*': '×', '-': '−', '+': '+' };

export const calculatorApp = {
  id: 'calculator',
  name: 'Calculator',
  icon: 'calculator',
  width: 380,
  height: 590,
  render(root, api) {
    let display = '0';
    let acc = null;
    let op = null;
    let fresh = true;
    let expression = '';
    let error = false;

    root.innerHTML = `
      <div class="calculator">
        <div class="calc-head"><b>Standard</b><span>${''}</span></div>
        <div class="calc-display">
          <div class="calc-expression" id="calcExpr"></div>
          <div class="calc-value" id="calcValue">0</div>
        </div>
        <div class="calc-grid">
          <button data-key="%" class="calc-key fn">%</button>
          <button data-key="ce" class="calc-key fn">CE</button>
          <button data-key="c" class="calc-key fn">C</button>
          <button data-key="back" class="calc-key fn">⌫</button>
          <button data-key="inv" class="calc-key fn">¹⁄ₓ</button>
          <button data-key="sqr" class="calc-key fn">x²</button>
          <button data-key="sqrt" class="calc-key fn">√x</button>
          <button data-key="/" class="calc-key op">÷</button>
          <button data-key="7" class="calc-key">7</button>
          <button data-key="8" class="calc-key">8</button>
          <button data-key="9" class="calc-key">9</button>
          <button data-key="*" class="calc-key op">×</button>
          <button data-key="4" class="calc-key">4</button>
          <button data-key="5" class="calc-key">5</button>
          <button data-key="6" class="calc-key">6</button>
          <button data-key="-" class="calc-key op">−</button>
          <button data-key="1" class="calc-key">1</button>
          <button data-key="2" class="calc-key">2</button>
          <button data-key="3" class="calc-key">3</button>
          <button data-key="+" class="calc-key op">+</button>
          <button data-key="neg" class="calc-key fn">±</button>
          <button data-key="0" class="calc-key">0</button>
          <button data-key="." class="calc-key">.</button>
          <button data-key="=" class="calc-key equals">=</button>
        </div>
        <div class="calc-foot">Use your keyboard too — digits, + − × ÷, Enter, Esc.</div>
      </div>`;

    const valueEl = root.querySelector('#calcValue');
    const exprEl = root.querySelector('#calcExpr');

    const pretty = text => {
      if (text === 'Error') return text;
      const [whole, dec] = String(text).split('.');
      const sign = whole.startsWith('-') ? '-' : '';
      const digits = sign ? whole.slice(1) : whole;
      const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return sign + grouped + (dec !== undefined ? '.' + dec : '');
    };

    function render() {
      valueEl.textContent = pretty(display);
      exprEl.textContent = expression;
    }

    function reset() {
      display = '0';
      acc = null;
      op = null;
      fresh = true;
      expression = '';
      error = false;
      render();
    }

    function fail() {
      display = 'Error';
      acc = null;
      op = null;
      fresh = true;
      error = true;
      render();
    }

    function digit(d) {
      if (error) reset();
      if (fresh) {
        display = d;
        fresh = false;
      } else if (display.replace(/[-.]/g, '').length < 14) {
        display = display === '0' ? d : display + d;
      }
      render();
    }

    function dot() {
      if (error) reset();
      if (fresh) {
        display = '0.';
        fresh = false;
      } else if (!display.includes('.')) {
        display += '.';
      }
      render();
    }

    function compute(a, b, operator) {
      switch (operator) {
        case '+': return a + b;
        case '-': return a - b;
        case '*': return a * b;
        case '/': return b === 0 ? NaN : a / b;
        default: return b;
      }
    }

    function formatResult(value) {
      if (!Number.isFinite(value)) return 'Error';
      const rounded = Math.round(value * 1e12) / 1e12;
      return String(rounded);
    }

    function setOperator(operator) {
      if (error) return;
      const current = parseFloat(display);
      if (op && !fresh) {
        const result = compute(acc, current, op);
        const formatted = formatResult(result);
        if (formatted === 'Error') return fail();
        acc = parseFloat(formatted);
        display = formatted;
      } else {
        acc = current;
      }
      op = operator;
      fresh = true;
      expression = `${pretty(formatResult(acc))} ${SYMBOLS[operator]}`;
      render();
    }

    function equals() {
      if (error || op === null) return;
      const current = parseFloat(display);
      const result = compute(acc, current, op);
      const formatted = formatResult(result);
      expression = `${pretty(formatResult(acc))} ${SYMBOLS[op]} ${pretty(formatResult(current))} =`;
      if (formatted === 'Error') return fail();
      display = formatted;
      acc = parseFloat(formatted);
      op = null;
      fresh = true;
      render();
    }

    function unary(kind) {
      if (error) return;
      const current = parseFloat(display);
      let result = current;
      if (kind === '%') result = current / 100;
      if (kind === 'inv') result = current === 0 ? NaN : 1 / current;
      if (kind === 'sqr') result = current * current;
      if (kind === 'sqrt') result = current < 0 ? NaN : Math.sqrt(current);
      const formatted = formatResult(result);
      if (formatted === 'Error') return fail();
      display = formatted;
      fresh = true;
      render();
    }

    function press(key) {
      if (/^\d$/.test(key)) return digit(key);
      switch (key) {
        case '.': return dot();
        case '+': case '-': case '*': case '/': return setOperator(key);
        case '=': return equals();
        case 'c': return reset();
        case 'ce': display = '0'; fresh = true; return render();
        case 'back':
          if (error) return reset();
          display = display.length > 1 ? display.slice(0, -1) : '0';
          if (display === '-') display = '0';
          return render();
        case 'neg':
          if (display !== '0' && display !== 'Error') display = display.startsWith('-') ? display.slice(1) : '-' + display;
          return render();
        case '%': case 'inv': case 'sqr': case 'sqrt': return unary(key);
        default: return undefined;
      }
    }

    root.querySelectorAll('[data-key]').forEach(button => {
      button.onclick = () => press(button.dataset.key);
    });

    root.tabIndex = 0;
    root.addEventListener('pointerdown', () => root.focus());
    root.addEventListener('keydown', event => {
      const key = event.key;
      if (/^\d$/.test(key) || ['.', '+', '-', '*', '/'].includes(key)) {
        event.preventDefault();
        press(key);
      } else if (key === 'Enter' || key === '=') {
        event.preventDefault();
        press('=');
      } else if (key === 'Backspace') {
        event.preventDefault();
        press('back');
      } else if (key === 'Escape') {
        event.preventDefault();
        press('c');
      } else if (key === '%') {
        event.preventDefault();
        press('%');
      }
    });

    render();
    setTimeout(() => root.focus(), 80);
  }
};
