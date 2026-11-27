<?php

it('renders the task workspace', function () {
    $this->get('/')
        ->assertOk()
        ->assertSee('Soft for Skills')
        ->assertSee('id="editor"', false)
        ->assertSee('Run')
        ->assertSee('id="settings"', false)
        ->assertSee('id="hints"', false);
});
