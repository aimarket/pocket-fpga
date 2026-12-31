// The range sensor HC-SR04: 10 us or more on TRIG, and once it falls its eight pulses are sent, then ECHO is high for as long as the sound
// takes to the thing and back. _ctl: that, in us.
module sonar(input _clk, input [31:0] _hz, input TRIG, output ECHO, input [15:0] _ctl);
  reg [27:0] f = 0; wire [28:0] g = f + 29'd1000000; wire us = g >= _hz[28:0]; always @(posedge _clk) f <= us ? g - _hz[28:0] : g;   // (a microsecond, whatever the clock)
  reg [1:0] st = 0; reg [15:0] t = 0;
  assign ECHO = st == 3;
  always @(posedge _clk) case (st)
    0: begin t <= 0; if (TRIG) st <= 1; end
    1: if (!TRIG) begin st <= t >= 9 ? 2 : 0; t <= 0; end else if (us & ~&t) t <= t + 1;
    2: if (us) begin t <= t + 1; if (t == 459) begin t <= 0; st <= 3; end end
    3: if (us) begin t <= t + 1; if (t + 16'd1 >= _ctl) st <= 0; end
  endcase
endmodule
