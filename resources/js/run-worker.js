// Runs the student's code in its own thread, away from the page: no DOM, no localStorage, and runner.js
// terminates it when it runs too long. A fresh worker is created for every run.
const maxLines = 1000;
let lines = 0;
let silent = false; // while the tests run, so a console.log inside the student's function doesn't repeat per test

// A line is a list of [kind, text] tokens, so runner.js can color values the way the editor colors code.
const post = (kind, parts) => {
    if (silent || lines > maxLines) return;
    lines++;
    self.postMessage(lines > maxLines
        ? { kind: 'warn', parts: [['text', `Output stopped after ${maxLines} lines.`]] }
        : { kind, parts });
};

// Close to what the browser console prints; strings are quoted only inside other values.
// NaN and undefined are "suspect": they almost always mean a bug, so the page points them out.
const tokens = (value, out = [], seen = new Set()) => {
    const put = (kind, part) => {
        out.push([kind, part]);
        return out;
    };
    const list = (open, items, close, each) => {
        if (!items.length) return put('punct', open.trim() + close.trim());
        put('punct', open);
        items.forEach((item, index) => {
            if (index) put('punct', ', ');
            each(item);
        });
        return put('punct', close);
    };

    if (typeof value === 'string') return put('string', JSON.stringify(value));
    if (value === undefined || Number.isNaN(value)) return put('suspect', String(value));
    if (typeof value === 'number') return put('number', String(value));
    if (typeof value === 'bigint') return put('number', `${value}n`);
    if (typeof value === 'boolean' || value === null) return put('keyword', String(value));
    if (typeof value === 'function') return put('fn', `[Function ${value.name || '(anonymous)'}]`);
    if (typeof value === 'symbol') return put('string', String(value));
    if (value instanceof Error) return put('text', `${value.name}: ${value.message}`);
    if (value instanceof Date) return put('string', value.toISOString());
    if (seen.has(value)) return put('punct', '[Circular]');
    seen.add(value);
    try {
        if (Array.isArray(value)) return list('[', Array.from(value), ']', (item) => tokens(item, out, seen));
        if (value instanceof Map) {
            put('name', `Map(${value.size}) `);
            return list('{ ', [...value], ' }', ([k, v]) => {
                tokens(k, out, seen);
                put('punct', ' => ');
                tokens(v, out, seen);
            });
        }
        if (value instanceof Set) {
            put('name', `Set(${value.size}) `);
            return list('{ ', [...value], ' }', (item) => tokens(item, out, seen));
        }
        if (value.constructor && value.constructor !== Object) put('name', `${value.constructor.name} `);
        return list('{ ', Object.entries(value), ' }', ([k, v]) => {
            put('key', `${k}: `);
            tokens(v, out, seen);
        });
    } finally {
        seen.delete(value);
    }
};

const text = (value) => tokens(value).map(([, part]) => part).join('');

// Top-level strings print as-is, but a NaN or undefined inside them (`Sum: ${total}`) is still pointed out.
const format = (args) => {
    const out = [];
    args.forEach((arg, index) => {
        if (index) out.push(['text', ' ']);
        if (typeof arg !== 'string') return tokens(arg, out);
        arg.split(/\b(NaN|undefined)\b/).forEach((part, i) => part && out.push([i % 2 ? 'suspect' : 'text', part]));
    });
    return out;
};

for (const [method, kind] of [['log', 'log'], ['info', 'log'], ['debug', 'log'], ['warn', 'warn'], ['error', 'error']]) {
    console[method] = (...args) => post(kind, format(args));
}

const uncaught = (error) => post('error', [['text', `Uncaught ${text(error)}`]]);
self.addEventListener('unhandledrejection', (event) => uncaught(event.reason));

// Wraps the task's function so each call the student's code makes shows its result: sum([1, 2, 3]) → 6.
// Only the outermost call is shown, so a recursive function doesn't flood the output.
const trace = (fn, name) => {
    if (typeof fn !== 'function') return fn;
    let depth = 0;
    return function (...args) {
        const row = [['fn', name], ['punct', '(']]; // built before the call, in case the function changes its arguments
        args.forEach((arg, index) => {
            if (index) row.push(['punct', ', ']);
            tokens(arg, row);
        });
        row.push(['punct', ') → ']);
        depth++;
        try {
            const result = fn.apply(this, args);
            if (depth === 1) post('return', tokens(result, row));
            return result;
        } finally {
            depth--;
        }
    };
};

// Calls the student's function with each test's arguments and compares the result as the console would print it,
// so 6 and "6" differ, and NaN never equals anything. Returns how many passed.
const runTests = async (fn, cases) => {
    silent = true;
    let passed = 0;
    for (const { args, expected } of cases) {
        try {
            if (text(await fn(...args)) === text(expected)) passed++;
        } catch {
            // a test that throws fails
        }
    }
    silent = false;
    return passed;
};

self.onmessage = async ({ data: { code, tests } }) => {
    const AsyncFunction = (async () => {}).constructor; // allows top-level await
    const start = performance.now();
    let fn;
    let crashed = false;
    try {
        const name = tests?.function;
        // Function declarations are hoisted, so the first line can swap in the traced version before anything calls it.
        // A const/let version can't be swapped this early (the catch skips it); runner.js wraps its value instead.
        const traceIt = name ? `try { ${name} = __trace(${name}, '${name}'); } catch {}\n` : '';
        // Declarations stay local to this wrapper, so the code hands back the function the tests call.
        const handBack = name ? `\n;return typeof ${name} === 'function' ? ${name} : undefined;` : '';
        fn = await new AsyncFunction('__trace', traceIt + code + handBack)(trace);
    } catch (error) {
        crashed = true;
        uncaught(error);
    }
    // Two turns of the event loop: the browser reports unhandled rejections (async main() that throws) a task late.
    // shortcut: timers longer than 0 ms that are still pending here are dropped; track them if tasks need setTimeout.
    for (let turn = 0; turn < 2; turn++) await new Promise((resolve) => setTimeout(resolve));
    const passed = tests && fn ? await runTests(fn, tests.cases) : 0;
    self.postMessage({ kind: 'done', ms: performance.now() - start, crashed, found: Boolean(fn), passed });
};
