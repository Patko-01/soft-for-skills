import { EditorView, basicSetup } from 'codemirror';
import { keymap } from '@codemirror/view';
import { indentWithTab } from '@codemirror/commands';
import { javascript } from '@codemirror/lang-javascript';
import { HighlightStyle, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';

const highlight = HighlightStyle.define([
    { tag: [t.keyword, t.controlKeyword, t.definitionKeyword, t.moduleKeyword, t.operatorKeyword], color: '#c7a6ff' },
    { tag: [t.function(t.variableName), t.function(t.propertyName)], color: '#7cc7ff' },
    { tag: t.propertyName, color: '#a9dcff' },
    { tag: [t.string, t.special(t.string)], color: '#f3c98b' },
    { tag: [t.number, t.bool, t.null], color: '#ff9f85' },
    { tag: t.definition(t.variableName), color: '#f1f2f5' },
    { tag: t.variableName, color: '#dfe2e8' },
    { tag: [t.lineComment, t.blockComment], color: '#727887', fontStyle: 'italic' },
    { tag: [t.operator, t.punctuation, t.bracket], color: '#a3a7b1' },
]);

const accentMix = (percent) => `color-mix(in srgb, var(--accent) ${percent}%, transparent)`;

const theme = EditorView.theme({
    '&': { flex: '1', minHeight: '0', backgroundColor: 'transparent', color: 'var(--text)' },
    '&.cm-focused': { outline: 'none' }, // focus is shown by the glowing card border instead
    '.cm-scroller': { fontFamily: 'var(--font-mono)', fontSize: '14.5px', lineHeight: '1.75', paddingTop: '10px' },
    '.cm-content': { caretColor: 'var(--accent)' },
    '.cm-cursor, .cm-dropCursor': { borderLeft: '2px solid var(--accent)' },
    '.cm-gutters': { backgroundColor: 'transparent', border: 'none', color: 'var(--faint)', paddingLeft: '8px' },
    '.cm-lineNumbers .cm-gutterElement': { padding: '0 12px 0 10px' },
    '.cm-activeLine': { backgroundColor: 'rgb(255 255 255 / .035)' },
    '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--text)' },
    '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
        backgroundColor: accentMix(24),
    },
    '&.cm-focused .cm-matchingBracket': { backgroundColor: accentMix(18), outline: `1px solid ${accentMix(55)}` },
    '.cm-tooltip': { backgroundColor: 'var(--raised)', border: '1px solid var(--hairline)', borderRadius: '10px', overflow: 'hidden' },
    '.cm-tooltip-autocomplete > ul > li': { padding: '4px 10px' },
    '.cm-tooltip-autocomplete > ul > li[aria-selected]': { backgroundColor: accentMix(22), color: 'var(--text)' },
}, { dark: true });

const parent = document.getElementById('editor');

if (parent) {
    const doc = parent.textContent;
    const position = document.getElementById('cursor-position');
    parent.textContent = '';

    // Each keystroke briefly brightens the card's glow, then lets it settle back to the CSS focus ring.
    const pane = parent.closest('.pane');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const accent = pane ? getComputedStyle(pane).getPropertyValue('--accent').trim() : '';
    const glow = (ring, halo) => `0 0 0 4px color-mix(in srgb, ${accent} ${ring}%, transparent), `
        + `0 0 24px -4px color-mix(in srgb, ${accent} ${halo}%, transparent)`;
    let pulse;

    const pulseGlow = () => {
        if (!pane || reducedMotion.matches) return;
        pulse?.cancel();
        pulse = pane.animate([{ boxShadow: glow(13, 18) }, { boxShadow: glow(9, 0) }], { duration: 700, easing: 'ease-out' });
    };

    new EditorView({
        doc,
        parent,
        extensions: [
            basicSetup,
            keymap.of([indentWithTab]), // Esc then Tab still moves focus out of the editor
            indentUnit.of('    '),
            javascript(),
            syntaxHighlighting(highlight),
            theme,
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
}
