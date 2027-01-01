// A sine and a cosine, from a DAC to the oscilloscope
module top (
  input  wire       clk,    // 27 MHz
  input  wire       s1,     // hold: four times as quick
  output reg        dac_sync = 1,
  output reg        dac_sclk = 1,
  output reg        dac_dina = 0,
  output reg        dac_dinb = 0,
  output wire [5:0] led_n   // on the board, 0 is lit
);
  // a point turned round a circle, a little at a time: its x and its y are a cosine and a sine
  reg signed [17:0] x = 18'sd120000, y = 0;
  wire signed [17:0] nx = x - (s1 ? y >>> 4 : y >>> 6);
  wire signed [17:0] ny = y + (s1 ? nx >>> 4 : nx >>> 6);

  // 16 bits to each half of the DAC: SCLK falls in the middle of each
  reg [8:0]  t = 0;
  reg [15:0] a = 0, b = 0;
  always @(posedge clk) begin
    t <= t + 1;
    if (t[2:0] == 0) begin
      dac_sync <= t[8:3] >= 33;
      dac_sclk <= t[3] || t[8:3] >= 33;
      if (t[8:3] == 0) begin a <= {4'd0, ~y[17], y[16:6]}; b <= {4'd0, ~x[17], x[16:6]}; end
      if (t[3] && t[8:3] < 33) begin {dac_dina, a} <= {a, 1'b0}; {dac_dinb, b} <= {b, 1'b0}; end
      if (t[8:3] == 40) begin x <= nx; y <= ny; end
    end
  end
  assign led_n = ~{6{y[17]}};
endmodule
