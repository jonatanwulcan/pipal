import threading
import time

import evdev
from evdev import InputDevice, ecodes

from pipal.core.config import BindingsStore
from pipal.core.registry import PluginRegistry
from pipal.plugins.facetime import FacetimePlugin
from pipal.plugins.plejd import PlejdPlugin
from pipal.plugins.spotify import SpotifyPlugin

ALL_LEDS = [ecodes.LED_NUML, ecodes.LED_CAPSL, ecodes.LED_SCROLLL]

PLUGIN_FACTORIES = [SpotifyPlugin, PlejdPlugin, FacetimePlugin]


def build_registry():
    registry = PluginRegistry()
    for factory in PLUGIN_FACTORIES:
        try:
            registry.register(factory())
        except Exception as e:
            print(f"Plugin {factory.__name__} disabled: {e}", flush=True)
    return registry


def key_names(code):
    names = ecodes.KEY.get(code)
    return [names] if isinstance(names, str) else list(names or [])


def set_leds(keyboard, state):
    for led in ALL_LEDS:
        keyboard.set_led(led, state)


def manage_leds(keyboard, registry, stop_event):
    idx = 0
    while not stop_event.is_set():
        if registry.is_busy:
            for led in ALL_LEDS:
                keyboard.set_led(led, 0)
            keyboard.set_led(ALL_LEDS[idx % 3], 1)
            idx += 1
        else:
            set_leds(keyboard, 0)
        time.sleep(0.2)


def find_keyboard():
    for path in evdev.list_devices():
        device = InputDevice(path)
        caps = device.capabilities()
        if ecodes.EV_KEY in caps:
            keys = caps[ecodes.EV_KEY]
            if ecodes.KEY_A in keys and ecodes.KEY_SPACE in keys:
                return device
    return None


def main():
    store = BindingsStore()
    store.load_and_watch()

    keyboard = find_keyboard()
    if not keyboard:
        print("No keyboard found", flush=True)
        return

    print(f"Found keyboard: {keyboard.name}", flush=True)
    keyboard.grab()

    registry = build_registry()
    registry.start()

    led_stop = threading.Event()
    led_thread = threading.Thread(target=manage_leds, args=(keyboard, registry, led_stop), daemon=True)
    led_thread.start()

    try:
        for event in keyboard.read_loop():
            if event.type != ecodes.EV_KEY or event.value != 1:
                continue

            bindings = store.bindings
            steps = next((bindings[n] for n in key_names(event.code) if n in bindings), None)
            for step in steps or []:
                registry.dispatch(step)
    finally:
        led_stop.set()
        led_thread.join(timeout=0.5)
        registry.stop()
        keyboard.ungrab()
        set_leds(keyboard, 0)

if __name__ == "__main__":
    main()
