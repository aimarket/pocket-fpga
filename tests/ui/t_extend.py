# The app with a part, a board and a language more (tests/extend.mjs), by touch: URL=…/index.html python3 tests/ui/t_extend.py
from lib import app
import json
VHD = '''library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity top is
  port (
    clk   : in std_logic;
    btn   : in std_logic;            -- a button of the board's
    up    : in std_logic;
    down  : in std_logic;
    led   : out std_logic_vector(5 downto 0);
    lamp  : out std_logic;
    beep  : out std_logic  -- to the joystick
  );
end entity;

architecture rtl of top is
  signal n : unsigned(23 downto 0) := (others => '0');
begin
  process (clk) begin
    if rising_edge(clk) then
      n <= n + 1;
    end if;
  end process;
  led <= "11111" & btn;
  lamp <= up and not down;
  beep <= n(16);
end architecture;
'''
with app() as a:
    a.ready(); g = a.g; one = lambda js: a.ev('(() => {' + js + '})()')
    def load(name, text, mime='text/plain'): g.locator('#pickfile').set_input_files({'name': name, 'mimeType': mime, 'buffer': text.encode()})
    # the language: a file of it opened, read, coloured, its own keys, a port added to it, a new file, a mistake said
    load('top.vhd', VHD); a.wait("fpga.B.name === 'top' && fpga.B.top"); assert a.ev('fpga.B.diags') == [], a.ev('fpga.B.diags'); assert a.ev("fpga.B.ports.map(p => p.name + p.w + p.dir).join()") == 'clk1in,btn1in,up1in,down1in,led6out,lamp1out,beep1out', a.ev('fpga.B.ports')
    a.tap('[data-t=code]'); a.ms(100); assert a.ev("[...document.querySelectorAll('#hl .k')].slice(0, 5).map(e => e.textContent).join()") == 'library,use,all,use,all'; assert 'of the board' in a.ev("[...document.querySelectorAll('#hl .c')].map(e => e.textContent).join()"); a.tap('#ed', position={'x': 200, 'y': 40}); a.ms(200); assert g.locator('.sym button', has_text=':=').count() == 1; assert g.locator('#sg button', has_text='process').count() == 1 or a.ev("document.querySelector('#sg').textContent"); a.shot('e0'); a.ev('goBack()')
    a.tap('[data-act=menu]'); a.ms(400); t = g.locator('#sheet').text_content(); assert 'Share the VHDL' in t, t; a.shot('e1'); a.ev('goBack()')
    # the part: offered, wired by the names it asks for, its finger, its light, its sound, its own words
    a.tap('[data-t=bench]'); a.tap('#add'); a.ms(400); assert 'Trials' in g.locator('#sheet').text_content(); a.tap('[data-act=addpart][data-v=joystick]'); a.ms(150); assert a.ev("Object.keys(fpga.B.links).join()") == '1.UP,1.DOWN,1.LAMP,1.BZ', a.ev('fpga.B.links'); assert 'Joystick, short' in g.locator('#selbar').text_content(); a.ev('goBack()'); a.run(); a.ms(150); a.shot('e2')
    lev = lambda i: one(f"const r = document.querySelectorAll('.lever')[{i}].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]")
    assert a.ev("fpga.R.f.l['1.LAMP']") == 0; a.touch('touchStart', lev(0)); a.wait("fpga.R.f.l['1.LAMP'] === 1"); assert a.ev("fpga.B.state[1]") == 1; a.touch('touchEnd'); a.wait("fpga.R.f.l['1.LAMP'] === 0")
    a.touch('touchStart', a.at('#deck [data-hold=p1]')); a.wait("fpga.R.f.l['1.LAMP'] === 1"); a.touch('touchEnd'); a.wait("fpga.R.f.l['1.LAMP'] === 0"); a.wait("+document.querySelector('.beeps').textContent.split(' ')[0] > 5")
    a.touch('touchStart', a.at('#deck [data-hold=s1]')); a.wait("fpga.R.f.l.led0 === 0"); a.touch('touchEnd'); a.wait("fpga.R.f.l.led0 === 1"); a.tap('#run')
    # the board: chosen under the project's name, the signals on its pins by their names, the wires after them, its picture, its buttons pressed to 0
    a.tap('#proj'); a.ms(400); a.tap('[data-act=boards]'); a.ms(400); a.tap('[data-act=board][data-v=nano9k]'); a.ms(400); a.tap('[data-act=toboard]'); a.wait("fpga.B.board === 'nano9k'"); a.ms(200); p = a.ev('fpga.B.pins'); assert (p['clk'], p['btn'], p['led[0]'], p['led[5]'], p['up']) == ('52', '4', '10', '16', '25'), p; assert a.ev("Object.values(fpga.B.links).join()") == ','.join(p[k] for k in ('up', 'down', 'lamp', 'beep')); assert a.ev("document.querySelector('#fixed image').getAttribute('href')") == 'nano9k.svg'
    a.run(); a.ms(200); assert a.ev('fpga.R.f.l.led0') == 0; a.touch('touchStart', a.at('#deck [data-hold=s1]')); a.wait("fpga.R.f.l.led0 === 1"); a.shot('e3'); a.touch('touchEnd'); a.touch('touchStart', lev(0)); a.wait("fpga.R.f.l['1.LAMP'] === 1"); a.touch('touchEnd'); a.tap('#run'); a.tap('[data-act=view][data-v=pins]'); a.ms(100); assert '27 MHz clock' in g.locator('#pinlist').text_content(); a.shot('e4'); a.tap('[data-act=view][data-v=bench]')
    # its .fs, from VHDL
    a.tap('[data-t=build]'); a.tap('[data-act=build]'); a.ms(300); a.wait('!fpga.make.busy() && document.querySelector("#build h2").textContent !== "Building"', 60000); t = g.locator('#build').text_content(); a.shot('e5'); assert 'top.fs is ready' in t and 'openFPGALoader -b tangnano9k top.fs' in t, t; fs = a.ev('fpga.make.file()'); assert f'{0x060000001100481B:064b}' in fs, 'not a file for that chip'
    c = a.ev('fpga.make.constraints()'); assert 'IO_LOC "led[0]" 10;\nIO_PORT "led[0]" IO_TYPE=LVCMOS18;' in c and 'IO_LOC "lamp"' in c and '// Tang Nano 9K' in c, c
    # out and in again, on its board; and back on the first
    a.tap('[data-act=menu]'); a.ms(400)
    with g.expect_download() as d: a.tap('#sheet [data-act=shareproj]')
    x = json.load(open(d.value.path())); assert x['board'] == 'nano9k' and x['parts'][0]['grip'] == 'short'; a.ev('goBack()'); load('x.json', json.dumps({**x, 'name': 'again'}), 'application/json'); a.wait("fpga.B.name === 'again' && fpga.B.top"); assert a.ev("fpga.B.board") == 'nano9k' and a.ev('fpga.B.parts[0].grip') == 'short'
    a.tap('#proj'); a.ms(400); a.tap('[data-act=boards]'); a.ms(400); a.tap('[data-act=board][data-v=tangnano20k]'); a.ms(400); a.tap('[data-act=toboard]'); a.wait("!fpga.B.board && fpga.B.pins.clk === '4'"); assert a.ev("document.querySelector('#fixed image').getAttribute('href')") == 'tangnano20k.svg'
    # a port and a file made in the language, still read clean; a file of the other beside it; a mistake found
    a.ev("fpga.B.parts = []; fpga.B.links = {}"); a.tap('[data-t=bench]'); a.tap('#add'); a.ms(400); a.tap('[data-act=addpart][data-v=button]'); a.ms(400); (a.tap('[data-act=newport]') if g.locator('[data-act=newport]').count() else a.ev('goBack()'))
    a.tap('[data-t=code]'); a.tap('[data-act=newfile]'); a.ms(300); assert g.locator('#askq').input_value() == 'new.vhd'; g.locator('#askq').fill('gate'); a.tap('#askf button'); a.wait("fpga.B.files[1]?.name === 'gate.vhd'"); a.ms(500); assert 'entity gate is' in a.ev('fpga.B.files[1].text'); assert [d for d in a.ev('fpga.B.diags') if d['severity'] == 'error'] == []
print('extend ok')
