// A voltage a finger sets: a potentiometer's, a light sensor's, a thermistor's. _ctl: it, 4095 the supply's.
module level(output [11:0] OUT, input [11:0] _ctl);
  assign OUT = _ctl;
endmodule
