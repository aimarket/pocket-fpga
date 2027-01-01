// A function generator, from 0 to the supply's voltage. _ctl: [31:0] the share of a period in a cycle, in 2^32nds; [33:32] sine, triangle,
// sawtooth or square.
module fgen(input _clk, output reg [11:0] OUT, input [33:0] _ctl);
  reg [11:0] sin [0:63]; integer i; localparam [767:0] QUARTER = 768'h7ff7fe7fb7f77f37ec7e57dc7d37c87bb7ae79f79077f76d7597457307197016e96cf6b469867b65d63e61e5fd5dc5b959657154c5264ff4d74af48645c4324073db3af3823543272f82c929a26a23a20a1d91a81771451130e20b007e04b019;
  initial begin OUT = 0; for (i = 0; i < 64; i = i + 1) sin[i] = QUARTER[i * 12 +: 12]; end
  reg [31:0] p = 0; wire [11:0] h = sin[p[29:24] ^ {6{p[30]}}];
  always @(posedge _clk) begin
    p <= p + _ctl[31:0];
    case (_ctl[33:32]) 0: OUT <= p[31] ? 12'd2047 - h : 12'd2048 + h; 1: OUT <= p[30:19] ^ {12{p[31]}}; 2: OUT <= p[31:20]; 3: OUT <= {12{~p[31]}}; endcase
  end
endmodule
