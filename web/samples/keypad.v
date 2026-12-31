// The last key pressed, on a display
module top (
  input  wire       clk,   // 27 MHz
  output reg  [3:0] col,   // one column at 0
  input  wire [3:0] row,   // 0 where a key is down
  output reg  [6:0] seg    // g f e d c b a
);
  reg [16:0] t   = 0;      // 32768 clocks for each column
  reg [1:0]  c   = 0;
  reg [3:0]  key = 0;

  always @(posedge clk) begin
    t <= t + 1;
    if (t[14:0] == 0) c <= c + 1;
    if (&t[14:0] && row != 4'b1111)
      case ({row, c})
        {4'b1110, 2'd0}: key <= 4'h1;
        {4'b1110, 2'd1}: key <= 4'h2;
        {4'b1110, 2'd2}: key <= 4'h3;
        {4'b1110, 2'd3}: key <= 4'hA;
        {4'b1101, 2'd0}: key <= 4'h4;
        {4'b1101, 2'd1}: key <= 4'h5;
        {4'b1101, 2'd2}: key <= 4'h6;
        {4'b1101, 2'd3}: key <= 4'hB;
        {4'b1011, 2'd0}: key <= 4'h7;
        {4'b1011, 2'd1}: key <= 4'h8;
        {4'b1011, 2'd2}: key <= 4'h9;
        {4'b1011, 2'd3}: key <= 4'hC;
        {4'b0111, 2'd0}: key <= 4'hE;
        {4'b0111, 2'd1}: key <= 4'h0;
        {4'b0111, 2'd2}: key <= 4'hF;
        {4'b0111, 2'd3}: key <= 4'hD;
        default: ;
      endcase
  end

  always @* col = ~(4'b0001 << c);

  always @* case (key)
    4'h0: seg = 7'h3F;
    4'h1: seg = 7'h06;
    4'h2: seg = 7'h5B;
    4'h3: seg = 7'h4F;
    4'h4: seg = 7'h66;
    4'h5: seg = 7'h6D;
    4'h6: seg = 7'h7D;
    4'h7: seg = 7'h07;
    4'h8: seg = 7'h7F;
    4'h9: seg = 7'h6F;
    4'hA: seg = 7'h77;
    4'hB: seg = 7'h7C;
    4'hC: seg = 7'h39;
    4'hD: seg = 7'h5E;
    4'hE: seg = 7'h79;
    default: seg = 7'h71;
  endcase
endmodule
