// A light that breathes: one bright, one dim, in turn
module top (
  input  wire       clk,   // 27 MHz
  input  wire       s1,    // hold: stay as it is
  output reg        glow = 0,
  output reg        back = 0,
  output wire [5:0] led_n  // on the board, 0 is lit
);
  // up from 0 to 1023 and down again, once in about 2.5 s
  reg [14:0] slow  = 0;
  reg [10:0] phase = 0;
  always @(posedge clk)
    if (!s1) begin
      slow <= slow + 1;
      if (&slow) phase <= phase + 1;
    end
  wire [9:0] level = phase[10] ? ~phase[9:0] : phase[9:0];

  // high for `level` parts of 1024, 1.6 kHz: too quick to see it blink
  reg [13:0] t = 0;
  always @(posedge clk) begin
    t    <= t + 1;
    glow <= t[13:4] < level;
    back <= t[13:4] >= level;
  end

  assign led_n = ~{6{glow}};
endmodule
