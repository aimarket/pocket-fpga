# Pocket FPGA bench: design

An offline Android app for trying Verilog ideas on an FPGA board (first the Tang Nano 20K) away from a desk ("at the park"):
write Verilog, wire parts on a bench, run it, look at the waves, build the `.fs`.

**Why:** the smoothest possible phone UI for a program as complex as Silinx. The whole playground, on a phone.

## Goals
- Works with no network at all, from the first launch.
- Upright, one-handed, touch first. Wiring by dragging (magnifier, snapping) or by picking a signal by name.
- The run is the real design: the user's Verilog, compiled and simulated at the board's 27 MHz where the phone can.
- A real `.fs` for the GW2AR-18C out of the phone.

## Not goals
- Programming a board from the phone; Silinx's drawing editors, processors and Systems.
- Any change to the Silinx repository (it is read only here; its engines are bundled from it).

## Approaches
- A. Wrap Silinx's own screens in an app: least work, but desktop screens on a phone.
- **B. New phone screens on Silinx's engines, in a WebView APK (chosen by the user, with the whole playground).**
- C. Fully native UI: the engines are JavaScript and WebAssembly anyway, so twice the work for the same tools.

## How it is built
- `web/`: the page (no framework). `engine/`: three workers bundled by esbuild from `../Silinx`:
  `sim` (compile and run, the parts, the recorder), `check` (diagnostics while typing), `tools` (Yosys; nextpnr).
- `android/`: one Java Activity with a WebView that serves the assets on an https origin of its own. No Gradle, no
  androidx: aapt2, javac, d8, apksigner.
- Run: Yosys reads the design (about 0.1 s warm), Silinx's compiled engine turns it into JavaScript (150 MHz on the
  workstation). Too slow for real time: the app says the speed it reaches, it never pretends.
- Parts are read from their pins' changes, cycle by cycle. Waves: every change recorded within a budget; zoomed in,
  the window is replayed exactly from a snapshot.
- Projects live on the phone; a project can be shared as a file and opened again.

## Room to grow (30 December 2026)
Asked: no more parts for now, but a structure that takes more parts, boards, languages and the rest of what Silinx has.
- **Chosen: plain files.** Each part, board and language is an object in a file of its own, listed in an `index.js`; the engine and the screens loop
  over the lists. Drawing, touch and simulation of a part sit together in its file.
- Not chosen: plugins loaded while the app runs (the app is one offline package: nothing to load from), and Silinx's own 353 part descriptions read as
  they are (made for a mouse and a wide screen: each part here is drawn for a thumb). Its chip models are used (`core/circuit-*.js`).
- Kept as it was: every saved project, the pins given, the look, the speed.

## Files and folders (30 December 2026)
Asked: "i would like the file and folders", in the code tab, behind a button left of the first tab, sliding in from the left. No screen of its own.
- **Chosen: the path in the file's name**, as Silinx has it. Projects saved before open as they are, and the engine needed no change.
- Not chosen: a separate tree of folders beside the files (two things to keep in step), and dragging files about (easy to do by mistake with a thumb:
  the dots have Move).

## More boards and parts (30 December 2026)
Asked: all of Silinx's boards and parts that make sense on a phone, none too heavy for one.
- **Boards: Silinx's own data, taken out by a script** (`boards/make.mjs`), not 46 files by hand: its pins, places and drawings stay right as Silinx's are.
- **Built on the phone only where it can be.** Tried here first: the Spartan-6 needs over one gigabyte of memory and the GateMate over two; Intel's chips and
  the older Spartans need their maker's programs. Those boards
  run on the bench, and their code and pins are shared for a computer. Said on the Build screen, not found out there.
- **Parts that answer are circuits in the design's netlist** (`circuits/`, `engine/graft.js`). Not chosen: models in JavaScript beside the design, as the displays
  are: a chip has to answer within a clock tick, and a call for each change of a wire is far too slow at 27 MHz. The models are Silinx's, or are tested against them.
- **A voltage is 12 bits on a wire.** Not chosen: Silinx's solver of analog circuits (resistors and capacitors in any shape): the few that matter
  beside an FPGA (an RC filter, a comparator, an ADC, a DAC) are parts here.
- Left out: chips that join two wires either way (a netlist has a direction), boards with a processor (another app), and what the bench would only draw.

## The board, under the project's name (31 December 2026)
Asked: a change of board was hidden in the menu; put it in the drop-down at the top left, and make plain there what is one's own and what is an example.
- **Chosen: one sheet, in that order**: the board with its picture and Change, My projects (each says its board), Example projects. The board's name is also
  under the project's in the top line. It left the menu: one place.
- **The board is the open project's**, and what is started next is on it. A change moves the open project, said where one picks; as wires can go
  with it (a board with fewer pins), Undo takes it back whole.

## Projects in and out (31 December 2026)

Asked: import a project found online with the button there is; an export someone can go on with on Silinx's website; and ask when a board is picked.

- One button, Import, for all: a zip, loose files, a project of this app. What it is, it finds out; only what it cannot tell is asked (which design of
  several, which board), and a sheet at the end says what came in, whose pins it has, and what is missing or left out. `web/import.js` decides and
  knows nothing of the page; it is tested on every board's own pin file.
- The board: named in the pin file's name, the paths or the README, or told by the clock's pin. Sure only when well ahead of the next one, else asked.
- The pins of the file are kept with the project (`given`) for signals the code gets later, until it moves to another board.
- A file that a memory is filled from has no meaning to the tools here, which open no files: `fill` in `languages/verilog.js` writes its words into the
  code, on the same line, when it is run or built. The code one sees stays as it was.
- A module the chosen design uses and only one other folder has comes along; if two have it, it is said to be missing.
- A pin file or a memory's file alone joins the open project.
- Export is Silinx's own kind of project, in its first version, which every Silinx reads; checked on its website with 16.1.0. The breadboard's
  parts do not go: Silinx's bench is another.
- A board picked asks what for: the open project moves, or something new starts there. The picker has the boards by maker, those with a file first.
- Android hands over files by "Open with" and "Share"; the page fetches them from the app (`in/0`), and only another app's own content is taken.

## Other decisions
Name and look as the mockup; app id `io.pocketfpga.bench`; Android 10 or later; signed with a key made for it and kept
outside git; AGPL-3.0 as Silinx.
