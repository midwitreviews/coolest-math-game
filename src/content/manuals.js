// Training Manual text per problem type (SPEC §8). Worked examples come from the generators.
export const MANUALS = {
  'unit-volume': {
    explain: ['A unit is an agreed-upon amount of something. Volume measures how much space a liquid takes up.',
      'To convert, multiply by a conversion factor: a fraction equal to 1, such as (29.5735 mL / 1 fl oz).',
      'Arrange the factor so the unit you have cancels and the unit you want remains.',
      'If both units are unfamiliar, go through millilitres: first convert to mL, then from mL to the target.'],
    formula: ['\\text{amount}_{\\text{new}} = \\text{amount}_{\\text{old}} \\times \\frac{\\text{mL per old unit}}{\\text{mL per new unit}}', '1\\,\\unit{L} = 1000\\,\\unit{mL} \\quad 1\\,\\unit{cL} = 10\\,\\unit{mL} \\quad 1\\,\\unit{fl oz} = 29.5735\\,\\unit{mL}', '1\\,\\unit{cup} = 236.588\\,\\unit{mL} \\quad 1\\,\\unit{tbsp} = 14.7868\\,\\unit{mL} \\quad 1\\,\\unit{tsp} = 4.92892\\,\\unit{mL}'] },
  density: {
    explain: ['Density (ρ, "rho") is mass per unit volume: how much stuff is packed into each millilitre.',
      'If you know any two of mass, volume and density, you can find the third.',
      '1 g/mL is the same as 1 g/cm³, which equals 1000 kg/m³ (1 mL = 1 cm³).',
      'Convert everything to matching units before dividing or multiplying.'],
    formula: ['\\rho = \\frac{m}{V} \\qquad m = \\rho V \\qquad V = \\frac{m}{\\rho}', '1\\,\\unit{g/mL} = 1\\,\\unit{g/cm^3} = 1000\\,\\unit{kg/m^3}'] },
  'unit-length': {
    explain: ['Length can be measured in metric units (mm, cm, m) or US customary units (in, ft, yd).',
      'Metric units differ by powers of ten. Customary units have odd factors: 12 inches in a foot, 3 feet in a yard.',
      'The inch is defined as exactly 2.54 cm, which links the two systems.'],
    formula: ['1\\,\\unit{in} = 2.54\\,\\unit{cm} \\quad 1\\,\\unit{ft} = 30.48\\,\\unit{cm} \\quad 1\\,\\unit{yd} = 91.44\\,\\unit{cm}', '1\\,\\unit{m} = 100\\,\\unit{cm} \\quad 1\\,\\unit{cm} = 10\\,\\unit{mm}'] },
  'unit-rate': {
    explain: ['A rate tells you how fast something changes, for example millimetres of growth per minute.',
      'Time to reach a target = distance to cover ÷ rate. This only works if the units match.',
      'Convert both the length and the time part of the rate. A rate in cm/h must become mm/min if the height is in mm and you want minutes.',
      'Check your answer: does the plant grow about that much in that time?'],
    formula: ['t = \\frac{H}{r}', 'r\\ \\text{in mm/min} = r \\times \\frac{\\text{mm per length unit}}{\\text{min per time unit}}'] },
  dimensional: {
    explain: ['Every physical quantity has dimensions built from mass [M], length [L] and time [T].',
      'An equation can only be correct if both sides have the same dimensions. Pure numbers like ½ or 2π have no dimensions.',
      'To find an unknown exponent, write the dimensions of each side and match the power of M, L and T one at a time.',
      'Speed is [L T⁻¹], acceleration [L T⁻²], force [M L T⁻²], energy [M L² T⁻²].'],
    formula: ['[v] = \\mathrm{L}\\mathrm{T}^{-1} \\quad [a] = \\mathrm{L}\\mathrm{T}^{-2} \\quad [F] = \\mathrm{M}\\mathrm{L}\\mathrm{T}^{-2} \\quad [E] = \\mathrm{M}\\mathrm{L}^{2}\\mathrm{T}^{-2}', '[P] = \\mathrm{M}\\mathrm{L}^{2}\\mathrm{T}^{-3} \\quad [p] = \\mathrm{M}\\mathrm{L}\\mathrm{T}^{-1} \\quad [\\rho] = \\mathrm{M}\\mathrm{L}^{-3} \\quad [f] = \\mathrm{T}^{-1}'] },
  fermi: {
    explain: ['A Fermi estimate gets the order of magnitude right with rough numbers and simple reasoning.',
      'Break the question into factors you can guess: how many people, how often, how much each time.',
      'Round each factor to one significant figure and multiply. Errors tend to cancel out.',
      'Being within a factor of 2 or 3 is a good estimate. Being off by 1000 means a factor was wrong.'],
    formula: ['\\text{estimate} = (\\text{count}) \\times (\\text{rate}) \\times (\\text{time})', '\\text{score} = \\left|\\log_{10} \\frac{\\text{guess}}{\\text{reference}}\\right| \\qquad (0.3 \\approx \\text{a factor of } 2)'] },
  sigfigs: {
    explain: ['Significant figures show how precisely a number is known. 3.40 m (3 sig figs) is more precise than 3.4 m (2).',
      'Leading zeros never count (0.0045 has 2). Zeros between digits count. Trailing zeros count only after a decimal point.',
      'Multiplying or dividing: the answer keeps as many sig figs as the least precise input.',
      'Adding or subtracting: the answer keeps as many decimal places as the input with the fewest.'],
    formula: '× ÷ : sig figs = min(sig figs of inputs)\n+ − : decimal places = min(decimal places of inputs)' },
  'vec-angle': {
    explain: ['A vector has a size (magnitude) and a direction. In 2D we write it as components (x, y).',
      'The direction angle θ is measured counter-clockwise from the +x axis, from 0° to 360°.',
      'arctan(|y|/|x|) gives the reference angle in quadrant I. Then fix it for the quadrant the vector actually points into.',
      'Quadrant II: 180° − ref. Quadrant III: 180° + ref. Quadrant IV: 360° − ref.'],
    formula: ['\\theta_{\\text{ref}} = \\arctan \\frac{|y|}{|x|}', '\\text{I: } \\theta = \\theta_{\\text{ref}} \\quad \\text{II: } 180\u00b0 - \\theta_{\\text{ref}} \\quad \\text{III: } 180\u00b0 + \\theta_{\\text{ref}} \\quad \\text{IV: } 360\u00b0 - \\theta_{\\text{ref}}'] },
  'vec-components': {
    explain: ['Any 2D vector can be split into an x-component and a y-component.',
      'If the vector has magnitude A at angle θ (counter-clockwise from +x), its components are A cos θ and A sin θ.',
      'Going the other way, the magnitude comes from Pythagoras: √(x² + y²).',
      'Components carry signs: a vector pointing left has a negative x-component.'],
    formula: ['A_x = A \\cos\\theta \\qquad A_y = A \\sin\\theta', '|\\vec{A}| = \\sqrt{A_x^2 + A_y^2}'] },
  'vec-add': {
    explain: ['To add vectors, add their components: x with x, y with y.',
      'Subtracting is the same with minus signs. A − B points from the tip of B to the tip of A.',
      'If the vectors are given as magnitude and angle, convert each to components first.',
      'To aim from a turret at P at a target at T, you need the vector T − P, then its angle.'],
    formula: ['\\vec{A} + \\vec{B} = (A_x + B_x,\\ A_y + B_y)', '\\vec{A} - \\vec{B} = (A_x - B_x,\\ A_y - B_y)', '\\text{aim} = \\text{angle of } (\\vec{T} - \\vec{P})'] },
  'dot-product': {
    explain: ['The scalar (dot) product of two vectors is a single number.',
      'From components: multiply x with x, y with y, and add. From magnitudes: |A||B| cos φ, where φ is the angle between them.',
      'The dot product with a unit vector n̂ gives the component of a vector along n̂.',
      'It is zero when the vectors are perpendicular, and negative when they point more than 90° apart.'],
    formula: ['\\vec{A} \\cdot \\vec{B} = A_x B_x + A_y B_y = |\\vec{A}||\\vec{B}| \\cos\\varphi', '\\vec{v} \\cdot \\hat{n} = v_x \\cos\\theta + v_y \\sin\\theta \\qquad (\\hat{n}\\ \\text{at angle}\\ \\theta)', '\\cos\\varphi = \\frac{\\vec{A} \\cdot \\vec{B}}{|\\vec{A}||\\vec{B}|}'] },
  'const-velocity': {
    explain: ['At constant velocity, distance grows at the same rate every second.',
      'Time = distance ÷ speed. Convert to SI first: metres and metres per second.',
      'To turn km/h into m/s, divide by 3.6 (1000 m per km, 3600 s per hour).'],
    formula: ['x = vt \\qquad t = \\frac{d}{v}', '1\\,\\unit{km/h} = \\frac{1}{3.6}\\,\\unit{m/s}'] },
  'avg-velocity': {
    explain: ['Displacement is the change in position, with a sign. Distance is the total path length, always positive.',
      'Average velocity = total displacement ÷ total time. Going forward then back can give an average velocity near zero.',
      'Average speed = total distance ÷ total time. It ignores direction.',
      'Time spent waiting still counts toward the total time.'],
    formula: ['v_{\\text{avg}} = \\frac{\\Delta x}{\\Delta t} = \\frac{x_{\\text{final}} - x_{\\text{initial}}}{t_{\\text{final}} - t_{\\text{initial}}}', '\\text{speed}_{\\text{avg}} = \\frac{\\text{total distance}}{\\Delta t}'] },
  'inst-velocity': {
    explain: ['Instantaneous velocity is the velocity at one moment: the slope of the position–time graph at that time.',
      'Mathematically, it is the derivative v(t) = dx/dt.',
      'For polynomials, differentiate term by term: the power comes down and drops by one. Constants vanish.',
      'Then plug in the time you care about.'],
    formula: ['v(t) = \\frac{dx}{dt}', '\\frac{d}{dt}(c\\,t^n) = n\\,c\\,t^{n-1} \\qquad \\frac{d}{dt}(\\text{constant}) = 0'] },
  kinematics: {
    explain: ['With constant acceleration a, velocity changes by the same amount every second.',
      'Four equations link x, v₀, v, a and t. Choose the one that has your unknown and only known quantities.',
      'Burn-flip-brake: accelerate for t_f, then brake for t_f at the same rate. Each half covers ½at_f², so d = a t_f².',
      'Braking from v₀ to rest covers v₀² / (2a).'],
    formula: ['v = v_0 + at', 'x = v_0 t + \\frac{1}{2} a t^2', 'v^2 = v_0^2 + 2ax', '\\text{flip: } t_f = \\sqrt{\\frac{d}{a}} \\qquad \\text{braking: } x = \\frac{v_0^2}{2a}'] },
  'free-fall': {
    explain: ['In free fall, the only acceleration is gravity, g, pointing down. Every object falls the same way without air.',
      'From rest, the distance fallen is h = ½gt², so the time to fall h is t = √(2h/g).',
      'Different planets have different g. If g is given in ft/s², convert it (1 ft = 0.3048 m) or convert h to feet.',
      'Release delay = time until the target is below − time to fall.'],
    formula: ['h = \\frac{1}{2} g t^2 \\qquad t = \\sqrt{\\frac{2h}{g}}', '\\text{delay} = T - \\sqrt{\\frac{2h}{g}}', '1\\,\\unit{ft/s^2} = 0.3048\\,\\unit{m/s^2}'] },
  'integrate-accel': {
    explain: ['If acceleration changes with time, integrate it to get velocity, and integrate velocity to get position.',
      'For a(t) = a₀ + jt: v(t) = v₀ + a₀t + ½jt², and from rest x(t) = ½a₀t² + jt³/6.',
      'The same idea works for growth: if a plant grows at r(t) = a + bt, its height is aT + ½bT².',
      'Setting aT + ½bT² = H gives a quadratic. Use the positive root.'],
    formula: ['v(T) = v_0 + \\int_0^T a(t)\\,dt \\qquad x(T) = \\int_0^T v(t)\\,dt', 'aT + \\frac{1}{2} b T^2 = H \\;\\Rightarrow\\; T = \\frac{-a + \\sqrt{a^2 + 2bH}}{b}'] },
};

