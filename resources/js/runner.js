import { EditorView } from 'codemirror';
import { parser } from '@lezer/javascript';
import workerSource from './run-worker.js?raw';

// Run executes the code in a Web Worker (run-worker.js) and prints its console output. Nothing goes to the server.
// The worker starts from a Blob URL because browsers refuse worker scripts from another origin, like the Vite dev server.
const workerUrl = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }));
const timeLimitMs = 3000;
const output = document.querySelector('.output');
const runButton = document.querySelector('.btn-run');

if (output && runButton) {
    const editor = EditorView.findFromDOM(document.querySelector('.cm-editor'));
    // The task's tests: which function to call, with which arguments, and what it must return.
    // shortcut: they come from the view's @php block until tasks are stored as files.
    const verdict = document.querySelector('.verdict');
    const tests = verdict ? JSON.parse(verdict.dataset.tests) : null;
    let worker;
    let timer;

    // The worker traces `function sum` itself (it is hoisted). `const sum = <value>` can't be swapped before it runs,
    // so its value is wrapped here instead: `const sum = __trace(<value>, 'sum')`. Uses the editor's JavaScript parser.
    const traceDeclarations = (code, name) => {
        const values = [];
        let broken = false;
        parser.parse(code).iterate({
            enter(node) {
                if (node.type.isError) broken = true;
                if (node.name !== 'VariableDefinition' || node.node.parent.name !== 'VariableDeclaration') return;
                const equals = node.node.nextSibling;
                if (code.slice(node.from, node.to) === name && equals?.name === 'Equals' && equals.nextSibling) {
                    values.push(equals.nextSibling);
                }
            },
        });
        // Code with a syntax error runs untouched, so the browser's error message matches what the student wrote.
        if (broken) return code;
        for (const { from, to } of values.reverse()) { // from the end, so earlier positions stay valid
            code = `${code.slice(0, from)}__trace(${code.slice(from, to)}, '${name}')${code.slice(to)}`;
        }
        return code;
    };

    const el = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });

    const icons = {
        warn: ['exclamation-triangle-fill', 'Warning'],
        error: ['x-circle-fill', 'Error'],
        return: ['arrow-return-right', 'Returned'],
        status: ['stopwatch'],
    };

    // parts: [kind, text] tokens from run-worker.js, or a plain string.
    const print = (kind, parts) => {
        if (typeof parts === 'string') parts = [['text', parts]];
        const line = el('div', `output-line is-${kind}`);
        if (icons[kind]) {
            const [name, label] = icons[kind];
            const icon = el('i', `bi bi-${name}`);
            if (label) {
                icon.setAttribute('role', 'img');
                icon.setAttribute('aria-label', label);
            } else {
                icon.setAttribute('aria-hidden', 'true');
            }
            line.append(icon);
        }
        const text = el('span', 'output-text');
        text.append(...parts.map(([token, part]) => el('span', `tok-${token}`, part)));
        line.append(text);
        output.append(line);
        line.scrollIntoView({ block: 'nearest' });
    };

    // Solved only when the code finished, didn't crash, and every test passed. result is the worker's "done" message.
    const judge = (result) => {
        if (!tests) return;
        const total = tests.cases.length;
        const solved = Boolean(result?.found) && result.passed === total;

        const card = el('div', `verdict-card ${solved ? 'is-solved' : 'is-unsolved'}`);
        const icon = el('i', `bi bi-${solved ? 'check-circle-fill' : 'x-circle-fill'}`);
        icon.setAttribute('aria-hidden', 'true');
        const body = el('div');
        const close = el('button', 'btn-icon verdict-close');
        Object.assign(close, { type: 'button', title: 'Dismiss' });
        close.setAttribute('aria-label', 'Dismiss result');
        close.append(el('i', 'bi bi-x-lg'));
        close.firstChild.setAttribute('aria-hidden', 'true');
        close.addEventListener('click', () => {
            verdict.replaceChildren();
            editor.focus(); // the button that had focus is gone
        });
        card.append(icon, body, close);
        body.append(el('p', 'verdict-title', solved ? 'Solved' : 'Not solved yet'));

        let detail;
        if (!result) detail = 'Your code didn’t finish.';
        else if (result.crashed) detail = 'Your code stopped with an error, so the tests didn’t run.';
        else if (!result.found) detail = `There is no function named ${tests.function}.`;
        else if (solved) detail = `All ${total} tests passed.`;
        else detail = `${result.passed} of ${total} tests passed.`;
        body.append(el('p', 'verdict-detail', detail));
        verdict.replaceChildren(card);
        output.scrollTop = output.scrollHeight; // the card takes room from the output, so keep its last lines in view
    };

    const stop = () => {
        worker?.terminate();
        clearTimeout(timer);
        runButton.removeAttribute('aria-busy');
    };

    runButton.addEventListener('click', () => {
        stop(); // a second click restarts the run
        output.replaceChildren();
        verdict?.replaceChildren();
        runButton.setAttribute('aria-busy', 'true');

        worker = new Worker(workerUrl);
        worker.onmessage = ({ data }) => {
            if (data.kind !== 'done') return print(data.kind, data.parts);
            stop();
            print('status', `Finished in ${Math.round(data.ms)} ms`);
            judge(data);
        };
        // Errors thrown later, for example inside a setTimeout callback.
        worker.onerror = (event) => {
            event.preventDefault();
            print('error', event.message);
        };
        timer = setTimeout(() => {
            stop();
            print('error', `Stopped after ${timeLimitMs / 1000} seconds. Is there an infinite loop?`);
            judge(null);
        }, timeLimitMs);

        const code = editor.state.doc.toString();
        worker.postMessage({ code: tests ? traceDeclarations(code, tests.function) : code, tests });
    });

    // Reset: the starter code back in the editor and an empty Output panel, after the student confirms.
    const starter = editor.state.doc.toString();
    const emptyOutput = [...output.childNodes];
    const confirmReset = document.getElementById('reset-confirm');
    const resetButton = document.querySelector('[popovertarget="reset-confirm"]');

    confirmReset?.querySelector('[data-reset]').addEventListener('click', () => {
        stop();
        output.replaceChildren(...emptyOutput);
        verdict?.replaceChildren();
        // One undoable change, so Ctrl+Z in the editor brings the student's code back.
        editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: starter }, selection: { anchor: 0 }, scrollIntoView: true });
        confirmReset.hidePopover();
        editor.focus();
    });

    // Open below the reset button, aligned to its right edge.
    confirmReset?.addEventListener('beforetoggle', (event) => {
        if (event.newState !== 'open') return;
        const rect = resetButton.getBoundingClientRect();
        const right = document.documentElement.clientWidth - rect.right; // clientWidth excludes the scrollbar
        Object.assign(confirmReset.style, { top: `${rect.bottom + 8}px`, right: `${right}px` });
    });

    // Ctrl+Enter (Cmd+Enter on Mac) runs from anywhere. Capture phase, so the editor never sees it as "insert blank line".
    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return;
        event.preventDefault();
        event.stopPropagation();
        runButton.click();
    }, true);
}
