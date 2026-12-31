// A dimmer: a voltage read by an ADC sets how bright a light is
module top (
  input  wire       clk,     // 27 MHz
  output reg        adc_cs  = 1,
  output reg        adc_sck = 1,
  input  wire       adc_d0,
  output wire [7:0] bar,     // how far it is turned
  output reg        glow = 0,
  output wire [5:0] led_n    // on the board, 0 is lit
);
  // a step every 8 cycles: SCK down, then up, sixteen times, then a pause
  reg [8:0]  t = 0;
  reg [15:0] in = 0;
  reg [11:0] level = 0;      // 0 to 4095: 0 to 3.3 V
  always @(posedge clk) begin
    t <= t + 1;
    if (t[2:0] == 0) case (t[8:3])
      0:       adc_cs <= 0;                              // it takes the voltage now
      33:      begin adc_cs <= 1; level <= in[11:0]; end
      default: if (t[8:3] < 33) begin
        adc_sck <= ~t[3];
        if (t[3]) in <= {in[14:0], adc_d0};              // the bit there before SCK falls
      end
    endcase
  end

  // eight lights, one more for each eighth
  genvar i;
  generate for (i = 0; i < 8; i = i + 1) begin : lights
    assign bar[i] = level > i * 512;
  end endgenerate

  // and one as bright as that
  reg [11:0] pwm = 0;
  always @(posedge clk) begin pwm <= pwm + 1; glow <= pwm < level; end
  assign led_n = ~{6{glow}};
endmodule
