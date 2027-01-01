// A DHT11 or a DHT22: its one wire held low by the design (18 ms, or 1 ms) and let go, it answers 80 us low, 80 us high, then its 40 bits,
// each 50 us low and 26 us (a 0) or 70 us (a 1) high. Not sooner than 1 s (2 s) after the last, or after power on. _ctl: 40, a DHT22; its bits.
module dht(input _clk, input [31:0] _hz, inout DATA, input [40:0] _ctl);
  reg [27:0] f = 0; wire [28:0] g = f + 29'd1000000; wire us = g >= _hz[28:0]; always @(posedge _clk) f <= us ? g - _hz[28:0] : g;   // (a microsecond, whatever the clock)
  reg [2:0] st = 0; reg [15:0] t = 0; reg [5:0] n = 0; reg [20:0] rest = 0; reg [39:0] b = 0; reg was = 1;
  assign DATA = (st == 2 | st == 4 | st == 6) ? 1'b0 : 1'bz;
  wire [15:0] len = st == 1 ? 30 : st == 2 | st == 3 ? 80 : st == 4 | st == 6 ? 50 : b[39] ? 70 : 26;
  always @(posedge _clk) begin
    was <= DATA; if (us & rest != 2000000) rest <= rest + 1;
    if (st == 0) begin
      if (!DATA) begin if (us & ~&t) t <= t + 1; end
      else begin t <= 0; if (!was & t >= (_ctl[40] ? 990 : 17900) & rest >= (_ctl[40] ? 2000000 : 1000000)) st <= 1; end
    end else if (us) begin
      t <= t + 1;
      if (t == len - 16'd1) begin
        t <= 0;
        case (st)
          3: begin st <= 4; b <= _ctl[39:0]; n <= 0; end
          5: begin b <= b << 1; n <= n + 1; st <= n == 39 ? 6 : 4; end
          6: begin st <= 0; rest <= 0; end
          default: st <= st + 1;
        endcase
      end
    end
  end
endmodule
