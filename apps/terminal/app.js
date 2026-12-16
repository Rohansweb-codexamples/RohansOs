import { VFS } from '../../src/system/fs.js';
import { getSettings } from '../../src/system/store.js';

const APP_IDS = ['files', 'browser', 'notepad', 'photos', 'calculator', 'paint', 'terminal', 'notes', 'settings'];

export const terminalApp = {
  id: 'terminal',
  name: 'Terminal',
  icon: 'terminal',
  width: 780,
  height: 520,
  render(root, api) {
    let cwd = api.options.folderId && VFS.get(api.options.folderId) ? api.options.folderId : 'root';
    const history = [];
    let historyIndex = 0;

    root.innerHTML = `
      <div class="terminal">
        <div class="term-output" id="termOut"></div>
        <div class="term-input-row"><span class="term-prompt" id="termPrompt"></span><input id="termInput" autocomplete="off" spellcheck="false" aria-label="Terminal command"></div>
      </div>`;

    const out = root.querySelector('#termOut');
    const input = root.querySelector('#termInput');
    const promptEl = root.querySelector('#termPrompt');

    const promptText = () => 'PS ' + VFS.path(cwd).map((item, index) => (index === 0 ? 'C:' : item.name)).join('\\') + '>';
    const setPrompt = () => { promptEl.textContent = promptText(); };
    const print = (text = '', cls = '') => {
      const line = document.createElement('div');
      line.className = 'term-line' + (cls ? ' ' + cls : '');
      line.textContent = text;
      out.append(line);
      out.scrollTop = out.scrollHeight;
    };
    const printRaw = html => {
      const line = document.createElement('div');
      line.className = 'term-line';
      line.innerHTML = html;
      out.append(line);
      out.scrollTop = out.scrollHeight;
    };

    function find(name) {
      return VFS.children(cwd).find(item => item.name.toLowerCase() === name.toLowerCase());
    }

    function resolvePath(path) {
      if (!path || path === '.' || path === './') return cwd;
      if (path === '/' || path === '\\' || path === '~') return 'root';
      let current = cwd;
      path.split(/[\\/]+/).filter(Boolean).forEach(part => {
        if (part === '..') {
          current = VFS.get(current)?.parentId || current;
        } else if (part === '.') {
          /* stay */
        } else {
          const item = VFS.children(current).find(entry => entry.type === 'folder' && entry.name.toLowerCase() === part.toLowerCase());
          if (item) current = item.id;
        }
      });
      return current;
    }

    function run(raw) {
      const line = raw.trim();
      print(promptText() + ' ' + line, 'term-echo');
      if (!line) return;
      history.push(line);
      historyIndex = history.length;
      const [command, ...rest] = line.split(/\s+/);
      const args = rest.join(' ');
      const cmd = command.toLowerCase();

      const redirect = line.match(/^echo\s+(.+?)\s*(>>?)\s*([^\s]+)$/i);
      if (redirect) {
        const text = redirect[1].replace(/^["']|["']$/g, '');
        const targetName = redirect[3];
        let target = find(targetName);
        if (!target) {
          target = VFS.create(cwd, { name: targetName, type: 'file', kind: 'text', content: '' });
        }
        const existing = target.content || '';
        const next = redirect[2] === '>>' ? (existing ? existing + '\n' : '') + text : text;
        VFS.write(target.id, next);
        print(`Wrote ${target.name} (${next.length} characters)`);
        return;
      }

      switch (cmd) {
        case 'help':
          print('Available commands:');
          print('  help                 Show this list');
          print('  dir | ls             List the current folder');
          print('  cd <folder>          Change folder (.. for up)');
          print('  cat | type <file>    Show a text file');
          print('  mkdir <name>         Create a folder');
          print('  new <name>           Create an empty text file');
          print('  echo text > file     Write text to a file (>> appends)');
          print('  rm | del <name>      Move a file to the Recycle Bin');
          print('  open <app|file>      Open an app or file');
          print('  pwd                  Print the current path');
          print('  whoami               Show the signed-in user');
          print('  date                 Show the current date and time');
          print('  neofetch             Show system information');
          print('  cls | clear          Clear the screen');
          print('  exit                 Close Terminal');
          break;
        case 'dir':
        case 'ls': {
          const target = args ? resolvePath(args) : cwd;
          const items = VFS.children(target);
          if (!items.length) print('  <empty folder>');
          items.forEach(item => {
            print(`  ${item.type === 'folder' ? '<DIR>        ' : '             '}${item.name}${item.type === 'file' ? `  (${(item.content || '').length} bytes)` : ''}`);
          });
          print(`  ${items.length} item${items.length === 1 ? '' : 's'} in ${VFS.pathString(target)}`);
          break;
        }
        case 'cd': {
          if (!args) {
            print(VFS.pathString(cwd));
            break;
          }
          const target = resolvePath(args);
          if (!VFS.get(target) || VFS.get(target).type !== 'folder') {
            print(`Cannot find path '${args}' because it does not exist.`, 'term-error');
            break;
          }
          cwd = target;
          setPrompt();
          break;
        }
        case 'cat':
        case 'type': {
          if (!args) {
            print('Usage: cat <file>', 'term-error');
            break;
          }
          const item = find(args);
          if (!item) {
            print(`Cannot find file '${args}'.`, 'term-error');
            break;
          }
          if (item.type === 'folder') {
            print(`'${args}' is a folder. Use cd to enter it.`, 'term-error');
            break;
          }
          if (item.kind === 'image') {
            print(`<${item.name} is an image file (${(item.content || '').length} bytes)>`);
            break;
          }
          print(item.content || '(empty file)');
          break;
        }
        case 'mkdir': {
          if (!args) {
            print('Usage: mkdir <name>', 'term-error');
            break;
          }
          const item = VFS.create(cwd, { name: args, type: 'folder' });
          print(`Created folder ${item.name}`);
          break;
        }
        case 'new':
        case 'touch': {
          if (!args) {
            print('Usage: new <name>', 'term-error');
            break;
          }
          const item = VFS.create(cwd, { name: args, type: 'file', kind: 'text', content: '' });
          print(`Created file ${item.name}`);
          break;
        }
        case 'rm':
        case 'del': {
          const item = find(args);
          if (!item) {
            print(`Cannot find '${args}'.`, 'term-error');
            break;
          }
          VFS.trash(item.id);
          print(`Moved ${item.name} to the Recycle Bin`);
          break;
        }
        case 'open':
        case 'start': {
          if (!args) {
            print('Usage: open <app or file>', 'term-error');
            break;
          }
          const appId = APP_IDS.find(id => id === args.toLowerCase());
          if (appId) {
            api.openApp(appId);
            print(`Opening ${appId}…`);
            break;
          }
          const item = find(args);
          if (!item) {
            print(`Cannot find app or file '${args}'.`, 'term-error');
            break;
          }
          if (item.type === 'folder') api.openApp('files', { folderId: item.id });
          else api.openFile(item.id);
          print(`Opening ${item.name}…`);
          break;
        }
        case 'pwd':
          print(promptText().replace('>', '').replace('PS ', ''));
          break;
        case 'whoami': {
          const s = getSettings();
          print(`${s.deviceName.toLowerCase()}\\${s.userName.toLowerCase()}`);
          break;
        }
        case 'date':
          print(new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeStyle: 'medium' }).format(new Date()));
          break;
        case 'neofetch': {
          const s = getSettings();
          printRaw(`<span class="term-ascii">   ____  ____  _   _   _    ___  ____
  |  _ \\|  _ \\| | | | / \\  |_ _|/ ___|
  | |_) | |_) | |_| |/ _ \\  | | \\___ \\
  |  _ <|  __/|  _  / ___ \\ | |  ___) |
  |_| \\_\\_|   |_| /_/   \\_\\___||____/</span>`);
          print(`  ${s.userName}@${s.deviceName.toLowerCase()}`);
          print('  ------------------------------');
          print('  OS       RohanOS 11 Blue Glass');
          print('  Kernel   web-1.0.22631');
          print('  Shell    rohan-shell 1.0');
          print(`  Uptime   ${Math.floor(performance.now() / 60000)} minutes`);
          print(`  Apps     ${APP_IDS.length} installed`);
          print('  Theme    ' + s.theme + ' · accent ' + s.accent);
          print('  Resolution ' + window.screen.width + 'x' + window.screen.height);
          break;
        }
        case 'cls':
        case 'clear':
          out.innerHTML = '';
          break;
        case 'exit':
          api.close();
          break;
        default:
          print(`'${command}' is not recognized as a command. Type help for a list.`, 'term-error');
      }
    }

    input.addEventListener('keydown', event => {
      if (event.key === 'Enter') {
        event.preventDefault();
        const value = input.value;
        input.value = '';
        run(value);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (historyIndex > 0) {
          historyIndex--;
          input.value = history[historyIndex] || '';
        }
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (historyIndex < history.length - 1) {
          historyIndex++;
          input.value = history[historyIndex] || '';
        } else {
          historyIndex = history.length;
          input.value = '';
        }
      } else if (event.key === 'l' && event.ctrlKey) {
        event.preventDefault();
        out.innerHTML = '';
      }
    });

    root.addEventListener('click', event => {
      if (!event.target.closest('input')) input.focus();
    });

    printRaw('<span class="term-banner">RohanOS Terminal</span> <span class="term-dim">— rohan-shell 1.0</span>');
    print('Type help to see available commands.', 'term-dim');
    print('');

    if (api.options.fileId) {
      const item = VFS.get(api.options.fileId);
      if (item && item.type === 'file') {
        cwd = item.parentId || cwd;
        print(`> cat ${item.name}`);
        print(item.content || '(empty file)');
        print('');
      }
    }

    setPrompt();
    setTimeout(() => input.focus(), 80);
  }
};
