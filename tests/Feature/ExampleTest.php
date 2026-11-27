<?php

it('renders the task workspace', function () {
    $this->get('/')
        ->assertOk()
        ->assertSee('Soft for Skills')
        ->assertSee('id="editor"', false)
        ->assertSee('Run')
        ->assertSee('id="settings"', false)
        ->assertSee('id="hints"', false)
        ->assertSee('id="reset-confirm"', false)
        ->assertSee('data-tests="{&quot;function&quot;:&quot;sum&quot;', false);
});
