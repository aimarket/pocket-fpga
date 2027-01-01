# Working on it

Bugs, ideas and pull requests are welcome; [ROADMAP.md](ROADMAP.md) says what is wanted. What you contribute comes under the app's licence, AGPL-3.0-only.
Building it is in the [README](README.md#building-it). Silinx's repository is only read from here, never changed. When a package's version changes,
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) has to say what it holds and where its source is: the build stops until it does.

## Files and folders

The folder button left of the file tabs slides the project's tree over the code: tap a folder to fold it, a file to open it, the dots for new, rename,
move, share and delete. A file's name carries its folders (`rtl/adder.v`), in the saved project too; an empty folder is in the project's `dirs`.
Folders are for the reader: every file of the project is read, whatever its folder, and modules find each other by name. Only an `include`
says a path, and it is found by its name alone, from the project's top, or from the file it stands in.

## Adding to it

Each part, board and language is one file, and one line in the `index.js` beside it. The top of that `index.js` lists all such a file may say;
the engine and the screens name none of them (`tests/plug.test.mjs` fails if one does). The quickest start is a copy of the nearest one.

- **A part**: `parts/<name>.js` (a light: `led.js`; something pressed: `button.js`; a chip with a protocol: `lcd.js`, on Silinx's own model;
  a sensor with a slider: `sonar.js`).
  A part with a large screen of its own, as a logic analyser would have, also gets a module as `web/scope.js`, a line in `web/panels.js` and
  its place in `web/index.html`.
- **A part that answers the design**, as a chip or a sensor does: its behaviour in Verilog, `circuits/<name>.v`, one module, its legs the module's ports, and
  `circuit: () => '<name>'` in its file. `node circuits/make.mjs` puts it in `circuits/netlists.json`, which the bench joins to the design, so that it
  answers within the same clock tick. Ports of its own: `_clk` and `_hz`, the board's clock and its rate; `_ctl`, what the part's `ctl()` gives, from its
  sliders (`dial`); `s_…`, what its `paint()` is given to draw. A leg in `volts` carries a voltage, 12 bits, 4095 the supply.
  Its test goes in `tests/sensors.test.mjs`, beside Silinx's own model of the part where it has one.
- **A logic chip**: Silinx's, all of them, by `node circuits/make.mjs` too (`circuits/chips.mjs`).
- **A board Silinx knows** is in `boards/more.json` already, by `node boards/make.mjs`; run it again when Silinx has more.
- **Another board**: `boards/<name>.js`, copied from `tangnano20k.js`, its picture, `boards/<name>.svg`, and a line in `boards/index.js`. The next build packs
  its chip's database.
- **Another family of chips**: a record in `boards/families.js`, its place and route in `engine/tools.js` (Silinx has the wrappers, `nextpnr-*-io.js`) and its
  npm package in `boards/packs.mjs`. This one is real work, not a copy. With `no` in place of those, its boards only run on the bench.
- **A language**: `languages/<name>.js`, copied from `verilog.js`. It has to be one Silinx's front end reads: Verilog, SystemVerilog, VHDL.
- **An example project**: its code in `web/samples/`, its bench in `web/samples.js`. Only code of your own: these are free to reuse with no conditions (0BSD).

`tests/extend/` holds one of each (a joystick, a board, VHDL), not in the app: `tests/extend.mjs` makes a copy of the app with them.
Names a project keeps (`led`, `tangnano20k`) are never changed: saved projects are read by them.

## The demo video and the clips

    python3 demo/record.py short      # dist/demo-short.mp4, 29 s, to show people; without short: dist/demo.mp4, 77 s
    python3 demo/record.py clips      # demo/*.gif, those of the README (clips wire run: only those two)
    python3 demo/boards.py            # demo/boards.jpg, the picture of all the boards

The app in `dist/web`, driven by touch in Chromium; needs ffmpeg. What each shows is `short()`, `full()` and `clips()` there. The first
frame is what most places show as the thumbnail, so it is made as one (`.hero` in `demo/stage.html`); it is also saved beside the video, `…-cover.png`.

## Tests

    node --test tests/*.test.mjs                                  # the engine, the parts, the chips, the boards and every sample, with the real Yosys
    node tests/examples.mjs                                       # Silinx's own Verilog examples
    python3 -m http.server --bind 127.0.0.1 8791 -d dist/web &    # the app by touch, in a phone-sized Chromium (Playwright)
    for t in projects import bench parts code waves files looks scope tree chips boards sensors slow; do python3 tests/ui/t_$t.py; done

    node tests/extend.mjs /tmp/x && python3 -m http.server --bind 127.0.0.1 8794 -d /tmp/x/app/dist/web &      # with one more of each
    URL=http://127.0.0.1:8794/index.html python3 tests/ui/t_extend.py

`tests/ui/apk.py 8792` serves the pages inside the APK as the app does (then `URL=http://127.0.0.1:8792/index.html`).

## Where things are

- `parts/`, `boards/`, `languages/`: all that is known of each; what the parts share is `parts/kit.js`, what the boards of a family of chips share `boards/families.js`.
- `circuits/`: the parts that are circuits themselves, in Verilog, and their netlists.
- `engine/`: the design compiled (`compile.js`), the parts' circuits joined to it (`graft.js`), run on its bench (`runner.js`), what listens to the board's own pins (`devices.js`), the oscilloscope (`scope.js`),
  test benches (`testbench.js`), and the two workers (`worker.js`, `tools.js`).
- `web/`: the screens (`bench.js`, `code.js`, `waves.js`, `make.js`), the files' tree (`tree.js`, its rules in `paths.js`), the parts put on the page (`parts.js`), the large screens (`panels.js`, `scope.js`, `monitor.js`, `keys.js`), projects from outside (`import.js` sorts them, `bring.js` asks and says) and for Silinx (`export.js`), the rest (`main.js`).
- `android/`: one activity with a WebView, a provider for shared files, and a build script without Gradle.
- `DESIGN.md`: what it is for, and what was decided.
