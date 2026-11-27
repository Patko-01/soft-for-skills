{{-- shortcut: sample task inline until the task data format exists --}}
@php
$starter = <<<'JS'
// Returns the sum of all numbers in the array.
function sum(numbers) {
    let total = 0;
    for (let i = 0; i <= numbers.length; i++) {
        total += numbers[i];
    }
    return total;
}

sum([1, 2, 3]); // expected: 6
JS;
// Each test calls the student's function and compares what it returns. Students only see how many passed,
// but the tests are in the page source: grading runs in the browser.
$tests = [
    'function' => 'sum',
    'cases' => [
        ['args' => [[1, 2, 3]], 'expected' => 6],
        ['args' => [[]], 'expected' => 0],
        ['args' => [[-5, 5]], 'expected' => 0],
        ['args' => [[10]], 'expected' => 10],
        ['args' => [[2.5, 2.5, -1]], 'expected' => 4],
        ['args' => [[100, -40, 7, 0]], 'expected' => 67],
    ],
];
// A new hint unlocks after $hintSeconds of work or $hintRuns runs with changed code, whichever comes first.
$hintSeconds = 15 * 60;
$hintRuns = 10;
$hintTime = $hintSeconds % 60 === 0 ? ($hintSeconds / 60).' minutes' : $hintSeconds.' seconds';
@endphp
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" data-bs-theme="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Fix the sum · {{ config('app.name') }}</title>
    <script>
        // Settings live in this browser. They are applied here, before first paint, so a saved light theme
        // never flashes dark. resources/js/settings.js and editor.js reuse this object.
        window.sfsSettings = {
            key: 'sfs.settings',
            defaults: { theme: 'dark', effects: true, motion: true, fontSize: 'm', wrap: false },
            read() {
                try { return { ...this.defaults, ...JSON.parse(localStorage.getItem(this.key)) }; } catch { return { ...this.defaults }; }
            },
            save(settings) {
                try { localStorage.setItem(this.key, JSON.stringify(settings)); } catch {}
            },
            apply(settings) {
                const root = document.documentElement;
                const dark = settings.theme === 'system'
                    ? matchMedia('(prefers-color-scheme: dark)').matches
                    : settings.theme !== 'light';
                root.dataset.bsTheme = dark ? 'dark' : 'light';
                root.dataset.effects = settings.effects ? 'on' : 'off';
                root.dataset.motion = settings.motion ? 'on' : 'off';
                root.dataset.fontSize = settings.fontSize;
            },
        };
        window.sfsSettings.apply(window.sfsSettings.read());
    </script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400..700&family=JetBrains+Mono:wght@400;500&display=swap">
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body>
    <header class="titlebar">
        <a class="brand" href="/">
            <span class="brand-icon" aria-hidden="true">{ }</span>
            {{ config('app.name') }}
        </a>
        <div class="titlebar-task">
            <span class="tag">Bug hunt</span>
            <span class="task-name">Fix the sum</span>
        </div>
        <div class="titlebar-actions">
            <button type="button" class="btn-hint" popovertarget="hints">
                <span class="hint-ring" aria-hidden="true">
                    <svg viewBox="0 0 36 36">
                        <circle class="hint-ring-track" cx="18" cy="18" r="16"/>
                        <circle class="hint-ring-progress" cx="18" cy="18" r="16"/>
                    </svg>
                    <i class="bi bi-lightbulb"></i>
                </span>
                <span class="hint-label">Hint</span>
            </button>
            <button type="button" class="btn-run" title="Run (Ctrl+Enter)" aria-keyshortcuts="Control+Enter Meta+Enter">
                <i class="bi bi-play-fill" aria-hidden="true"></i>Run
            </button>
        </div>
        <span class="visually-hidden" id="hint-announcer" aria-live="polite"></span>
    </header>

    <main class="ide" id="ide">
        <nav class="dock" aria-label="Views">
            <span class="dock-indicator" aria-hidden="true"></span>
            <button type="button" class="dock-item" data-view="assignment" aria-controls="sheet-assignment" aria-pressed="false">
                <i class="bi bi-journal-text" aria-hidden="true"></i>Assignment
            </button>
            <button type="button" class="dock-item" data-view="code" aria-controls="code-view" aria-pressed="true">
                <i class="bi bi-code-slash" aria-hidden="true"></i>Code
            </button>
            <button type="button" class="dock-item" data-view="materials" aria-controls="sheet-materials" aria-pressed="false">
                <i class="bi bi-book" aria-hidden="true"></i>Materials
            </button>
            <button type="button" class="dock-item dock-settings" popovertarget="settings">
                <i class="bi bi-gear" aria-hidden="true"></i>Settings
            </button>
        </nav>

        <section class="pane pane-code" aria-label="Code">
            <div class="code-view" id="code-view">
                <header class="pane-header">
                    <span class="file-pill"><i class="bi bi-filetype-js" aria-hidden="true"></i>main.js</span>
                    <span class="sheet-actions">
                        <button type="button" class="btn-icon" popovertarget="reset-confirm" title="Reset code" aria-label="Reset code">
                            <i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i>
                        </button>
                        <button type="button" class="btn-icon" title="Open in new tab" aria-label="Open code in new tab">
                            <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                        </button>
                    </span>
                </header>
                <div class="editor-host" id="editor">{{ $starter }}</div>
                <footer class="statusbar">
                    <span id="cursor-position">Ln 1, Col 1</span>
                    <span class="statusbar-end">Spaces: 4</span>
                    <span>JavaScript</span>
                </footer>
            </div>

            <div class="sheet-backdrop" aria-hidden="true"></div>

            <section class="sheet" id="sheet-assignment" aria-label="Assignment" inert>
                <header class="pane-header">
                    <span class="sheet-title"><i class="bi bi-journal-text" aria-hidden="true"></i>Assignment</span>
                    <span class="sheet-actions">
                        <button type="button" class="btn-icon" title="Open in new tab" aria-label="Open assignment in new tab">
                            <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                        </button>
                        <button type="button" class="btn-icon" data-view="code" title="Back to code (Esc)" aria-label="Back to code">
                            <i class="bi bi-x-lg" aria-hidden="true"></i>
                        </button>
                    </span>
                </header>
                <div class="sheet-body">
                    <article class="prose">
                        <p class="task-tags"><span class="tag">Bug hunt</span><span class="tag tag-accent">Beginner</span></p>
                        <h1>Fix the sum</h1>
                        <p>
                            The function <code>sum(numbers)</code> should return the sum of all numbers in an array.
                            Instead of <code>6</code>, it returns <code>NaN</code> for <code>[1, 2, 3]</code>.
                        </p>
                        <p>Find the bug and fix it. Change as little code as possible.</p>
                        <h2>Examples</h2>
                        <pre><code>sum([1, 2, 3])  → 6
