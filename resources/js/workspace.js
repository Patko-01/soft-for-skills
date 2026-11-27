const ide = document.getElementById('ide');

if (ide) {
    // Views: Assignment and Materials open as sheets over the code; Code closes them.
    const dockItems = [...document.querySelectorAll('.dock-item[data-view]')];
    const indicator = document.querySelector('.dock-indicator');
    const codeView = document.getElementById('code-view');
    const codePane = document.querySelector('.pane-code');
    const sheets = [...document.querySelectorAll('.sheet')];
    const focusEditor = () => document.querySelector('.cm-content')?.focus();
    let current = 'code';

    const moveIndicator = () => {
        const active = dockItems.find((item) => item.dataset.view === current);
        indicator.style.width = `${active.offsetWidth}px`;
        indicator.style.height = `${active.offsetHeight}px`;
        indicator.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
    };

    const show = (view) => {
        const focusWasInSheet = document.activeElement?.closest('.sheet');
        current = view;

        sheets.forEach((sheet) => {
            const open = sheet.id === `sheet-${view}`;
            sheet.classList.toggle('is-open', open);
            sheet.inert = !open;
        });
        codeView.inert = view !== 'code';
        codePane.classList.toggle('has-sheet', view !== 'code');
        dockItems.forEach((item) => item.setAttribute('aria-pressed', String(item.dataset.view === view)));
        moveIndicator();

        if (view === 'code' && focusWasInSheet) focusEditor();
    };

    document.querySelectorAll('[data-view]').forEach((button) => button.addEventListener('click', () => {
        // Clicking the open sheet's dock button again goes back to the code.
        show(button.dataset.view === current ? 'code' : button.dataset.view);
    }));

    document.addEventListener('keydown', (event) => {
        // An open settings panel takes this Esc for itself.
        if (event.key === 'Escape' && current !== 'code' && !document.querySelector(':popover-open')) {
            show('code');
            focusEditor();
        }
    });

    show(sheets.some((sheet) => sheet.id === `sheet-${location.hash.slice(1)}`) ? location.hash.slice(1) : 'code');
    window.addEventListener('resize', moveIndicator);
    document.fonts.ready.then(moveIndicator);
    requestAnimationFrame(() => indicator.parentElement.classList.add('is-ready')); // no slide on first paint

    // Splitter between code and output: drag, arrow keys, double-click to reset. Width is remembered per browser.
    const splitter = document.querySelector('.splitter');
    const output = document.querySelector('.pane-output');
    const storageKey = 'sfs.outputWidth';
    const minWidth = 260;

    const setWidth = (px) => {
        const width = Math.round(Math.min(ide.clientWidth * 0.55, Math.max(minWidth, px)));
        ide.style.setProperty('--output-width', `${width}px`);
        splitter.setAttribute('aria-valuenow', String(Math.round((width / ide.clientWidth) * 100)));
    };

    const save = () => {
        try { localStorage.setItem(storageKey, String(output.offsetWidth)); } catch {}
    };

    try {
        const saved = Number(localStorage.getItem(storageKey));
        if (saved) setWidth(saved);
    } catch {}

    splitter.addEventListener('pointerdown', (event) => {
        splitter.setPointerCapture(event.pointerId);
        document.body.classList.add('is-resizing');
    });

    splitter.addEventListener('pointermove', (event) => {
        if (!splitter.hasPointerCapture(event.pointerId)) return;
        setWidth(output.getBoundingClientRect().right - event.clientX - splitter.offsetWidth / 2);
    });

    splitter.addEventListener('lostpointercapture', () => {
        document.body.classList.remove('is-resizing');
        save();
    });

    splitter.addEventListener('keydown', (event) => {
        const step = { ArrowLeft: 32, ArrowRight: -32 }[event.key];
        if (!step) return;
        event.preventDefault();
        setWidth(output.offsetWidth + step);
        save();
    });

    splitter.addEventListener('dblclick', () => {
        ide.style.removeProperty('--output-width');
        try { localStorage.removeItem(storageKey); } catch {}
    });
}
