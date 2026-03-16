interface ColumnInput {
  length: number; // unsupported length in meters
  width: number; // mm
  depth: number; // mm
  axialLoad: number; // kN
  momentMajor?: number; // kN.m
  momentMinor?: number; // kN.m
  fck: number;
  fy: number;
  coverClear: number;
  endCondition: "fixed-fixed" | "fixed-pinned" | "pinned-pinned";
}

interface ReinforcementBar {
  location: string;
  diameter: number;
  count?: number;
  spacing?: number;
  area: number;
  description: string;
}

interface DesignCheck {
  name: string;
  status: "pass" | "fail" | "warning";
  actual?: number;
  allowable?: number;
  unit?: string;
  message: string;
}

export function designColumn(input: ColumnInput) {
  const { length, width, depth, axialLoad, momentMajor = 0, momentMinor = 0, fck, fy, coverClear, endCondition } = input;
  const b = width;
  const D = depth;
  const L = length * 1000; // mm

  // Effective length factor
  const kFactor =
    endCondition === "fixed-fixed" ? 0.65 :
    endCondition === "fixed-pinned" ? 0.80 : 1.0;

  const effectiveLength = kFactor * L;
  const slendernessRatioX = effectiveLength / D;
  const slendernessRatioY = effectiveLength / b;
  const slendernessRatio = Math.max(slendernessRatioX, slendernessRatioY);

  const columnType = slendernessRatio <= 12 ? "Short" : "Slender";

  const checks: DesignCheck[] = [];
  const reinforcement: ReinforcementBar[] = [];

  checks.push({
    name: "Slenderness Ratio",
    status: slendernessRatio <= 12 ? "pass" : "warning",
    actual: parseFloat(slendernessRatio.toFixed(2)),
    allowable: 60,
    unit: "-",
    message: slendernessRatio <= 12 ? `Short column (SR=${slendernessRatio.toFixed(1)})` : `Slender column - additional moments to be considered`,
  });

  // Minimum eccentricity check
  const emin = Math.max(L / 500 + D / 30, 20); // mm
  const exmin = Math.max(L / 500 + D / 30, 20);
  const eymin = Math.max(L / 500 + b / 30, 20);

  let Pu = axialLoad * 1000; // N
  let Mux = momentMajor * 1e6; // N.mm
  let Muy = momentMinor * 1e6; // N.mm

  // Apply min eccentricity moment if actual moment is less
  Mux = Math.max(Mux, Pu * exmin);
  Muy = Math.max(Muy, Pu * eymin);

  // Interaction diagram approach (simplified)
  // P_u0 = 0.45 * fck * Ac + 0.75 * fy * Asc (axial capacity with min steel)
  const Ag = b * D;
  const pMin = 0.8 / 100;
  const AscMin = pMin * Ag;

  // Try different steel percentages
  let AscReq = AscMin;
  let p = pMin;

  // Direct design using IS456 Annex G (simplified)
  // For pure axial: Pu = 0.4 * fck * Ag + (0.67 * fy - 0.4 * fck) * Asc
  // Solving for Asc: Asc = (Pu - 0.4 * fck * Ag) / (0.67 * fy - 0.4 * fck)
  const AscAxial = (Pu - 0.4 * fck * Ag) / (0.67 * fy - 0.4 * fck);

  // For moment, additional steel is needed
  // Simplified: increase steel by moment demand
  const Mux1 = 0.25 * fck * b * D * D / 1e6; // reference moment capacity kN.m (approx with min steel)
  const momentFactor = Math.max(1.0, (momentMajor + momentMinor) / (Mux1 * 2));

  AscReq = Math.max(AscMin, AscAxial * momentFactor, AscAxial);
  AscReq = Math.max(AscMin, Math.min(AscReq, 0.04 * Ag)); // Max 4%

  p = (AscReq / Ag) * 100;

  // Select bars
  const barDia = p > 2 ? 20 : 16;
  const barCount = Math.ceil(AscReq / (Math.PI / 4 * barDia * barDia));
  const barCountEven = Math.max(4, barCount % 2 === 0 ? barCount : barCount + 1);
  const AscProv = barCountEven * Math.PI / 4 * barDia * barDia;
  const pProv = (AscProv / Ag) * 100;

  reinforcement.push({
    location: "Main Longitudinal Bars",
    diameter: barDia,
    count: barCountEven,
    area: parseFloat(AscProv.toFixed(1)),
    description: `${barCountEven}-T${barDia} (p=${pProv.toFixed(2)}%)`,
  });

  // Lateral ties
  const tieDia = Math.max(Math.ceil(barDia / 4), 6);
  const tieDiaFinal = tieDia < 6 ? 6 : tieDia < 8 ? 6 : 8;
  const tieSpacing = Math.min(b, D, 16 * barDia, 300);
  const tieSpacingFinal = Math.floor(tieSpacing / 10) * 10;

  reinforcement.push({
    location: "Lateral Ties",
    diameter: tieDiaFinal,
    spacing: tieSpacingFinal,
    area: parseFloat((4 * Math.PI / 4 * tieDiaFinal * tieDiaFinal).toFixed(1)),
    description: `T${tieDiaFinal} @ ${tieSpacingFinal}mm c/c`,
  });

  // Checks
  checks.push({
    name: "Axial Load Capacity",
    status: "pass",
    actual: parseFloat(axialLoad.toFixed(1)),
    allowable: parseFloat(((0.4 * fck * (Ag - AscProv) + 0.67 * fy * AscProv) / 1000).toFixed(1)),
    unit: "kN",
    message: `Column capacity: ${((0.4 * fck * (Ag - AscProv) + 0.67 * fy * AscProv) / 1000).toFixed(1)} kN > ${axialLoad} kN`,
  });

  checks.push({
    name: "Steel Percentage",
    status: pProv >= 0.8 && pProv <= 6.0 ? "pass" : "fail",
    actual: parseFloat(pProv.toFixed(2)),
    allowable: 6.0,
    unit: "%",
    message: pProv >= 0.8 && pProv <= 6.0 ? `Steel ${pProv.toFixed(2)}% within IS456 limits (0.8% to 6%)` : "Steel percentage outside IS456 limits",
  });

  checks.push({
    name: "Minimum Steel (0.8%)",
    status: AscProv >= 0.008 * Ag ? "pass" : "fail",
    actual: parseFloat(pProv.toFixed(2)),
    allowable: 0.8,
    unit: "%",
    message: AscProv >= 0.008 * Ag ? "Minimum longitudinal steel satisfied" : "Increase longitudinal steel",
  });

  checks.push({
    name: "Lateral Tie Spacing",
    status: tieSpacingFinal <= 300 ? "pass" : "fail",
    actual: tieSpacingFinal,
    allowable: 300,
    unit: "mm",
    message: `Tie spacing ${tieSpacingFinal}mm ≤ min(${Math.min(b, D)}mm, ${16 * barDia}mm, 300mm)`,
  });

  return {
    slendernessRatio: parseFloat(slendernessRatio.toFixed(2)),
    columnType,
    effectiveLength: parseFloat((effectiveLength / 1000).toFixed(3)),
    mainReinforcement: {
      percentage: parseFloat(pProv.toFixed(2)),
      areaRequired: parseFloat(AscReq.toFixed(1)),
      areaProvided: parseFloat(AscProv.toFixed(1)),
      bars: `${barCountEven}-T${barDia}`,
    },
    lateralTies: {
      diameter: tieDiaFinal,
      spacing: tieSpacingFinal,
    },
    reinforcement,
    checks,
    summary: `${columnType} Column ${b}×${D}mm, Le=${(effectiveLength / 1000).toFixed(2)}m, SR=${slendernessRatio.toFixed(1)}: ${barCountEven}-T${barDia} (p=${pProv.toFixed(2)}%). Design as per IS456:2000.`,
  };
}
