// A thermometer: a sensor read over two wires (I2C), its degrees on the display
module top (
  input  wire       clk,    // 27 MHz
  output reg        scl = 1,
  inout  wire       sda,
  output reg  [6:0] seg,    // the display's segments, a to g
  output wire       dp,     // its point
  output wire [3:0] dig,    // the digits: 0 lights one
  output wire [5:0] led_n   // on the board, 0 is lit
);
  localparam HZ = 27_000_000;  // the clock

  // four steps to each bit, 100,000 bits a second
  reg [7:0] t = 0;
  wire tick = t == HZ / 400_000;
  always @(posedge clk) t <= tick ? 0 : t + 1;

  // a reading: START, the address and "read" (0x91), a byte, a byte, STOP
  reg [12:0] at = 0;                 // [1:0] the step, the rest the bit
  reg        low = 0;                // pull the data line down, or let it go
  reg [15:0] in = 0;
  reg [8:0]  temp = 0;               // half degrees
  wire [10:0] bit_ = at[12:2];
  wire [7:0]  ask = 8'h91;
  assign sda = low ? 1'b0 : 1'bz;
  always @(posedge clk) if (tick) begin
    at <= at + 1;
    if (bit_ == 0) begin                                        // START: the data falls while the clock is high
      if (at[1:0] == 2) low <= 1;
      if (at[1:0] == 3) scl <= 0;
    end else if (bit_ <= 27) begin
      case (at[1:0])
        0: low <= bit_ <= 8 ? ~ask[8 - bit_] : bit_ == 18;     // our address; our yes after the first byte
        1: scl <= 1;
        2: if (bit_ > 9 && bit_ != 18 && bit_ != 27) in <= {in[14:0], sda};
        3: scl <= 0;
      endcase
    end else if (bit_ == 28) begin                              // STOP: it rises while the clock is high
      case (at[1:0])
        0: low <= 1;
        1: scl <= 1;
        2: begin low <= 0; temp <= in[15:7]; end
        default: ;
      endcase
    end
  end

  // the digits: tens, units, and the half
  wire       minus = temp[8];
  wire [8:0] size  = minus ? -temp : temp;
  wire [7:0] deg   = size[8:1];
  reg [7:0]  left = 0;
  reg [3:0]  tens = 0;
  reg [11:0] shown = 0;
  always @(posedge clk)
    if (left >= 10) begin left <= left - 10; tens <= tens + 1; end
    else begin shown <= {tens, left[3:0], size[0] ? 4'd5 : 4'd0}; left <= deg; tens <= 0; end

  reg [16:0] scan = 0;
  always @(posedge clk) scan <= scan + 1;
  assign dig = ~(4'b1000 >> scan[16:15]);
  assign dp  = scan[16:15] == 1;
  wire [3:0] d = scan[16:15] == 0 ? shown[3:0] : scan[16:15] == 1 ? shown[7:4] : shown[11:8];
  always @* begin
    case (d)
      0: seg = 7'b0111111;  1: seg = 7'b0000110;  2: seg = 7'b1011011;  3: seg = 7'b1001111;
      4: seg = 7'b1100110;  5: seg = 7'b1101101;  6: seg = 7'b1111101;  7: seg = 7'b0000111;
      8: seg = 7'b1111111;  9: seg = 7'b1101111;  default: seg = 7'b1110001;
    endcase
    if (scan[16:15] == 3) seg = minus ? 7'b1000000 : 0;
  end

  assign led_n = ~{6{deg >= 30 && !minus}};                    // hot
endmodule
