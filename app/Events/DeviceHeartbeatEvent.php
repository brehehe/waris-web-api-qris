<?php

namespace App\Events;

use App\Models\ListenerDevice;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class DeviceHeartbeatEvent implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public ListenerDevice $device
    ) {}

    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('merchant.'.$this->device->user_id),
        ];
    }

    public function broadcastAs(): string
    {
        return 'device.heartbeat';
    }

    public function broadcastWith(): array
    {
        return [
            'id' => $this->device->id,
            'device_name' => $this->device->device_name,
            'is_online' => $this->device->is_online,
            'battery_level' => $this->device->battery_level,
            'is_charging' => $this->device->is_charging,
            'network_type' => $this->device->network_type,
            'signal_dbm' => $this->device->signal_dbm,
            'ping_ms' => $this->device->ping_ms,
            'last_heartbeat_at' => $this->device->last_heartbeat_at?->toIso8601String(),
        ];
    }
}
