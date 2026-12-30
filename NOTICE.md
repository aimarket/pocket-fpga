# Pocket FPGA bench

A personal, offline Android app to try out Verilog for the Tang Nano 20K. Free software under the GNU Affero General
Public License, version 3 only (LICENSE), with no warranty of any kind.

It is built from other people's work:

- **Silinx**, Copyright 2026 Pedro Maló: AGPL-3.0-only (https://github.com/pmnmalo/Silinx). Its compiled simulation, its
  checks, its devices, the drawing of the board (`boards/tangnano20k.svg`); its packages `silinx-fpga` and `silinx-hdl` are under the
  Apache License 2.0. This app is not made nor endorsed by Silinx's author.
- **Yosys** (ISC, Copyright 2012 - 2026 Claire Xenia Wolf and others), packaged as WebAssembly by **YoWASP** (ISC,
  Copyright Catherine and others): `@yowasp/yosys`. Its resources other than Gowin's are left out.
- **nextpnr** (ISC, Copyright 2018 - 2026 Claire Xenia Wolf, gatecat and others), by YoWASP too:
  `@yowasp/nextpnr-himbaechel-gowin`. The chip databases other than the GW2A-18C's are left out.
- **Project Apicula** (MIT, Copyright 2019 Pepijn de Vos and others): what is known of Gowin's bitstreams.
- The fonts **Barlow** (Copyright 2017 The Barlow Project Authors) and **Inconsolata** (Copyright 2006 The Inconsolata
  Project Authors): SIL Open Font License 1.1.

Tang Nano is a product of Sipeed, Gowin a trademark of its owner; neither has anything to do with this app.
