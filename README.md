# Pocket FPGA bench

<img src="demo/cover.jpg" width="320" alt="The app on a phone: a Tang Nano 20K wired to a breadboard, all eight LEDs lit. An FPGA lab in your pocket.">

An FPGA lab for an Android phone. Write Verilog, wire LEDs, sensors, logic chips and screens to an emulated board, a Sipeed Tang Nano 20K or one
of 46 more, run it, look at its waves, and build the board's real file. **All of it on the phone, offline: the app has no network permission at all.**

| [**Download the 2.0 beta**](https://github.com/aimarket/pocket-fpga/releases/tag/v2.0.0-beta) | [Download the stable version](https://github.com/aimarket/pocket-fpga/releases/latest) |
|---|---|
| All that this page shows: 47 boards, 37 kinds of parts, 201 logic chips. 155 MB | The small one: the Tang Nano 20K only, 18 kinds of parts. 26 MB |

### On the bench

| Wire it by touch | Run it | Add parts |
|:-:|:-:|:-:|
| <img src="demo/wire.gif" width="240" alt="A finger drags a wire from an LED's leg to a pin of the board"> | <img src="demo/run.gif" width="240" alt="The running light on eight LEDs; held buttons make it faster, then light them all"> | <img src="demo/part.gif" width="240" alt="An LED bar is picked from the list of parts and placed on the breadboard"> |
| The magnifier finds the pin | Your own Verilog, simulated clock by clock | 37 kinds, from an LED to an SD card |
| **Logic chips** | **Sensors** | **Things that move** |
| <img src="demo/chips.gif" width="240" alt="A decade counter is found by name, wired to a clock and an LED bar, and runs"> | <img src="demo/sensor.gif" width="240" alt="A finger moves the distance on a slider and the digits follow"> | <img src="demo/motor.gif" width="240" alt="A stepper motor turns while a button is held, and back with another"> |
| 201 of them, wired leg to leg | A slider sets what they sense, as it runs | A stepper motor here, a servo too |
| **A keyboard** | **A serial terminal** | **Even Pong** |
| <img src="demo/keyboard.gif" width="240" alt="Keys are pressed on a PS/2 keyboard and their codes show on the digits"> | <img src="demo/serial.gif" width="240" alt="The words hello, park are sent and come back in capitals"> | <img src="demo/pong.gif" width="240" alt="Pong played with two buttons on a VGA screen"> |
| PS/2, with the codes a real one sends | The design's own UART, at its own speed | The design draws every pixel |

### In the code

| Change it as it runs | Mistakes, found as you type | Files and folders |
|:-:|:-:|:-:|
| <img src="demo/code.gif" width="240" alt="A zero is typed in the code and the lights run ten times faster"> | <img src="demo/fix.gif" width="240" alt="The line without its semicolon is marked, and one tap adds it"> | <img src="demo/files.gif" width="240" alt="A folder is made and a file moved into it"> |
| The bench follows by itself | The small ones, one tap to fix | In a drawer over the code |

### What the design does

| See every signal | Measure on a scope | Test benches |
|:-:|:-:|:-:|
| <img src="demo/waves.gif" width="240" alt="The waves of the running design, zoomed in and dragged"> | <img src="demo/scope.gif" width="240" alt="An oscilloscope on the breadboard shows two breathing lights"> | <img src="demo/test.gif" width="240" alt="A test bench runs, says all is right, and shows its waves"> |
| Down to a single clock tick | Two probes, on any pin | What it prints, then its waves |

### Boards and projects

| Pick a board | Import a project | Export it |
|:-:|:-:|:-:|
| <img src="demo/boards.gif" width="240" alt="The running light moves from a Tang Nano 20K to a Basys 3 and runs there"> | <img src="demo/import.gif" width="240" alt="A zip is imported: its board and pins are found, and it runs"> | <img src="demo/export.gif" width="240" alt="The project is made into a zip for Silinx"> |
| The project moves to it, pins and all | A zip from GitHub, with its board and pins | To go on in Silinx, on a computer |
| **Plan the pins** | **Build the board's file** | **Light or dark** |
| <img src="demo/pins.gif" width="240" alt="A signal of the list of pins is given another pin"> | <img src="demo/build.gif" width="240" alt="The build ends with the file ready and the design's size and speed"> | <img src="demo/dark.gif" width="240" alt="The app's menu changes its colours to dark ones"> |
| Every signal and its pin, in a list | Yosys and nextpnr, in the app (sped up here) | As the phone, or as you like |

## Get it

Download the APK of the [beta](https://github.com/aimarket/pocket-fpga/releases/tag/v2.0.0-beta) or of the [stable version](https://github.com/aimarket/pocket-fpga/releases/latest) on the phone, open it, and allow
"install unknown apps" when asked. It needs Android 10 or later, with Android System WebView 137 or later (2025; the Play Store keeps it up to date). A newer APK
installs over the old one and keeps the projects, the beta over the stable one too. Going back to the stable one means removing the app, which
deletes them.

## What it does

- **Code**: checked as you type, with keys made for Verilog (or the phone's own: Menu, Keys). While a design runs, an edit
  that reads well restarts it. Test benches run too. Tap an open file's tab again to rename, share or delete it.
- **Bench**: drag from a red ring to a gold pin, to another part's leg or to a rail, or tap the ring. Tap a part to select it, then drag it.
  Pinch to zoom. What a sensor senses, a knob's voltage or a clock's rate is a slider, moved while the design runs.
- **Oscilloscope** (a part, under Measuring): its two probes go on any pin's signal and only listen. Tap it while the design runs for its
  large screen: draw a finger across to measure a time, pinch to change the time base (tap the time for its own choice), and pick
  the edge it starts at. A wire that carries a voltage is shown in volts. Probing signals near 27 MHz costs speed: the top line says so.
- **Waves**: every signal of the run; pinch down to one clock tick. Tap a selected bus's name to change its number format.
- **Build file**: Yosys, nextpnr and what is known of each chip's bits make the board's file. Load it from a computer, as the app says for each
  board: `openFPGALoader -b tangnano20k design.fs`.
- **Projects and boards**: tap the project's name, top left. There are the board it is on, to change it, your projects, and example projects to start
  from. Pick another board and choose: the open project moves to it (Undo, on the bench, takes that back), or something new starts on it.
- **Import** (there too): a project found online as the zip GitHub makes, Verilog files, or a project shared from this app. It keeps the folders, finds
  the board and takes the pins from the maker's pin file (`.cst`, `.pcf`, `.lpf`, `.xdc`, `.ucf`, `.qsf`, `.ccf`, `.pdc`), and says what it left out. A zip of many
  examples asks which one. Files that fill a memory (`$readmemh`) come along and work. On the phone, "Open with" and "Share" offer the app for such files.
- **Export** (Menu): a zip that [Silinx](https://github.com/pmnmalo/Silinx), on its website or on a computer, opens with its Import Project: the code, the
  board and its pins.
- **The boards**: each with its own LEDs, buttons, switches, displays, VGA and keyboard sockets, and its headers' pins.

## The boards

<img src="demo/boards.jpg" alt="The 47 boards as the app draws them, from the Tang Nano 20K to the DE2-115">

| Chip | Run on the bench, and their file built on the phone |
|---|---|
| Gowin | Tang Nano 20K, 9K, 4K and 1K, Tang Primer 20K and 25K |
| Lattice iCE40 | iCEBreaker, iCEstick, UPduino v3 |
| Lattice ECP5 | ULX3S, OrangeCrab, Colorlight i5 |
| Lattice MachXO2, MachXO3 | STEP-MXO2, MachXO3LF Starter Kit |
| Lattice CrossLink-NX, Certus-NX | their evaluation boards |
| Xilinx Spartan-3E | Basys2, Nexys2, Spartan-3E Starter Kit |
| Xilinx 7 series and Zynq | Basys 3, Nexys A7, Arty A7, Cmod A7, Arty S7, Boolean Board, Urbana, Zybo Z7, Arty Z7, PYNQ-Z1 and Z2, Cora Z7. These take the longest to build |

Only run on the bench, as their files need a computer (their makers' own programs, or more memory than a phone has); the app shares the code and the list
of pins for it, and says so ("Runs here, can't build its file"): Nexys3, Atlys, Mimas V2, EDGE Spartan 6, Cmod S6, Spartan-3A Starter Kit, Elbert V2, Spartan-3 Starter Board, Papilio One, GateMate
Evaluation Board, DE10-Lite, DE0-CV, DE1-SoC, DE10-Nano, DE0-Nano, DE2-115.

## The parts

LEDs (one, RGB, a bar, a strip, a matrix); buttons, switches, a keypad, a PS/2 keyboard, a knob, a potentiometer; digits, a text display, an OLED, a VGA
monitor; a buzzer, a servo, a stepper motor; thermometers (LM75, DHT11, DHT22, a thermistor), distance (HC-SR04), motion and light sensors; an
ADC, a DAC, a comparator, an RC filter, a function generator, a clock source; an SD card; a logic probe, a voltmeter and an oscilloscope. And 201 logic
chips of the 74 and 4000 series, from a 7400 to FIFOs.

## What it does not do

- It does not program a board: its file is shared to a computer. **No file made by the app has been tried on a real board yet**, of any kind
  ([it is first on the roadmap](ROADMAP.md)); if you try one, please say how it went.
- It knows Verilog only (VHDL files of an imported project are left out, and named), and of the boards not their HDMI, SDRAM, audio or network chips.
- Of Gowin's own blocks the bench runs the PLL (rPLL). Most memories and multipliers written as such can be built, not run; plain Verilog ones run.
- A design too large to run at the board's clock runs in slow motion, and the top line says how fast. The faster the board's
  clock, the sooner: on a workstation the breathing lights run at 92 % of their speed on a Basys 3 (100 MHz) and 71 % on a Zybo Z7 (125 MHz), and a
  phone is slower. A slower clock made in the design does not help: the bench runs every tick of the board's.
- Left out: chips that join wires either way (4016, 4051, 4066 and the like), loose resistors and capacitors, and boards with a processor (Arduino,
  Pico, ESP32). [Silinx](https://github.com/pmnmalo/Silinx) has them.
- The app takes about 155 MB, most of it what is known of the chips.

What comes next is in [ROADMAP.md](ROADMAP.md).

## Building it

Needs Node 22, a JDK 17, Android's SDK (platform 35, build tools), and [Silinx](https://github.com/pmnmalo/Silinx) beside this folder: version 16.1.0,
the commit below.

    git clone https://github.com/aimarket/pocket-fpga
    git clone https://github.com/pmnmalo/Silinx && git -C Silinx checkout 813ab2c49
    cd pocket-fpga && npm install
    node build.mjs            # dist/web: the page, the workers, the tools with the boards' chips (--tools: the tools again)
    sh android/build.sh       # dist/pocket-fpga-bench.apk, signed

The signing key is made on the first build, in `~/.config/pocket-fpga`. Keep it: a phone refuses an update signed by another
key, and removing the app removes its projects.

A part, a board or a language is one file to add: [CONTRIBUTING.md](CONTRIBUTING.md) says how, and how to run the tests.

## Licence

Copyright 2026 aimarket. Free software under the [GNU Affero General Public License, version 3 only](LICENSE), with no warranty. What you design with it is yours,
and its example projects are free to reuse with no conditions, not even credit ([0BSD](web/samples/LICENSE)).

It stands on [Silinx](https://github.com/pmnmalo/Silinx) by Pedro Maló (the simulation, the checks, the chips' models, the boards and
their drawings), [Yosys](https://github.com/YosysHQ/yosys), [nextpnr](https://github.com/YosysHQ/nextpnr), [Project Apicula](https://github.com/YosysHQ/apicula),
[IceStorm](https://github.com/YosysHQ/icestorm), [Trellis](https://github.com/YosysHQ/prjtrellis), [Oxide](https://github.com/gatecat/prjoxide),
[X-Ray](https://github.com/f4pga/prjxray) and [YoWASP](https://yowasp.org). Who made what is in [NOTICE.md](NOTICE.md), their terms and sources in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md),
and in the app under Menu, About. Not made by, nor tied to, any of them, nor the makers of the boards and chips.
