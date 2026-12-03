// Multiple-choice concept checks (SPEC §2.8). `a` is the index of the correct choice.
export const CONCEPTS = [
  // Chapter 1
  { ch: 1, q: 'Which conversion factor turns millilitres into litres?', c: ['× 1000', '÷ 1000', '× 100', '÷ 10'], a: 1 },
  { ch: 1, q: 'A syrup has ρ = 1.3 g/mL. 13 g of it takes up…', c: ['1.3 mL', '10 mL', '13 mL', '16.9 mL'], a: 1 },
  { ch: 1, q: 'Which equation is dimensionally consistent (x distance, v speed, t time, a acceleration)?', c: ['x = v/t', 'x = vt', 'v = at²', 'a = vt'], a: 1 },
  { ch: 1, q: 'How many significant figures in 0.00450?', c: ['2', '3', '5', '6'], a: 1 },
  { ch: 1, q: 'A Fermi estimate is good if it is within about…', c: ['0.1%', '1%', 'a factor of 2–3', 'a factor of 1000'], a: 2 },
  { ch: 1, q: '12.1 m + 0.37 m, reported correctly, is…', c: ['12.47 m', '12.5 m', '12 m', '12.470 m'], a: 1 },
  // Chapter 2
  { ch: 2, q: 'A vector at 210° points into which quadrant?', c: ['I', 'II', 'III', 'IV'], a: 2 },
  { ch: 2, q: 'The x-component of a vector of magnitude A at angle θ (CCW from +x) is…', c: ['A sin θ', 'A cos θ', 'A tan θ', 'A / cos θ'], a: 1 },
  { ch: 2, q: 'If A · B = 0 (both nonzero), the vectors are…', c: ['parallel', 'antiparallel', 'perpendicular', 'equal'], a: 2 },
  { ch: 2, q: 'To aim from a turret at P to a target at T, you need the angle of…', c: ['T + P', 'T − P', 'P − T', 'T · P'], a: 1 },
  { ch: 2, q: 'The magnitude of (3, −4) is…', c: ['1', '5', '7', '−1'], a: 1 },
  { ch: 2, q: 'The scalar product of two vectors is…', c: ['a vector', 'a scalar', 'always positive', 'always zero'], a: 1 },
  // Chapter 3
  { ch: 3, q: 'A trip that ends where it started has an average velocity of…', c: ['its average speed', 'zero', 'negative', 'undefined'], a: 1 },
  { ch: 3, q: 'The slope of a position–time graph is…', c: ['acceleration', 'velocity', 'displacement', 'jerk'], a: 1 },
  { ch: 3, q: 'In free fall near a planet (no air), every object has the same…', c: ['velocity', 'acceleration', 'mass', 'kinetic energy'], a: 1 },
  { ch: 3, q: 'Doubling the braking distance\'s initial speed multiplies the distance by…', c: ['2', '√2', '4', '8'], a: 2 },
  { ch: 3, q: 'The area under a velocity–time graph is…', c: ['acceleration', 'displacement', 'speed', 'force'], a: 1 },
  { ch: 3, q: 'Burn-flip-brake with equal accel and braking: the flip happens at…', c: ['¼ of the distance', 'halfway', '¾ of the distance', 'the start'], a: 1 },
];
