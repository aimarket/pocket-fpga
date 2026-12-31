# Pocket FPGA bench

<img src="demo/cover.jpg" width="320" alt="The app on a phone: a Tang Nano 20K wired to a breadboard, all eight LEDs lit. An FPGA lab in your pocket.">

An FPGA lab for an Android phone. Write Verilog, wire LEDs, buttons and screens to an emulated Sipeed Tang Nano 20K, run it, look at its
waves, and build the board's real `.fs` file. **All of it on the phone, offline: the app has no network permission at all.**

| Wire it by touch | Run it | Change the code as it runs |
|:-:|:-:|:-:|
| <img src="demo/wire.gif" width="240" alt="A finger drags a wire from an LED's leg to a pin of the board"> | <img src="demo/run.gif" width="240" alt="The running light on eight LEDs; held buttons make it faster, then light them all"> | <img src="demo/code.gif" width="240" alt="A zero is deleted in the code and the lights run ten times faster"> |
| The magnifier finds the pin | Your own Verilog, simulated clock by clock | The bench follows by itself |
| **See every signal** | **Measure on a scope** | **Build the `.fs`** |
| <img src="demo/waves.gif" width="240" alt="The waves of the running design, zoomed in and dragged"> | <img src="demo/scope.gif" width="240" alt="An oscilloscope on the breadboard shows two breathing lights"> | <img src="demo/build.gif" width="240" alt="The build ends with the file ready and the design's size and speed"> |
| Down to a single clock tick | Two probes, on any pin | Yosys and nextpnr, in the app (sped up here) |
| **Add parts** | **Files and folders** | **Even Pong** |
| <img src="demo/part.gif" width="240" alt="An LED bar is picked from the list of parts and placed on the breadboard"> | <img src="demo/files.gif" width="240" alt="A folder is made and a file moved into it"> | <img src="demo/pong.gif" width="240" alt="Pong played with two buttons on a VGA screen"> |
| 18 kinds, from an LED to a VGA screen | In a drawer over the code | The design draws every pixel |

## The 2.0 beta: 47 boards

<img src="demo/boards.jpg" alt="The 47 boards as the app draws them, from the Tang Nano 20K to the DE2-115">

| Pick a board | Import a project | Logic chips |
|:-:|:-:|:-:|
| <img src="https://raw.githubusercontent.com/aimarket/pocket-fpga/v2.0.0-beta/demo/boards.gif" width="240" alt="The running light moves from a Tang Nano 20K to a Basys 3 and runs there"> | <img src="https://raw.githubusercontent.com/aimarket/pocket-fpga/v2.0.0-beta/demo/import.gif" width="240" alt="A zip is imported: its board and pins are found, and it runs"> | <img src="https://raw.githubusercontent.com/aimarket/pocket-fpga/v2.0.0-beta/demo/chips.gif" width="240" alt="A decade counter is found by name, wired to a clock and an LED bar, and runs"> |
| The project moves to it, pins and all | A zip from GitHub, with its board and pins | 201 of them, wired leg to leg |

With 37 kinds of parts, sensors and a motor among them, and export to [Silinx](https://github.com/pmnmalo/Silinx).
**[Get the beta](https://github.com/aimarket/pocket-fpga/releases/tag/v2.0.0-beta)**, or [see all it does](https://github.com/aimarket/pocket-fpga/tree/v2.0.0-beta#readme).
It takes 155 MB, not 26. It installs over this version and keeps the projects, but going back means uninstalling it, which deletes them.

## Get it

Download the APK of the [latest release](https://github.com/aimarket/pocket-fpga/releases/latest) on the phone, open it, and allow "install unknown
apps" when asked. It needs Android 10 or later, with Android System WebView 137 or later (2025; the Play Store keeps it up to date). A newer APK
installs over the old one and keeps the projects.

## What it does

- **Code**: checked as you type, with keys made for Verilog (or the phone's own: Menu, Keys). While a design runs, an edit
  that reads well restarts it. Test benches run too. Tap an open file's tab again to rename, share or delete it.
- **Bench**: drag from a red ring to a gold pin, or tap the ring. Tap a part to select it, then drag it. Pinch to zoom.
- **Oscilloscope** (a part, under Measuring): its two probes go on any pin's signal and only listen. Tap it while the design runs for its
  large screen: draw a finger across to measure a time, pinch to change the time base (tap the time for its own choice), and pick
  the edge it starts at. Probing signals near 27 MHz costs speed: the top line says so.
- **Waves**: every signal of the run; pinch down to one clock tick. Tap a selected bus's name to change its number format.
- **Build**: Yosys, nextpnr and Apicula make the `.fs`. Load it from a computer: `openFPGALoader -b tangnano20k design.fs`.

## What it does not do

- It does not program a board: the `.fs` is shared to a computer. **No `.fs` made by the app has been tried on a real board yet**
  ([it is first on the roadmap](ROADMAP.md)); if you try one, please say how it went.
- It knows one board, the Tang Nano 20K, without its HDMI and SDRAM, and Verilog only.
- Of Gowin's own blocks the bench runs the PLL (rPLL). Most memories and multipliers written as such can be built, not run; plain Verilog ones run.
- A design too large to run at 27 MHz runs in slow motion, and the top line says how fast.

What comes next is in [ROADMAP.md](ROADMAP.md).

## Building it

Needs Node 22, a JDK 17, Android's SDK (platform 35, build tools), and [Silinx](https://github.com/pmnmalo/Silinx) beside this folder: version 16.1.0,
the commit below.

    git clone https://github.com/aimarket/pocket-fpga
    git clone https://github.com/pmnmalo/Silinx && git -C Silinx checkout 813ab2c49
    cd pocket-fpga && npm install
    node build.mjs            # dist/web: the page, the workers, the tools trimmed to the boards' chips (--tools: the tools again)
    sh android/build.sh       # dist/pocket-fpga-bench.apk, signed

The signing key is made on the first build, in `~/.config/pocket-fpga`. Keep it: a phone refuses an update signed by another
key, and removing the app removes its projects.

A part, a board or a language is one file to add: [CONTRIBUTING.md](CONTRIBUTING.md) says how, and how to run the tests.

## Licence

Copyright 2026 aimarket. Free software under the [GNU Affero General Public License, version 3 only](LICENSE), with no warranty. What you design with it is yours,
and the ideas it gives you to start from are free to reuse with no conditions, not even credit ([0BSD](web/samples/LICENSE)).

It stands on [Silinx](https://github.com/pmnmalo/Silinx) by Pedro Maló (the simulation, the checks, the board's drawing),
[Yosys](https://github.com/YosysHQ/yosys), [nextpnr](https://github.com/YosysHQ/nextpnr), [Project Apicula](https://github.com/YosysHQ/apicula) and
[YoWASP](https://yowasp.org). Who made what is in [NOTICE.md](NOTICE.md), their terms and sources in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md),
and in the app under Menu, About. Not made by, nor tied to, any of them, Sipeed or Gowin.
