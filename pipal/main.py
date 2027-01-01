import threading
import time

import evdev
from evdev import InputDevice, ecodes

from pipal.core.config import BindingsStore
from pipal.actions.facetime import FacetimeActions
from pipal.actions.plejd import PlejdActions
from pipal.actions.spotify import SpotifyActions
from pipal.core.registry import Registry
from pipal.tools.facetime import FacetimeTool
from pipal.tools.plejd import PlejdTool
from pipal.tools.spotify import SpotifyTool

ALL_LEDS = [ecodes.LED_NUML, ecodes.LED_CAPSL, ecodes.LED_SCROLLL]

TOOL_FACTORIES = {
    "spotify": SpotifyTool,
    "plejd": PlejdTool,
    "facetime": FacetimeTool,
}

ACTION_FACTORIES = [
    lambda t: SpotifyActions(t["spotify"]),
    lambda t: PlejdActions(t["plejd"]),
    lambda t: FacetimeActions(t["facetime"], t["plejd"], t["spotify"]),
]


def build_registry():
    tools = {}
    for name, factory in TOOL_FACTORIES.items():
        try:
            tools[name] = factory()
        except Exception as e:
            print(f"Tool {name} disabled: {e}", flush=True)

    action_plugins = []
    for factory in ACTION_FACTORIES:
        try:
            action_plugins.append(factory(tools))
        except KeyError as e:
            print(f"Action plugin skipped, missing tool {e}", flush=True)
    return Registry(list(tools.values()), action_plugins)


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
            binding = next((bindings[n] for n in key_names(event.code) if n in bindings), None)
            if binding:
                registry.dispatch(binding)
    finally:
        led_stop.set()
        led_thread.join(timeout=0.5)
        registry.stop()
        keyboard.ungrab()
        set_leds(keyboard, 0)

if __name__ == "__main__":
    main()
