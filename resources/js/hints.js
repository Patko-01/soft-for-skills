import { EditorView } from 'codemirror';

// Hints unlock one at a time: after N minutes of work or N runs with changed code, whichever comes first.
// The countdown for the next hint starts when the previous one is revealed. Progress is saved per task.
const panel = document.getElementById('hints');

if (panel) {
    const button = document.querySelector('[popovertarget="hints"]');
    const label = button.querySelector('.hint-label');
    const ring = button.querySelector('.hint-ring-progress');
    const announcer = document.getElementById('hint-announcer');
    const items = [...panel.querySelectorAll('.hint')];
    const editor = EditorView.findFromDOM(document.querySelector('.cm-editor'));
    const runsNeeded = Number(panel.dataset.runs);
    const msNeeded = Number(panel.dataset.seconds) * 1000;
    const storageKey = `sfs.hints.${panel.dataset.task}`;
    const circumference = 2 * Math.PI * ring.r.baseVal.value;

    let state = { revealed: 0, runs: 0, elapsed: 0, lastCode: null };
    try { state = { ...state, ...JSON.parse(localStorage.getItem(storageKey)) }; } catch {}
    state.lastCode ??= editor?.state.doc.toString() ?? ''; // running the untouched starter code doesn't count

    const save = () => {
        try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {}
    };

    const allRevealed = () => state.revealed >= items.length;
    const isReady = () => !allRevealed() && (state.runs >= runsNeeded || state.elapsed >= msNeeded);

    const countdown = () => {
        const seconds = Math.ceil(Math.max(0, msNeeded - state.elapsed) / 1000);
        const runs = Math.max(0, runsNeeded - state.runs);
        const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
        return `Unlocks in ${time}, or after ${runs} more ${runs === 1 ? 'run' : 'runs'}.`;
    };

    let wasReady = isReady();

    const render = () => {
        const ready = isReady();
        const progress = allRevealed() ? 1 : Math.min(1, Math.max(state.runs / runsNeeded, state.elapsed / msNeeded));

        ring.style.strokeDasharray = String(circumference);
        ring.style.strokeDashoffset = String(circumference * (1 - progress));
        // Kept quiet on purpose: a ready hint only fills the ring and shows a small dot, the label stays the same.
        button.classList.toggle('is-ready', ready);
        label.textContent = allRevealed() ? 'Hints' : 'Hint';
        button.setAttribute('aria-label', ready ? 'Hint, ready' : label.textContent);

        items.forEach((item, index) => {
            const status = item.querySelector('.hint-status');
            if (index < state.revealed) item.dataset.state = 'revealed';
            else if (index > state.revealed) {
                item.dataset.state = 'locked';
                status.textContent = `Unlocks after hint ${index}.`;
            } else if (ready) item.dataset.state = 'ready';
            else {
                item.dataset.state = 'next';
                status.textContent = countdown();
            }
        });

        if (ready && !wasReady) announcer.textContent = `Hint ${state.revealed + 1} is ready.`;
        wasReady = ready;
    };

    // Time only counts while the page is visible, so leaving the tab open in the background doesn't unlock hints.
    let lastTick = performance.now();
    setInterval(() => {
        const now = performance.now();
        if (document.visibilityState === 'visible' && !allRevealed() && !isReady()) {
            state.elapsed += now - lastTick;
            save();
        }
        lastTick = now;
        render();
    }, 1000);

    document.querySelector('.btn-run').addEventListener('click', () => {
        const code = editor?.state.doc.toString();
        if (code === undefined || code === state.lastCode) return;
        state.lastCode = code;
        if (!allRevealed() && !isReady()) state.runs++;
        save();
        render();
    });

    panel.addEventListener('click', (event) => {
        if (!event.target.closest('.btn-reveal') || !isReady()) return;
        const item = items[state.revealed];
        state = { ...state, revealed: state.revealed + 1, runs: 0, elapsed: 0 };
        save();
        item.classList.add('just-revealed');
        render();
        item.querySelector('.hint-text').focus(); // the button that had focus just disappeared
    });

    // Open below the button, aligned to its right edge.
    panel.addEventListener('beforetoggle', (event) => {
        if (event.newState !== 'open') return;
        const rect = button.getBoundingClientRect();
        const right = document.documentElement.clientWidth - rect.right; // clientWidth excludes the scrollbar
        Object.assign(panel.style, { top: `${rect.bottom + 10}px`, right: `${right}px` });
    });

    render();
}
