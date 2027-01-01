# Roadmap

What may come, in the order it makes sense. No dates: this is made in spare time. The app was built for this: a part, a board or a language is one
file and one line ([CONTRIBUTING.md](CONTRIBUTING.md)).

## First

- [ ] **A `.fs` from the phone on a real Tang Nano 20K**, and what came of it written here. Until then the build is only as good as its tests.
- [ ] The same for any other board: each family of chips has its own way to a file. Reports are welcome.
- [ ] How long a build takes on phones of different ages. The running light takes 17 seconds on a OnePlus 13, and about 20 on a workstation.

## Next: already tried

It stands in `tests/extend/` and passes the tests there, to prove that the app can grow. It needs finishing, not inventing.

- [ ] **VHDL**: written with its own keys, run, and built into a file. Missing: example projects, and test benches tried.

## Done, in 2.0

- [x] 46 more boards, with Gowin's, Lattice's, Xilinx's, Intel's and Cologne Chip's chips; the files of 30 of them built on the phone
- [x] Sensors: LM75, DHT11, DHT22, HC-SR04, HC-SR501, light, a thermistor; a potentiometer
- [x] Voltages on the bench: an ADC, a DAC, a comparator, an RC filter, a function generator, a voltmeter
- [x] A stepper motor, an SD card, a PS/2 keyboard, a clock source, a logic probe
- [x] 201 logic chips of the 74 and 4000 series, wired to each other or to the board
- [x] Import: a zip from GitHub with its folders, its board and its pins; memories filled from files (`$readmemh`)
- [x] Export: a zip that Silinx opens, on its website too

## Later: real work

- [ ] A logic analyser, with a large screen as the oscilloscope has
- [ ] The makers' own memories and multipliers run on the bench, not only built
- [ ] HDMI and SDRAM of the boards that have them
- [ ] A smaller app: each family of chips a file of its own, opened once from the phone's downloads by who wants it
- [ ] The Spartan-6 boards' files on the phone: their tools need less memory first

## Not planned

- Programming a board from the phone.
- Anything that needs the network, an account or a server.
- All of Silinx: its schematic editors and its processors are made for a desk, and [Silinx](https://github.com/pmnmalo/Silinx) does that well.
