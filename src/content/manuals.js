// Training Manual text per problem type (SPEC §8). Worked examples come from the generators.
export const MANUALS = {
  'unit-volume': {
    explain: ['A unit is an agreed-upon amount of something. Volume measures how much space a liquid takes up.',
      'To convert, multiply by a conversion factor: a fraction equal to 1, such as (29.5735 mL / 1 fl oz).',
      'Arrange the factor so the unit you have cancels and the unit you want remains.',
      'If both units are unfamiliar, go through millilitres: first convert to mL, then from mL to the target.'],
    formula: 'amount_new = amount_old × (mL per old unit) ÷ (mL per new unit)\n1 L = 1000 mL   1 cL = 10 mL   1 fl oz = 29.5735 mL\n1 cup = 236.588 mL   1 tbsp = 14.7868 mL   1 tsp = 4.92892 mL' },
  density: {
    explain: ['Density (ρ, "rho") is mass per unit volume: how much stuff is packed into each millilitre.',
      'If you know any two of mass, volume and density, you can find the third.',
      '1 g/mL is the same as 1 g/cm³, which equals 1000 kg/m³ (1 mL = 1 cm³).',
      'Convert everything to matching units before dividing or multiplying.'],
    formula: 'ρ = m / V     m = ρV     V = m / ρ\n1 g/mL = 1 g/cm³ = 1000 kg/m³' },
  'unit-length': {
    explain: ['Length can be measured in metric units (mm, cm, m) or US customary units (in, ft, yd).',
      'Metric units differ by powers of ten. Customary units have odd factors: 12 inches in a foot, 3 feet in a yard.',
      'The inch is defined as exactly 2.54 cm, which links the two systems.'],
    formula: '1 in = 2.54 cm   1 ft = 30.48 cm   1 yd = 91.44 cm\n1 m = 100 cm   1 cm = 10 mm' },
  'unit-rate': {
    explain: ['A rate tells you how fast something changes, for example millimetres of growth per minute.',
      'Time to reach a target = distance to cover ÷ rate. This only works if the units match.',
      'Convert both the length and the time part of the rate. A rate in cm/h must become mm/min if the height is in mm and you want minutes.',
      'Check your answer: does the plant grow about that much in that time?'],
    formula: 't = H / r\nr in mm/min = r in (length/time) × (mm per length unit) ÷ (min per time unit)' },
  dimensional: {
    explain: ['Every physical quantity has dimensions built from mass [M], length [L] and time [T].',
      'An equation can only be correct if both sides have the same dimensions. Pure numbers like ½ or 2π have no dimensions.',
      'To find an unknown exponent, write the dimensions of each side and match the power of M, L and T one at a time.',
      'Speed is [L T⁻¹], acceleration [L T⁻²], force [M L T⁻²], energy [M L² T⁻²].'],
    formula: '[v] = L T⁻¹   [a] = L T⁻²   [F] = M L T⁻²   [E] = M L² T⁻²\n[P] = M L² T⁻³   [p] = M L T⁻¹   [ρ] = M L⁻³   [f] = T⁻¹' },
  fermi: {
    explain: ['A Fermi estimate gets the order of magnitude right with rough numbers and simple reasoning.',
      'Break the question into factors you can guess: how many people, how often, how much each time.',
      'Round each factor to one significant figure and multiply. Errors tend to cancel out.',
      'Being within a factor of 2 or 3 is a good estimate. Being off by 1000 means a factor was wrong.'],
    formula: 'estimate = (count) × (rate) × (time)\nscore = |log₁₀(guess / reference)|   (0.3 ≈ a factor of 2)' },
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
    formula: 'θ_ref = arctan(|y| / |x|)\nI: θ = ref   II: 180° − ref   III: 180° + ref   IV: 360° − ref' },
  'vec-components': {
    explain: ['Any 2D vector can be split into an x-component and a y-component.',
      'If the vector has magnitude A at angle θ (counter-clockwise from +x), its components are A cos θ and A sin θ.',
      'Going the other way, the magnitude comes from Pythagoras: √(x² + y²).',
      'Components carry signs: a vector pointing left has a negative x-component.'],
    formula: 'Aₓ = A cos θ    A_y = A sin θ\n|A| = √(Aₓ² + A_y²)' },
  'vec-add': {
    explain: ['To add vectors, add their components: x with x, y with y.',
      'Subtracting is the same with minus signs. A − B points from the tip of B to the tip of A.',
      'If the vectors are given as magnitude and angle, convert each to components first.',
      'To aim from a turret at P at a target at T, you need the vector T − P, then its angle.'],
    formula: 'A + B = (Aₓ + Bₓ, A_y + B_y)\nA − B = (Aₓ − Bₓ, A_y − B_y)\naim = angle of (T − P)' },
  'dot-product': {
    explain: ['The scalar (dot) product of two vectors is a single number.',
      'From components: multiply x with x, y with y, and add. From magnitudes: |A||B| cos φ, where φ is the angle between them.',
      'The dot product with a unit vector n̂ gives the component of a vector along n̂.',
      'It is zero when the vectors are perpendicular, and negative when they point more than 90° apart.'],
    formula: 'A · B = AₓBₓ + A_yB_y = |A||B| cos φ\nv · n̂ = vₓ cos θ + v_y sin θ   (n̂ at angle θ)\ncos φ = (A · B) / (|A||B|)' },
  'const-velocity': {
    explain: ['At constant velocity, distance grows at the same rate every second.',
      'Time = distance ÷ speed. Convert to SI first: metres and metres per second.',
      'To turn km/h into m/s, divide by 3.6 (1000 m per km, 3600 s per hour).'],
    formula: 'x = v t     t = d / v\n1 km/h = 1/3.6 m/s' },
  'avg-velocity': {
    explain: ['Displacement is the change in position, with a sign. Distance is the total path length, always positive.',
      'Average velocity = total displacement ÷ total time. Going forward then back can give an average velocity near zero.',
      'Average speed = total distance ÷ total time. It ignores direction.',
      'Time spent waiting still counts toward the total time.'],
    formula: 'v_avg = Δx / Δt = (x_final − x_initial) / (t_final − t_initial)\nspeed_avg = total distance / Δt' },
  'inst-velocity': {
    explain: ['Instantaneous velocity is the velocity at one moment: the slope of the position–time graph at that time.',
      'Mathematically, it is the derivative v(t) = dx/dt.',
      'For polynomials, differentiate term by term: the power comes down and drops by one. Constants vanish.',
      'Then plug in the time you care about.'],
    formula: 'v(t) = dx/dt\nd/dt (c tⁿ) = n c tⁿ⁻¹    d/dt (constant) = 0' },
  kinematics: {
    explain: ['With constant acceleration a, velocity changes by the same amount every second.',
      'Four equations link x, v₀, v, a and t. Choose the one that has your unknown and only known quantities.',
      'Burn-flip-brake: accelerate for t_f, then brake for t_f at the same rate. Each half covers ½at_f², so d = a t_f².',
      'Braking from v₀ to rest covers v₀² / (2a).'],
    formula: 'v = v₀ + at\nx = v₀t + ½at²\nv² = v₀² + 2ax\nflip: t_f = √(d/a)     braking: x = v₀² / (2a)' },
  'free-fall': {
    explain: ['In free fall, the only acceleration is gravity, g, pointing down. Every object falls the same way without air.',
      'From rest, the distance fallen is h = ½gt², so the time to fall h is t = √(2h/g).',
      'Different planets have different g. If g is given in ft/s², convert it (1 ft = 0.3048 m) or convert h to feet.',
      'Release delay = time until the target is below − time to fall.'],
    formula: 'h = ½ g t²     t = √(2h / g)\ndelay = T − √(2h / g)\n1 ft/s² = 0.3048 m/s²' },
  'integrate-accel': {
    explain: ['If acceleration changes with time, integrate it to get velocity, and integrate velocity to get position.',
      'For a(t) = a₀ + jt: v(t) = v₀ + a₀t + ½jt², and from rest x(t) = ½a₀t² + jt³/6.',
      'The same idea works for growth: if a plant grows at r(t) = a + bt, its height is aT + ½bT².',
      'Setting aT + ½bT² = H gives a quadratic. Use the positive root.'],
    formula: 'v(T) = v₀ + ∫₀ᵀ a(t) dt     x(T) = ∫₀ᵀ v(t) dt\naT + ½bT² = H  ⇒  T = (−a + √(a² + 2bH)) / b' },
};

