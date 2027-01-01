// The two comparators of an LM393: each pulls its output low while its + is under its -.
module lm393(input [11:0] IN1P, IN1N, IN2P, IN2N, output OUT1, OUT2);
  assign OUT1 = IN1P < IN1N ? 1'b0 : 1'bz, OUT2 = IN2P < IN2N ? 1'b0 : 1'bz;
endmodule
