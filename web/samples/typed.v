// A keyboard: the number of the last key on the display, in hexadecimal
module top (
  input  wire       clk,       // 27 MHz
  input  wire       ps2_clk,   // the keyboard's own clock, and its bits
  input  wire       ps2_data,
  output reg  [6:0] seg,       // the display's segments, a to g
  output wire [3:0] dig,       // the digits: 0 lights one
  output wire [5:0] led_n      // on the board, 0 is lit
);
  localparam HZ = 27_000_000;  // the clock

  // a byte is 11 bits, one at each fall of its clock: 0, the byte from its lowest bit, a parity bit, 1
  reg [2:0]  c = 7;
  reg [15:0] quiet = 0;
  reg [3:0]  n = 0;
  reg [10:0] in = 0;
  reg [7:0]  key = 0;
  reg        up = 0, held = 0;
  always @(posedge clk) begin
    c     <= {c[1:0], ps2_clk};
    quiet <= c[2] != c[1] ? 0 : quiet + (quiet != HZ / 2000);
    if (c[2:1] == 2'b10) begin                            // a fall: a bit
      in <= {ps2_data, in[10:1]};
      n  <= quiet == HZ / 2000 ? 1 : n + 1;               // after half a millisecond of nothing, a first one
    end else if (n == 11) begin
      n <= 0;
      if (!in[0] && in[10] && ^in[9:1]) begin             // as it should be
        up <= in[8:1] == 8'hF0;                           // F0: the next one is a key let go
        if (in[8:1] < 8'hE0) begin held <= !up; if (!up) key <= in[8:1]; end
      end
    end
  end

  // two digits, in turn
  reg [16:0] scan = 0;
  always @(posedge clk) scan <= scan + 1;
  assign dig = scan[16] ? 4'b1011 : 4'b0111;
  wire [3:0] d = scan[16] ? key[7:4] : key[3:0];
  always @*
    case (d)
      0:  seg = 7'b0111111;  1:  seg = 7'b0000110;  2:  seg = 7'b1011011;  3:  seg = 7'b1001111;
      4:  seg = 7'b1100110;  5:  seg = 7'b1101101;  6:  seg = 7'b1111101;  7:  seg = 7'b0000111;
      8:  seg = 7'b1111111;  9:  seg = 7'b1101111;  10: seg = 7'b1110111;  11: seg = 7'b1111100;
      12: seg = 7'b0111001;  13: seg = 7'b1011110;  14: seg = 7'b1111001;  15: seg = 7'b1110001;
    endcase

  assign led_n = ~{6{held}};
endmodule