sum([])         → 0
sum([-5, 5])    → 0</code></pre>
                    </article>
                </div>
            </section>

            <section class="sheet" id="sheet-materials" aria-label="Materials" inert>
                <header class="pane-header">
                    <span class="sheet-title"><i class="bi bi-book" aria-hidden="true"></i>Materials</span>
                    <span class="sheet-actions">
                        <button type="button" class="btn-icon" title="Open in new tab" aria-label="Open materials in new tab">
                            <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                        </button>
                        <button type="button" class="btn-icon" data-view="code" title="Back to code (Esc)" aria-label="Back to code">
                            <i class="bi bi-x-lg" aria-hidden="true"></i>
                        </button>
                    </span>
                </header>
                <div class="sheet-body">
                    <article class="prose">
                        <h2>Array indexes</h2>
                        <p>
                            Arrays are indexed from <code>0</code>. An array of length <code>n</code> has its
                            last element at index <code>n - 1</code>.
                        </p>
                        <pre><code>const a = [10, 20, 30];
a[0];        // 10
a[2];        // 30
a[3];        // undefined
a.length;    // 3</code></pre>

                        <h2>The <code>for</code> loop</h2>
                        <pre><code>for (initialization; condition; update) {
    // runs while condition is true
}</code></pre>
                        <p>The condition is checked before every iteration, including the first one.</p>

                        <h2>Arithmetic with <code>undefined</code></h2>
                        <pre><code>1 + undefined;   // NaN
