// What answers on an I2C bus and is only written to: it pulls the data low after its address, and after each byte that follows.
module i2cack(input _clk, input SCL, inout SDA, input [6:0] _ctl);
  reg [1:0] c = 3, d = 3; reg [3:0] n = 0; reg [7:0] b = 0; reg on = 0, first = 0, ack = 0;
  wire start = &c & d == 2'b10, stop = &c & d == 2'b01;
  assign SDA = ack ? 1'b0 : 1'bz;
  always @(posedge _clk) begin
    c <= {c[0], SCL}; d <= {d[0], SDA};
    if (start) begin on <= 1; first <= 1; n <= 0; ack <= 0; end
    else if (stop) begin on <= 0; ack <= 0; end
    else if (c == 2'b01) begin if (n < 8) b <= {b[6:0], d[0]}; n <= n + 1; end
    else if (c == 2'b10) begin
      if (n == 8) begin if (on & (~first | b == {_ctl, 1'b0})) ack <= 1; else on <= 0; first <= 0; end
      if (n == 9) begin ack <= 0; n <= 0; end
    end
  end
endmodule