export const CALCULUS = {
  calcDeriv: { title: 'Calculus Refresher: Derivatives', unlock: 'calcDeriv', section: '3.2', type: 'inst-velocity',
    explain: ['This is a review. The derivative of a function is its instantaneous rate of change: the slope of its graph at a point.',
      'For position x(t), the derivative dx/dt is velocity. The derivative of velocity is acceleration.',
      'Power rule: d/dt (tⁿ) = n tⁿ⁻¹. Constants multiply through, sums differentiate term by term, and constants alone vanish.',
      'Example: x = 2t³ − 5t + 7 gives v = 6t² − 5.'],
    formula: 'd/dt (c) = 0\nd/dt (tⁿ) = n tⁿ⁻¹\nd/dt (f + g) = f′ + g′\nd/dt (c f) = c f′' },
  calcInteg: { title: 'Calculus Refresher: Integrals', unlock: 'calcInteg', section: '3.6', type: 'integrate-accel',
    explain: ['This is a review. Integration undoes differentiation: it adds up a rate over time to find the total change.',
      'The integral of acceleration over time is the change in velocity; the integral of velocity is the change in position.',
      'Power rule for integrals: ∫ tⁿ dt = tⁿ⁺¹ / (n + 1) + C. Definite integrals from 0 to T just plug in T (the C cancels).',
      'Geometrically, an integral is the area under the graph.'],
    formula: '∫ c dt = ct\n∫ tⁿ dt = tⁿ⁺¹/(n+1)\n∫₀ᵀ (a + bt) dt = aT + ½bT²' },
};
