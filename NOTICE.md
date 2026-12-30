# Pocket FPGA bench

An offline Android app to try out Verilog for the Tang Nano 20K. Copyright 2026 aimarket. Free software under the GNU Affero General Public
License, version 3 only (LICENSE), with no warranty of any kind. Its source: https://github.com/aimarket/pocket-fpga

It is built from other people's work, whose terms are in THIRD-PARTY-NOTICES.md:

- **Silinx**, Copyright 2026 Pedro Maló: AGPL-3.0-only (https://github.com/pmnmalo/Silinx, version 16.1.0, commit 813ab2c49, used unchanged).
  Its compiled simulation, its checks, its devices, and the drawing of the board (`boards/tangnano20k.svg`, taken out of it as a file in December
  2026); its packages `silinx-fpga` and `silinx-hdl` are under the Apache License 2.0. This app is not made nor endorsed by Silinx's author.
- **Yosys**, by Claire Xenia Wolf and others, and **nextpnr**, by gatecat, Claire Xenia Wolf and others, both packaged as WebAssembly by
  **YoWASP** (Catherine and others): ISC, with libraries under terms of their own, one of them, symfpu, under the GPL, version 3 or later.
- **Project Apicula**, by Pepijn de Vos and others: MIT. What is known of Gowin's bitstreams.
- The fonts **Barlow** and **Inconsolata**: SIL Open Font License 1.1.

What you design with the app is yours: none of these licences covers your own code, nor the `.fs` made of it. The ideas the app gives you to
start from, their code (`web/samples/`) and their benches (`web/samples.js`), are yours to reuse with no conditions, not even credit: they are
under the BSD Zero Clause License (0BSD, `web/samples/LICENSE`).

Tang Nano is a product of Sipeed, Gowin a trademark of its owner; neither has anything to do with this app.