NaN + 5;         // NaN</code></pre>
                    </article>
                </div>
            </section>
        </section>

        <div class="splitter" role="separator" tabindex="0" aria-orientation="vertical"
             aria-label="Resize output panel" aria-controls="pane-output" aria-valuenow="30"></div>

        <section class="pane pane-output" id="pane-output" aria-label="Output">
            <header class="pane-header">
                <span class="sheet-title"><i class="bi bi-terminal" aria-hidden="true"></i>Output</span>
            </header>
            <div class="output" role="log" aria-label="Program output">
                <div class="output-empty">
                    <span class="output-empty-icon"><i class="bi bi-play-fill" aria-hidden="true"></i></span>
                    <p>Run your code to see its output here.</p>
                </div>
            </div>
            <div class="verdict" role="status" data-tests="{{ json_encode($tests) }}"></div>
        </section>
    </main>

    <div class="popover-card settings" id="settings" popover aria-labelledby="settings-title">
        <form class="settings-form">
            <h2 class="popover-title" id="settings-title">Settings</h2>

            <section class="settings-group">
                <h3 id="settings-appearance">Appearance</h3>
                <div class="segmented" role="radiogroup" aria-labelledby="settings-appearance">
                    <label><input type="radio" name="theme" value="dark"><i class="bi bi-moon-stars" aria-hidden="true"></i>Dark</label>
                    <label><input type="radio" name="theme" value="light"><i class="bi bi-sun" aria-hidden="true"></i>Light</label>
                    <label><input type="radio" name="theme" value="system"><i class="bi bi-circle-half" aria-hidden="true"></i>System</label>
                </div>
            </section>

            <section class="settings-group">
                <h3>Effects</h3>
                <div class="settings-list">
                    <label class="setting">
                        <span>
                            <span class="setting-name">Glow and blur</span>
                            <span class="setting-hint">Turn off on slower computers.</span>
                        </span>
                        <input type="checkbox" class="switch" role="switch" name="effects">
                    </label>
                    <label class="setting">
                        <span class="setting-name">Animations</span>
                        <input type="checkbox" class="switch" role="switch" name="motion">
                    </label>
                </div>
            </section>

            <section class="settings-group">
                <h3>Editor</h3>
                <div class="settings-list">
                    <div class="setting">
                        <span class="setting-name" id="settings-font-size">Code text size</span>
                        <div class="segmented segmented-compact" role="radiogroup" aria-labelledby="settings-font-size">
                            <label class="size-s"><input type="radio" name="fontSize" value="s" aria-label="Small">A</label>
                            <label class="size-m"><input type="radio" name="fontSize" value="m" aria-label="Medium">A</label>
                            <label class="size-l"><input type="radio" name="fontSize" value="l" aria-label="Large">A</label>
                        </div>
                    </div>
                    <label class="setting">
                        <span class="setting-name">Wrap long lines</span>
                        <input type="checkbox" class="switch" role="switch" name="wrap">
                    </label>
                </div>
            </section>

            <p class="settings-note">Saved in this browser.</p>
        </form>
    </div>

    <div class="popover-card confirm" id="reset-confirm" popover role="alertdialog"
         aria-labelledby="reset-title" aria-describedby="reset-text">
        <h2 class="popover-title" id="reset-title">Reset your code?</h2>
        <p class="confirm-text" id="reset-text">
            Your changes are replaced with the original code and the output is cleared.
            You can still undo it in the editor with Ctrl+Z.
        </p>
        <div class="confirm-actions">
            <button type="button" popovertarget="reset-confirm" popovertargetaction="hide" autofocus>Cancel</button>
            <button type="button" class="is-danger" data-reset>Reset</button>
        </div>
    </div>

    <div class="popover-card hints" id="hints" popover aria-labelledby="hints-title"
         data-seconds="{{ $hintSeconds }}" data-runs="{{ $hintRuns }}">
        <h2 class="popover-title" id="hints-title">Hints</h2>
        <p class="hints-rule">
            A new hint unlocks after {{ $hintTime }} of work or {{ $hintRuns }} runs with changed code,
            whichever comes first.
        </p>
        <ol class="hint-list">
            <li class="hint" data-state="locked">
                <span class="hint-number" aria-hidden="true">1</span>
                <div class="hint-body">
                    <p class="hint-title">A nudge</p>
                    <p class="hint-text" tabindex="-1">Look at which indexes the loop visits. What is the last value of <code>i</code>?</p>
                    <p class="hint-status"></p>
                    <button type="button" class="btn-reveal">Show hint</button>
                </div>
            </li>
            <li class="hint" data-state="locked">
                <span class="hint-number" aria-hidden="true">2</span>
                <div class="hint-body">
                    <p class="hint-title">A closer look</p>
                    <p class="hint-text" tabindex="-1">
                        For <code>[1, 2, 3]</code> the loop also runs with <code>i = 3</code>.
                        What is <code>numbers[3]</code>, and what happens when you add it to a number?
                    </p>
                    <p class="hint-status"></p>
                    <button type="button" class="btn-reveal">Show hint</button>
                </div>
            </li>
            <li class="hint" data-state="locked">
                <span class="hint-number" aria-hidden="true">3</span>
                <div class="hint-body">
                    <p class="hint-title">Almost the answer</p>
                    <p class="hint-text" tabindex="-1">
                        The condition <code>i &lt;= numbers.length</code> lets the loop go one step too far.
                        The last valid index is <code>numbers.length - 1</code>.
                    </p>
                    <p class="hint-status"></p>
                    <button type="button" class="btn-reveal">Show hint</button>
                </div>
            </li>
        </ol>
    </div>
</body>
</html>
