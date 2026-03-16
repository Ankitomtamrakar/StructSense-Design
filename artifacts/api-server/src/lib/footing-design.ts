interface FootingInput {
  columnWidth: number; // mm
  columnDepth: number; // mm
  axialLoad: number; // kN
  momentX?: number; // kN.m
  momentY?: number; // kN.m
  bearingCapacity: number; // kN/m2
  fck: number;
  fy: number;
  coverClear: number;
  depthFooting: number; // m (depth below GL)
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

export function designFooting(input: FootingInput) {
  const { columnWidth, columnDepth, axialLoad, momentX = 0, momentY = 0, bearingCapacity, fck, fy, coverClear, depthFooting } = input;
  const a = columnWidth / 1000; // m
  const b_col = columnDepth / 1000; // m

  const checks: DesignCheck[] = [];
  const reinforcement: ReinforcementBar[] = [];

  // Net SBC = SBC - weight of soil and footing (approx 20% of SBC)
  const gammaSoil = 18; // kN/m3 unit weight of soil
  const gammaConc = 25; // kN/m3
  const wt_soil_footing = gammaSoil * depthFooting; // kN/m2
  const netSBC = bearingCapacity - wt_soil_footing;

  // Area required
  const P = axialLoad; // kN (working load = factored / 1.5)
  const P_working = P / 1.5;
  const Areq = P_working / netSBC;

  // Footing dimensions (square footing unless moments govern)
  let B = Math.ceil(Math.sqrt(Areq) * 100) / 100; // m

  // If moments, make rectangular
  if (momentX > 0 || momentY > 0) {
    // For eccentrically loaded footing, increase size
    B = Math.ceil(Math.sqrt(Areq * 1.2) * 100) / 100;
  }

  // Round to nearest 100mm
  B = Math.ceil(B * 10) / 10;
  const L = B; // square footing

  const AstProv_area = B * L;

  // Net soil pressure
  const netPressure = P_working / AstProv_area;
  const grossPressure = netPressure + wt_soil_footing;

  // Factored load for design
  const Pu = P; // already factored

  // Depth of footing (punching/bending governs)
  // From bending moment perspective
  const barDia = 12;
  const Mx_footing = netPressure * L * (B - b_col) * (B - b_col) / 8; // kN.m (per meter width actually for full footing)
  // More accurate: Mu = wu * L * ((B-b)/2)^2 / 2
  const wu_footing = netPressure * 1.5; // factored soil pressure
  const proj_x = (B - a) / 2; // m
  const proj_y = (L - b_col) / 2; // m

  const Mu_x = wu_footing * L * proj_x * proj_x / 2; // kN.m
  const Mu_y = wu_footing * B * proj_y * proj_y / 2; // kN.m

  // Required depth from bending
  // d = sqrt(Mu / (0.138 * fck * b))
  const d_bending_x = Math.sqrt(Mu_x * 1e6 / (0.138 * fck * L * 1000));
  const d_bending_y = Math.sqrt(Mu_y * 1e6 / (0.138 * fck * B * 1000));
  const d_bending = Math.max(d_bending_x, d_bending_y);

  // Required depth from punching shear
  // Vp = Pu - wu * (a+d)(b+d)
  // Vp / [2*(a+b+2d)*d] <= 0.25*sqrt(fck)
  // This is iterative - use approximation
  const tauP = 0.25 * Math.sqrt(fck);
  // Vp ≈ Pu (simplified)
  const d_punching = Math.sqrt(Pu * 1000 / (4 * tauP * Math.sqrt(a * b_col) * 1000)); // mm approx

  const effectiveDepth = Math.max(d_bending, d_punching, 200) * 1.1;
  const effectiveDepthFinal = Math.ceil(effectiveDepth / 10) * 10;
  const overallDepth = Math.ceil((effectiveDepthFinal + coverClear + barDia / 2) / 50) * 50;
  const d_final = overallDepth - coverClear - barDia / 2;

  // Reinforcement in X direction (bottom, spanning in X)
  const AstX = Math.max(
    (0.5 * fck / fy) * (1 - Math.sqrt(1 - 4.6 * Mu_x * 1e6 / (fck * L * 1000 * d_final * d_final))) * L * 1000 * d_final,
    0.12 / 100 * B * 1000 * overallDepth
  );
  const spacingX = Math.floor((Math.PI / 4 * barDia * barDia * B * 1000) / AstX / 10) * 10;
  const spacingXF = Math.min(spacingX, Math.min(3 * d_final, 300));
  const AstXProv = (Math.PI / 4 * barDia * barDia * B * 1000) / spacingXF;

  reinforcement.push({
    location: "Bottom - X direction",
    diameter: barDia,
    spacing: spacingXF,
    area: parseFloat(AstXProv.toFixed(1)),
    description: `T${barDia} @ ${spacingXF}mm c/c (Across L=${L.toFixed(2)}m)`,
  });

  // Reinforcement in Y direction
  const AstY = Math.max(
    (0.5 * fck / fy) * (1 - Math.sqrt(1 - 4.6 * Mu_y * 1e6 / (fck * B * 1000 * d_final * d_final))) * B * 1000 * d_final,
    0.12 / 100 * L * 1000 * overallDepth
  );
  const spacingY = Math.floor((Math.PI / 4 * barDia * barDia * L * 1000) / AstY / 10) * 10;
  const spacingYF = Math.min(spacingY, Math.min(3 * d_final, 300));
  const AstYProv = (Math.PI / 4 * barDia * barDia * L * 1000) / spacingYF;

  reinforcement.push({
    location: "Bottom - Y direction",
    diameter: barDia,
    spacing: spacingYF,
    area: parseFloat(AstYProv.toFixed(1)),
    description: `T${barDia} @ ${spacingYF}mm c/c (Across B=${B.toFixed(2)}m)`,
  });

  // CHECKS
  checks.push({
    name: "Soil Pressure",
    status: netPressure <= netSBC ? "pass" : "fail",
    actual: parseFloat(netPressure.toFixed(2)),
    allowable: parseFloat(netSBC.toFixed(2)),
    unit: "kN/m²",
    message: netPressure <= netSBC ? "Soil pressure within allowable limit" : "Increase footing dimensions",
  });

  // Punching shear check
  const dp = d_final;
  const b0 = 2 * (columnWidth + dp) + 2 * (columnDepth + dp); // mm perimeter
  const Vpunching = Pu * 1000 - wu_footing * ((columnWidth + dp) / 1000) * ((columnDepth + dp) / 1000) * 1000;
  const tauPunching = Vpunching / (b0 * dp);
  const tauPmax = 0.25 * Math.sqrt(fck);

  checks.push({
    name: "Punching Shear",
    status: tauPunching <= tauPmax ? "pass" : "fail",
    actual: parseFloat(tauPunching.toFixed(3)),
    allowable: parseFloat(tauPmax.toFixed(3)),
    unit: "N/mm²",
    message: tauPunching <= tauPmax ? "Punching shear check satisfactory" : "Increase footing depth for punching shear",
  });

  // One-way shear check (critical at d from face of column)
  const shearCritDist = proj_x - d_final / 1000;
  const V1way = wu_footing * L * Math.max(shearCritDist, 0);
  const tau1way = V1way * 1000 / (L * 1000 * dp);
  const tauCone_way = 0.34 * Math.sqrt(fck);

  checks.push({
    name: "One-way Shear",
    status: tau1way <= tauCone_way ? "pass" : "warning",
    actual: parseFloat(tau1way.toFixed(3)),
    allowable: parseFloat(tauCone_way.toFixed(3)),
    unit: "N/mm²",
    message: tau1way <= tauCone_way ? "One-way shear satisfactory" : "Consider increasing depth",
  });

  const pProv = (AstXProv / (L * 1000 * d_final)) * 100;
  checks.push({
    name: "Minimum Reinforcement",
    status: pProv >= 0.12 ? "pass" : "fail",
    actual: parseFloat(pProv.toFixed(3)),
    allowable: 0.12,
    unit: "%",
    message: pProv >= 0.12 ? "Minimum reinforcement satisfied" : "Increase steel to meet 0.12%",
  });

  return {
    footingSize: {
      length: parseFloat(L.toFixed(2)),
      width: parseFloat(B.toFixed(2)),
      depth: overallDepth,
    },
    netSoilPressure: parseFloat(netPressure.toFixed(2)),
    grossSoilPressure: parseFloat(grossPressure.toFixed(2)),
    bending: {
      momentX: parseFloat(Mu_x.toFixed(3)),
      momentY: parseFloat(Mu_y.toFixed(3)),
    },
    reinforcement,
    checks,
    summary: `Isolated Footing ${L.toFixed(2)}×${B.toFixed(2)}×${overallDepth/1000}m: Net pressure=${netPressure.toFixed(2)} kN/m² ≤ ${netSBC.toFixed(2)} kN/m². Design as per IS456:2000.`,
  };
}
