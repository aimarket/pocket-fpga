// Counts 0 to 9 on a display
module top (
  input  wire       clk,    // 27 MHz
  input  wire       s1,     // hold: faster
  input  wire       s2,     // back to 0
  input  wire       hold,   // switch: pause
  input  wire       all,    // button: all on
  output wire [5:0] led_n,  // on the board
  output reg  [6:0] seg     // g f e d c b a
);
  localparam HZ   = 27_000_000;  // the clock
  localparam STEP = HZ / 2;      // 0.5 s

  reg [25:0] cnt   = 0;
  reg [3:0]  digit = 0;

  wire [25:0] lim  = s1 ? STEP / 4 : STEP;
  wire        tick = cnt >= lim - 1;

  always @(posedge clk) begin
    cnt <= tick ? 0 : cnt + 1;
    if (s2)
      digit <= 0;
    else if (tick && !hold)
      digit <= digit == 9 ? 0 : digit + 1;
  end

  always @* begin
    if (all) seg = 7'b1111111;
    else case (digit)
      4'd0: seg = 7'b0111111;
      4'd1: seg = 7'b0000110;
      4'd2: seg = 7'b1011011;
      4'd3: seg = 7'b1001111;
      4'd4: seg = 7'b1100110;
      4'd5: seg = 7'b1101101;
      4'd6: seg = 7'b1111101;
      4'd7: seg = 7'b0000111;
      4'd8: seg = 7'b1111111;
      default: seg = 7'b1101111;
    endcase
  end

  assign led_n = all ? 6'd0 : ~{2'b00, digit};
endmodule