export const CALCULUS = {
  calcDeriv: { title: 'Calculus Refresher: Derivatives', unlock: 'calcDeriv', section: '3.2', type: 'inst-velocity',
    explain: ['This is a review. The derivative of a function is its instantaneous rate of change: the slope of its graph at a point.',
      'For position x(t), the derivative dx/dt is velocity. The derivative of velocity is acceleration.',
      'Power rule: d/dt (tⁿ) = n tⁿ⁻¹. Constants multiply through, sums differentiate term by term, and constants alone vanish.',
      'Example: x = 2t³ − 5t + 7 gives v = 6t² − 5.'],
    formula: ['\\frac{d}{dt}(c) = 0', '\\frac{d}{dt}(t^n) = n\\,t^{n-1}', "\\frac{d}{dt}(f + g) = f' + g'", "\\frac{d}{dt}(c f) = c f'"] },
  calcInteg: { title: 'Calculus Refresher: Integrals', unlock: 'calcInteg', section: '3.6', type: 'integrate-accel',
    explain: ['This is a review. Integration undoes differentiation: it adds up a rate over time to find the total change.',
      'The integral of acceleration over time is the change in velocity; the integral of velocity is the change in position.',
      'Power rule for integrals: ∫ tⁿ dt = tⁿ⁺¹ / (n + 1) + C. Definite integrals from 0 to T just plug in T (the C cancels).',
      'Geometrically, an integral is the area under the graph.'],
    formula: ['\\int c\\,dt = ct', '\\int t^n\\,dt = \\frac{t^{n+1}}{n+1}', '\\int_0^T (a + bt)\\,dt = aT + \\frac{1}{2} b T^2'] },
};
