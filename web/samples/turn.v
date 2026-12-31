// A stepper motor: one button turns it one way, the other the other way
module top (
  input  wire       clk,    // 27 MHz
  input  wire       s1,     // back
  input  wire       go,     // forward
  output reg  [3:0] coil,   // to the motor's IN1 to IN4
  output wire [5:0] led_n   // on the board, 0 is lit
);
  localparam HZ = 27_000_000;  // the clock

  // a half step every 1.25 ms: 800 a second, a turn in 5 s
  reg [17:0] t = 0;
  reg [2:0]  step = 0;
  always @(posedge clk) begin
    t <= t == HZ / 800 ? 0 : t + 1;
    if (t == 0) step <= step + go - s1;
  end

  // one coil, the two beside, the next one: eight half steps, and again
  always @*
    case (step)
      0: coil = 4'b0001;  1: coil = 4'b0011;  2: coil = 4'b0010;  3: coil = 4'b0110;
      4: coil = 4'b0100;  5: coil = 4'b1100;  6: coil = 4'b1000;  7: coil = 4'b1001;
    endcase

  assign led_n = ~{2'b00, coil};
endmodule
