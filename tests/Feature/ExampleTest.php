<?php

it('renders the home page', function () {
    $this->get('/')->assertOk()->assertSee('Soft for Skills');
});
