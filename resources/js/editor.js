import { EditorView, basicSetup } from 'codemirror';
import { keymap } from '@codemirror/view';
import { Compartment } from '@codemirror/state';
import { indentWithTab } from '@codemirror/commands';
import { acceptCompletion } from '@codemirror/autocomplete';
import { javascript } from '@codemirror/lang-javascript';
import { HighlightStyle, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';

// Colors are CSS variables so they follow the light/dark theme (defined in app.css).
const highlight = HighlightStyle.define([
    { tag: [t.keyword, t.controlKeyword, t.definitionKeyword, t.moduleKeyword, t.operatorKeyword], color: 'var(--syntax-keyword)' },
    { tag: [t.function(t.variableName), t.function(t.propertyName)], color: 'var(--syntax-function)' },
    { tag: t.propertyName, color: 'var(--syntax-property)' },
    { tag: [t.string, t.special(t.string)], color: 'var(--syntax-string)' },
    { tag: [t.number, t.bool, t.null], color: 'var(--syntax-number)' },
    { tag: t.definition(t.variableName), color: 'var(--syntax-definition)' },
    { tag: t.variableName, color: 'var(--syntax-variable)' },
    { tag: [t.lineComment, t.blockComment], color: 'var(--syntax-comment)', fontStyle: 'italic' },
    { tag: [t.operator, t.punctuation, t.bracket], color: 'var(--syntax-punctuation)' },
]);

const accentMix = (percent) => `color-mix(in srgb, var(--accent) ${percent}%, transparent)`;

const theme = EditorView.theme({
    '&': { flex: '1', minHeight: '0', backgroundColor: 'transparent', color: 'var(--text)' },
    '&.cm-focused': { outline: 'none' }, // focus is shown by the glowing card border instead
    '.cm-scroller': { fontFamily: 'var(--font-mono)', fontSize: 'var(--editor-font-size)', lineHeight: '1.75', paddingTop: '10px' },
    '.cm-content': { caretColor: 'var(--accent)' },
    '.cm-cursor, .cm-dropCursor': { borderLeft: '2px solid var(--accent)' },
    '.cm-gutters': { backgroundColor: 'transparent', border: 'none', color: 'var(--faint)', paddingLeft: '8px' },
    '.cm-lineNumbers .cm-gutterElement': { padding: '0 12px 0 10px' },
    '.cm-activeLine': { backgroundColor: 'var(--active-line)' },
    '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--text)' },
    '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
        backgroundColor: accentMix(24),
    },
    '&.cm-focused .cm-matchingBracket': { backgroundColor: accentMix(18), outline: `1px solid ${accentMix(55)}` },
    '.cm-tooltip': { backgroundColor: 'var(--raised)', border: '1px solid var(--hairline)', borderRadius: '10px', overflow: 'hidden' },
    '.cm-tooltip-autocomplete > ul > li': { padding: '4px 10px' },
    '.cm-tooltip-autocomplete > ul > li[aria-selected]': { backgroundColor: accentMix(22), color: 'var(--text)' },
});

const parent = document.getElementById('editor');

if (parent) {
    const doc = parent.textContent;
    const position = document.getElementById('cursor-position');
    const root = document.documentElement;
    parent.textContent = '';

    // Each keystroke briefly brightens the card's glow, then lets it settle back to the CSS focus ring.
    const pane = parent.closest('.pane');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let pulse;

    const pulseGlow = () => {
        if (!pane || reducedMotion.matches || root.dataset.effects === 'off' || root.dataset.motion === 'off') return;
        const accent = getComputedStyle(pane).getPropertyValue('--accent').trim();
        const glow = (ring, halo) => `0 0 0 4px color-mix(in srgb, ${accent} ${ring}%, transparent), `
            + `0 0 24px -4px color-mix(in srgb, ${accent} ${halo}%, transparent)`;
        pulse?.cancel();
        pulse = pane.animate([{ boxShadow: glow(13, 18) }, { boxShadow: glow(9, 0) }], { duration: 700, easing: 'ease-out' });
    };

    // Settings that need the editor reconfigured (the rest is plain CSS).
    const wrapping = new Compartment();
    const darkMode = new Compartment();
    const wrapLines = (on) => (on ? EditorView.lineWrapping : []);
    const isDark = () => EditorView.darkTheme.of(root.dataset.bsTheme === 'dark');

    const view = new EditorView({
        doc,
        parent,
        extensions: [
            basicSetup,
            // Tab accepts an open suggestion, otherwise indents. Esc then Tab still moves focus out of the editor.
            keymap.of([{ key: 'Tab', run: acceptCompletion }, indentWithTab]),
            indentUnit.of('    '),
            javascript(),
            syntaxHighlighting(highlight),
            theme,
            wrapping.of(wrapLines(window.sfsSettings?.read().wrap)),
            darkMode.of(isDark()),
            EditorView.contentAttributes.of({ 'aria-label': 'Code editor' }),
            EditorView.updateListener.of((update) => {
                if (update.docChanged) pulseGlow();
                if (!position || !update.selectionSet) return;
                const head = update.state.selection.main.head;
                const line = update.state.doc.lineAt(head);
                position.textContent = `Ln ${line.number}, Col ${head - line.from + 1}`;
            }),
        ],
    });

    document.addEventListener('sfs:settings', (event) => {
        view.dispatch({ effects: [wrapping.reconfigure(wrapLines(event.detail.wrap)), darkMode.reconfigure(isDark())] });
        view.requestMeasure(); // the code text size may have changed
    });
}
