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
};

