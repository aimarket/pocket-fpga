// Two lines on a text display, 4 wires of data
module top (
  input  wire       clk,       // 27 MHz
  output reg        lcd_rs = 0,
  output reg        lcd_e  = 0,
  output reg  [3:0] lcd_d  = 0
);
  localparam HZ = 27_000_000;  // the clock

  // a step each 2 ms: half a character
  reg [17:0] t = 0;
  reg [6:0]  n = 0;
  wire       tick = t == HZ / 500 - 1;

  // 4 half steps wake it up, then whole bytes
  reg [8:0] b;                 // rs, byte
  always @* case (n[6:1])
    0:  b = 9'h033;
    1:  b = 9'h032;
    2:  b = 9'h028;            // 2 lines
    3:  b = 9'h00C;            // on
    4:  b = 9'h001;            // clear
    5:  b = {1'b1, "H"};
    6:  b = {1'b1, "e"};
    7:  b = {1'b1, "l"};
    8:  b = {1'b1, "l"};
    9:  b = {1'b1, "o"};
    10: b = 9'h0C0;            // line 2
    11: b = {1'b1, "f"};
    12: b = {1'b1, "r"};
    13: b = {1'b1, "o"};
    14: b = {1'b1, "m"};
    15: b = {1'b1, " "};
    16: b = {1'b1, "V"};
    17: b = {1'b1, "e"};
    18: b = {1'b1, "r"};
    19: b = {1'b1, "i"};
    20: b = {1'b1, "l"};
    21: b = {1'b1, "o"};
    default: b = {1'b1, "g"};
  endcase

  always @(posedge clk) begin
    t <= tick ? 0 : t + 1;
    if (n < 46) begin
      lcd_rs <= b[8];
      lcd_d  <= n[0] ? b[3:0] : b[7:4];
      lcd_e  <= t > 100 && t < 2000;
      if (tick) n <= n + 1;
    end else
      lcd_e <= 0;
  end
endmodule
