# Pocket FPGA bench

An Android app to try out Verilog ideas for the Sipeed Tang Nano 20K anywhere: write it, wire parts to the board on a
breadboard, run it, look at its waves, and build the board's `.fs`. Everything runs on the phone: the app has no network
permission at all. For personal use; made on the engines of [Silinx](https://github.com/pmnmalo/Silinx) (see NOTICE.md).

## On the phone

Android 10 or later, with Android System WebView 137 or later (2025; the Play Store keeps it up to date). Copy `dist/pocket-fpga-bench.apk` to the phone,
open it, and allow "install unknown apps" when asked. A newer APK installs over the old one and keeps the projects.

- **Code**: checked as you type, with keys made for Verilog (or the phone's own: Menu, Keys). While a design runs, an edit
  that reads well restarts it. Tap an open file's tab again to rename, share or delete it.
- **Bench**: drag from a red ring to a gold pin, or tap the ring. Tap a part to select it, then drag it. Pinch to zoom.
- **Oscilloscope** (a part, under Measuring): its two probes go on any pin's signal and only listen. Tap it while the design runs for its
  large screen: draw a finger across to measure a time, pinch to change the time base (tap the time for its own choice), and pick
  the edge it starts at. Probing signals near 27 MHz costs speed: the top line says so.
- **Waves**: every signal of the run; pinch down to one clock tick. Tap a selected bus's name to change its number format.
- **Build**: Yosys, nextpnr and Apicula make the `.fs`. Load it from a computer: `openFPGALoader -b tangnano20k design.fs`.

What it does not do: program a board, other boards, VHDL, HDMI and the SDRAM. Of Gowin's own blocks the
bench runs the PLL (rPLL); most memories and multipliers written as such can be built, not run (plain Verilog ones run). A design too large to run at 27 MHz runs in slow motion, and the top line says how fast.

## Building it

Needs Silinx's repository next to this one (`../Silinx`), Node 22, a JDK 17 and Android's SDK (platform 35, build tools).

    npm install
    node build.mjs            # dist/web: the page, the workers, the tools trimmed to the GW2A-18C (--tools: the tools again)
    sh android/build.sh       # dist/pocket-fpga-bench.apk, signed

The signing key is made on the first build, in `~/.config/pocket-fpga`. Keep it: a phone refuses an update signed by another
key, and removing the app removes its projects.

## Tests

    node --test tests/engine.test.mjs tests/samples.test.mjs      # the engine and every sample, with the real Yosys
    node tests/examples.mjs                                       # Silinx's own Verilog examples
    python3 -m http.server --bind 127.0.0.1 8791 -d dist/web &    # the app by touch, in a phone-sized Chromium (Playwright)
    for t in bench parts code waves files looks scope slow; do python3 tests/ui/t_$t.py; done

`tests/ui/apk.py 8792` serves the pages inside the APK as the app does (then `URL=http://127.0.0.1:8792/index.html`).

## Where things are

- `engine/`: the design compiled (`compile.js`), run on its bench (`runner.js`), the parts that listen (`devices.js`), the oscilloscope (`scope.js`), the
  board's pins (`board.js`), test benches (`testbench.js`), and the two workers (`worker.js`, `tools.js`).
- `web/`: the screens (`bench.js`, `code.js`, `waves.js`, `make.js`), the parts' drawings (`parts.js`), the oscilloscope's screen (`scope.js`), the rest (`main.js`).
- `android/`: one activity with a WebView, a provider for shared files, and a build script without Gradle.
- `DESIGN.md`: what it is for, and what was decided.
