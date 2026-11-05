<?php

use App\Models\User;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function (User $user, $id) {
    return (string) $user->id === (string) $id;
});

Broadcast::channel('merchant.{userId}', function (User $user, string $userId) {
    return $user->isAdmin() || (string) $user->id === (string) $userId;
});

Broadcast::channel('admin.events', function (User $user) {
    return $user->isAdmin();
});
