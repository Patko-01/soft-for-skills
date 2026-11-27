// Settings panel. Reading, saving and applying settings is window.sfsSettings from the inline script in
// task.blade.php; this file wires the form to it and tells the editor about changes via the 'sfs:settings' event.
const panel = document.getElementById('settings');
const store = window.sfsSettings;

if (panel && store) {
    const fields = panel.querySelector('form').elements;
    let settings = store.read();

    fields.theme.value = settings.theme;
    fields.fontSize.value = settings.fontSize;
    fields.effects.checked = settings.effects;
    fields.motion.checked = settings.motion;
    fields.wrap.checked = settings.wrap;

    const update = () => {
        store.apply(settings);
        document.dispatchEvent(new CustomEvent('sfs:settings', { detail: settings }));
    };

    panel.addEventListener('change', (event) => {
        settings = {
            theme: fields.theme.value,
            fontSize: fields.fontSize.value,
            effects: fields.effects.checked,
            motion: fields.motion.checked,
            wrap: fields.wrap.checked,
        };
        store.save(settings);

        // Changing the theme cross-fades the whole page instead of flipping instantly.
        const fade = event.target.name === 'theme' && settings.motion && document.startViewTransition
            && !matchMedia('(prefers-reduced-motion: reduce)').matches;
        fade ? document.startViewTransition(update) : update();
    });

    panel.addEventListener('submit', (event) => event.preventDefault());
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => settings.theme === 'system' && update());

    // Anchor the panel to its button: to the right on wide screens, below it on narrow ones.
    const button = document.querySelector('[popovertarget="settings"]');
    panel.addEventListener('beforetoggle', (event) => {
        if (event.newState !== 'open') return;
        const rect = button.getBoundingClientRect();
        const wide = matchMedia('(min-width: 992px)').matches;
        Object.assign(panel.style, wide
            ? { left: `${rect.right + 12}px`, bottom: `${innerHeight - rect.bottom}px`, right: '', top: '' }
            : { right: '16px', top: `${rect.bottom + 8}px`, left: '', bottom: '' });
    });
}
