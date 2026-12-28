// The board's own colour LED goes round the rainbow
module top (
  input  wire clk,          // 27 MHz
  input  wire s1,           // hold: faster
  output reg  ws2812 = 0    // the colour LED's one wire
);
  localparam BIT = 34;      // 1.26 us
  localparam GAP = 8000;    // 0.3 ms

  // where on the wheel: 0 to 767
  reg [17:0] slow = 0;
  reg [9:0]  hue  = 0;
  always @(posedge clk) begin
    slow <= s1 ? slow + 4 : slow + 1;
    if (slow < (s1 ? 4 : 1)) hue <= hue == 767 ? 0 : hue + 1;
  end

  wire [7:0]  up   = {3'b0, hue[7:3]};
  wire [7:0]  down = 8'd31 - up;
  wire [23:0] grb  = hue[9:8] == 0 ? {up, down, 8'd0} :
                     hue[9:8] == 1 ? {down, 8'd0, up} :
                                     {8'd0, up, down};

  // 24 bits, green first: a long pulse is a 1
  reg [23:0] sh  = 0;
  reg [4:0]  n   = 0;
  reg [5:0]  t   = 0;
  reg [12:0] gap = GAP;
  always @(posedge clk)
    if (gap != 0) begin
      gap    <= gap - 1;
      ws2812 <= 0;
      sh     <= grb;
      n      <= 0;
      t      <= 0;
    end else begin
      ws2812 <= t < (sh[23] ? 21 : 10);
      if (t == BIT - 1) begin
        t  <= 0;
        sh <= sh << 1;
        n  <= n + 1;
        if (n == 23) gap <= GAP;
      end else
        t <= t + 1;
    end
endmodule
