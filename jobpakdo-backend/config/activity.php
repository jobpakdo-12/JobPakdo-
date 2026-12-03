<?php

return [
    'store' => env('ACTIVITY_STORE', 'sql'),
    'mongodb_uri' => env('MONGODB_URI', 'mongodb://127.0.0.1:27017'),
    'mongodb_database' => env('MONGODB_DATABASE', 'jobpakdo_activity_local'),
];
