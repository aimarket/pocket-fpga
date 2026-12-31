// Digilent's Pmod AD1, two AD7476A: CS falling takes both voltages, then SCK's falls bring four zeros and their 12 bits.
module pmodad1(input _clk, input CS, SCK, output D0, D1, input [11:0] A0, A1);
  reg c = 1, s = 1; reg [15:0] x = 0, y = 0; reg [4:0] n = 16;
  assign D0 = CS | n[4] ? 1'bz : x[15], D1 = CS | n[4] ? 1'bz : y[15];
  always @(posedge _clk) begin
    c <= CS; s <= SCK;
    if (c & ~CS) begin x <= {4'd0, A0}; y <= {4'd0, A1}; n <= 0; end
    else if (~CS & s & ~SCK & ~n[4]) begin x <= x << 1; y <= y << 1; n <= n + 1; end
  end
endmodule
