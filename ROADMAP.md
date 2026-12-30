# Roadmap

What may come, in the order it makes sense. No dates: this is made in spare time. The app was built for this: a part, a board or a language is one
file and one line ([CONTRIBUTING.md](CONTRIBUTING.md)).

## First

- [ ] **A `.fs` from the phone on a real Tang Nano 20K**, and what came of it written here. Until then the build is only as good as its tests.
- [ ] How long a build takes on phones of different ages. The running light takes 17 seconds on a OnePlus 13, and about 20 on a workstation.

## Next: already tried

Both stand in `tests/extend/` and pass the tests there, to prove that the app can grow. They need finishing, not inventing.

- [ ] **VHDL**: written with its own keys, run, and built into a `.fs`. Missing: ideas to start from, and test benches tried.
- [ ] **Tang Nano 9K**: chosen in the menu, run, and built into a `.fs`. Missing: its drawing, and a look at how much larger it makes the app.

## Then: more parts

Silinx has a working model of each of these; what is missing is a drawing and a way to touch it with a thumb.

- [ ] Temperature sensor (LM75, on I²C)
- [ ] Temperature and humidity sensor (DHT11, DHT22)
- [ ] Ultrasonic distance sensor (HC-SR04)
- [ ] Motion sensor (HC-SR501)
- [ ] Stepper motor (28BYJ-48)
- [ ] SD card, on SPI

## Then: more Gowin boards

Silinx describes these, and the place and route already packaged knows their chips. Each needs a file, a drawing and its tests.

- [ ] Tang Nano 1K
- [ ] Tang Nano 4K
- [ ] Tang Primer 20K
- [ ] Tang Primer 25K

## Later: real work

- [ ] A logic analyser, with a large screen as the oscilloscope has
- [ ] Gowin's own memories and multipliers run on the bench, not only built
- [ ] HDMI and SDRAM of the Tang Nano 20K
- [ ] Boards with other makers' chips (iCE40, ECP5). They need another place and route in the app, and more room on the phone

## Not planned

- Programming a board from the phone.
- Anything that needs the network, an account or a server.
- All of Silinx: its schematic editors and its processors are made for a desk, and [Silinx](https://github.com/pmnmalo/Silinx) does that well.
