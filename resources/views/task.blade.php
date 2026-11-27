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

console.log(sum([1, 2, 3])); // expected: 6
JS;
@endphp
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" data-bs-theme="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Fix the sum · {{ config('app.name') }}</title>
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
        <button type="button" class="btn-run">
            <i class="bi bi-play-fill" aria-hidden="true"></i>Run
        </button>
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
        </nav>

        <section class="pane pane-code" aria-label="Code">
            <div class="code-view" id="code-view">
                <header class="pane-header">
                    <span class="file-pill"><i class="bi bi-filetype-js" aria-hidden="true"></i>main.js</span>
                    <button type="button" class="btn-icon" title="Open in new tab" aria-label="Open code in new tab">
                        <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                    </button>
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
            <div class="output">
                <div class="output-empty">
                    <span class="output-empty-icon"><i class="bi bi-play-fill" aria-hidden="true"></i></span>
                    <p>Run your code to see its output here.</p>
                </div>
            </div>
        </section>
    </main>
</body>
</html>
