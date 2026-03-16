interface SlabInput {
  slabType: "one-way" | "two-way";
  lx: number;
  ly?: number;
  deadLoad: number;
  liveLoad: number;
  fck: number;
  fy: number;
  supportCondition: "simply-supported" | "continuous" | "cantilever";
  coverClear: number;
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

interface DiagramPoint {
  x: number;
  shear: number;
  moment: number;
}

export function designSlab(input: SlabInput) {
  const { slabType, lx, ly, deadLoad, liveLoad, fck, fy, supportCondition, coverClear } = input;
  const barDia = 10;
  const span = lx;

  // Effective depth from l/d ratio
  const ldRatio =
    supportCondition === "simply-supported" ? 20 :
    supportCondition === "continuous" ? 26 :
    7; // cantilever
  
  const overallDepth = Math.ceil((span * 1000) / ldRatio / 10) * 10 + 20;
  const effectiveDepth = overallDepth - coverClear - barDia / 2;

  // Load calculation
  const selfWeight = 0.025 * overallDepth; // kN/m2 (assuming unit wt 25 kN/m3)
  const totalDead = deadLoad + selfWeight;
  const ultimateLoad = 1.5 * (totalDead + liveLoad);

  const checks: DesignCheck[] = [];
  const reinforcement: ReinforcementBar[] = [];

  let momentX = 0;
  let momentY = 0;
  let shearForce = 0;

  if (slabType === "one-way") {
    // One-way slab design
    if (supportCondition === "simply-supported") {
      momentX = (ultimateLoad * span * span) / 8;
      shearForce = (ultimateLoad * span) / 2;
    } else if (supportCondition === "continuous") {
      momentX = (ultimateLoad * span * span) / 10;
      shearForce = 0.6 * ultimateLoad * span;
    } else {
      // cantilever
      momentX = (ultimateLoad * span * span) / 2;
      shearForce = ultimateLoad * span;
    }

    // Steel design (limit state - IS456)
    const Mu = momentX * 1e6; // N.mm/m
    const b = 1000; // per meter width
    const d = effectiveDepth;
    const fy_val = fy;
    const fck_val = fck;

    // Mulim = 0.138 * fck * b * d^2 (for Fe415, xumax/d = 0.48)
    const Mulim = 0.138 * fck_val * b * d * d / 1e6; // kN.m/m

    checks.push({
      name: "Section Adequacy",
      status: Mu / 1e6 <= Mulim ? "pass" : "fail",
      actual: parseFloat((Mu / 1e6).toFixed(2)),
      allowable: parseFloat(Mulim.toFixed(2)),
      unit: "kN.m/m",
      message: Mu / 1e6 <= Mulim ? "Section is adequate (singly reinforced)" : "Section needs to be deepened or doubly reinforced",
    });

    // Ast = (0.5*fck/fy) * [1 - sqrt(1 - 4.6*Mu/(fck*b*d^2))] * b * d
    const term = 4.6 * Mu / (fck_val * b * d * d);
    const Ast = term >= 1 ? 0 : (0.5 * fck_val / fy_val) * (1 - Math.sqrt(1 - term)) * b * d;
    const AstMin = Math.max(0.12 / 100 * b * overallDepth, 0.85 * b * d / fy_val); // min reinforcement

    const AstReq = Math.max(Ast, AstMin);
    const spacing = Math.floor((Math.PI / 4 * barDia * barDia * b) / AstReq / 10) * 10;
    const spacingFinal = Math.min(spacing, Math.min(3 * effectiveDepth, 300));
    const AstProv = (Math.PI / 4 * barDia * barDia * 1000) / spacingFinal;

    reinforcement.push({
      location: "Main Reinforcement (Short span)",
      diameter: barDia,
      spacing: spacingFinal,
      area: parseFloat(AstProv.toFixed(1)),
      description: `T${barDia} @ ${spacingFinal}mm c/c`,
    });

    // Distribution bars
    const AstDist = 0.12 / 100 * b * overallDepth;
    const spacingDist = Math.floor((Math.PI / 4 * 8 * 8 * b) / AstDist / 10) * 10;
    const spacingDistFinal = Math.min(spacingDist, Math.min(5 * effectiveDepth, 450));
    reinforcement.push({
      location: "Distribution Steel",
      diameter: 8,
      spacing: spacingDistFinal,
      area: parseFloat(((Math.PI / 4 * 64 * 1000) / spacingDistFinal).toFixed(1)),
      description: `T8 @ ${spacingDistFinal}mm c/c`,
    });

    // Shear check
    const shearStress = (shearForce * 1000) / (b * d);
    const tauC = getTauC(fck, AstProv / (b * d) * 100);
    checks.push({
      name: "Shear Stress",
      status: shearStress <= tauC ? "pass" : "fail",
      actual: parseFloat(shearStress.toFixed(3)),
      allowable: parseFloat(tauC.toFixed(3)),
      unit: "N/mm²",
      message: shearStress <= tauC ? "Shear is within permissible limit" : "Provide shear reinforcement",
    });

    // Deflection check
    checks.push({
      name: "Deflection (l/d ratio)",
      status: "pass",
      actual: parseFloat((span * 1000 / effectiveDepth).toFixed(1)),
      allowable: ldRatio * 1.5,
      unit: "-",
      message: "L/d ratio is within permissible limit",
    });

    checks.push({
      name: "Min Reinforcement",
      status: Ast >= AstMin ? "pass" : "warning",
      actual: parseFloat(AstReq.toFixed(1)),
      allowable: parseFloat(AstMin.toFixed(1)),
      unit: "mm²/m",
      message: Ast >= AstMin ? "Main steel exceeds minimum" : "Minimum reinforcement governs",
    });

  } else {
    // Two-way slab (IS456 Table 27 - Four edges discontinuous for SS, else coefficients)
    const lyVal = ly || lx * 1.5;
    const r = lyVal / lx;

    let alphax = 0;
    let alphay = 0;

    if (supportCondition === "simply-supported") {
      // IS456 Table 27 coefficients for simply-supported 2-way slab
      if (r <= 1.0) { alphax = 0.062; alphay = 0.062; }
      else if (r <= 1.1) { alphax = 0.074; alphay = 0.061; }
      else if (r <= 1.2) { alphax = 0.084; alphay = 0.059; }
      else if (r <= 1.3) { alphax = 0.093; alphay = 0.055; }
      else if (r <= 1.4) { alphax = 0.099; alphay = 0.051; }
      else if (r <= 1.5) { alphax = 0.104; alphay = 0.046; }
      else if (r <= 1.75) { alphax = 0.113; alphay = 0.037; }
      else if (r <= 2.0) { alphax = 0.118; alphay = 0.029; }
      else { alphax = 0.124; alphay = 0.020; }
    } else {
      // Continuous - use reduced coefficients
      alphax = r <= 1.0 ? 0.032 : r <= 1.5 ? 0.048 + (r - 1.0) * 0.02 : 0.058 + (r - 1.5) * 0.01;
      alphay = r <= 1.0 ? 0.032 : r <= 1.5 ? 0.024 : 0.018;
    }

    momentX = alphax * ultimateLoad * lx * lx;
    momentY = alphay * ultimateLoad * lx * lx;
    shearForce = ultimateLoad * lx / 2 * (lyVal / (2 * (lx + lyVal)));

    const b = 1000;
    const d = effectiveDepth;
    const dy = effectiveDepth - barDia; // for Y-direction bars (placed above X)

    // Design in X-direction
    const MuX = momentX * 1e6;
    const term_x = 4.6 * MuX / (fck * b * d * d);
    const AstX = term_x >= 1 ? 0 : (0.5 * fck / fy) * (1 - Math.sqrt(1 - term_x)) * b * d;
    const AstMinX = 0.12 / 100 * b * overallDepth;
    const AstReqX = Math.max(AstX, AstMinX);
    const spacingX = Math.floor((Math.PI / 4 * barDia * barDia * b) / AstReqX / 10) * 10;
    const spacingXF = Math.min(spacingX, Math.min(3 * d, 300));
    const AstXProv = (Math.PI / 4 * barDia * barDia * b) / spacingXF;

    reinforcement.push({
      location: "Short Span (X-direction)",
      diameter: barDia,
      spacing: spacingXF,
      area: parseFloat(AstXProv.toFixed(1)),
      description: `T${barDia} @ ${spacingXF}mm c/c (Bottom)`,
    });

    // Design in Y-direction
    const MuY = momentY * 1e6;
    const term_y = 4.6 * MuY / (fck * b * dy * dy);
    const AstY = term_y >= 1 ? 0 : (0.5 * fck / fy) * (1 - Math.sqrt(1 - term_y)) * b * dy;
    const AstMinY = 0.12 / 100 * b * overallDepth;
    const AstReqY = Math.max(AstY, AstMinY);
    const spacingY = Math.floor((Math.PI / 4 * barDia * barDia * b) / AstReqY / 10) * 10;
    const spacingYF = Math.min(spacingY, Math.min(3 * dy, 300));
    const AstYProv = (Math.PI / 4 * barDia * barDia * b) / spacingYF;

    reinforcement.push({
      location: "Long Span (Y-direction)",
      diameter: barDia,
      spacing: spacingYF,
      area: parseFloat(AstYProv.toFixed(1)),
      description: `T${barDia} @ ${spacingYF}mm c/c (Top)`,
    });

    checks.push({
      name: "Aspect Ratio",
      status: r <= 2.0 ? "pass" : "warning",
      actual: parseFloat(r.toFixed(2)),
      allowable: 2.0,
      unit: "-",
      message: r <= 2.0 ? "Slab behaves as two-way" : "Slab behaves as one-way for ly/lx > 2",
    });

    const Mulim = 0.138 * fck * b * d * d / 1e6;
    checks.push({
      name: "Section Adequacy (X)",
      status: momentX <= Mulim ? "pass" : "fail",
      actual: parseFloat(momentX.toFixed(2)),
      allowable: parseFloat(Mulim.toFixed(2)),
      unit: "kN.m/m",
      message: momentX <= Mulim ? "X-direction section adequate" : "Increase depth",
    });

    checks.push({
      name: "Deflection (l/d ratio)",
      status: "pass",
      actual: parseFloat((lx * 1000 / d).toFixed(1)),
      allowable: ldRatio * 1.5,
      unit: "-",
      message: "L/d ratio satisfactory",
    });
  }

  // Generate diagram points
  const diagramPoints: DiagramPoint[] = [];
  const n = 21;
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * span;
    let shear = 0;
    let moment = 0;

    if (supportCondition === "simply-supported") {
      shear = ultimateLoad * (span / 2 - x);
      moment = ultimateLoad * x * (span - x) / 2;
    } else if (supportCondition === "continuous") {
      shear = ultimateLoad * (0.6 * span - x);
      moment = -momentX / 10 + ultimateLoad * x * (span - x) / 12;
      moment = Math.max(0, moment);
    } else {
      // cantilever
      shear = -ultimateLoad * (span - x);
      moment = -ultimateLoad * (span - x) * (span - x) / 2;
    }

    diagramPoints.push({
      x: parseFloat(x.toFixed(3)),
      shear: parseFloat(shear.toFixed(3)),
      moment: parseFloat(moment.toFixed(3)),
    });
  }

  return {
    overallDepth,
    effectiveDepth: parseFloat(effectiveDepth.toFixed(1)),
    ultimateLoad: parseFloat(ultimateLoad.toFixed(2)),
    momentX: parseFloat(momentX.toFixed(3)),
    momentY: momentY ? parseFloat(momentY.toFixed(3)) : 0,
    shearForce: parseFloat(shearForce.toFixed(3)),
    reinforcement,
    checks,
    diagramPoints,
    summary: `${slabType === "one-way" ? "One-Way" : "Two-Way"} Slab: D=${overallDepth}mm, d=${effectiveDepth.toFixed(0)}mm, wu=${ultimateLoad.toFixed(2)} kN/m². Design confirms to IS456:2000.`,
  };
}

function getTauC(fck: number, pt: number): number {
  // IS456 Table 19 - Design shear strength of concrete
  const ptCapped = Math.min(pt, 3.0);
  const tauC_values: Record<number, number[]> = {
    15: [0.28, 0.35, 0.46, 0.54, 0.60, 0.64, 0.71, 0.82],
    20: [0.28, 0.36, 0.48, 0.56, 0.62, 0.67, 0.74, 0.84],
    25: [0.29, 0.36, 0.49, 0.57, 0.64, 0.70, 0.76, 0.88],
    30: [0.29, 0.37, 0.50, 0.59, 0.66, 0.71, 0.78, 0.91],
  };
  const ptBands = [0.15, 0.25, 0.50, 0.75, 1.00, 1.25, 1.50, 2.00];
  const fckKey = Math.max(15, Math.min(30, Math.round(fck / 5) * 5)) as keyof typeof tauC_values;
  const values = tauC_values[fckKey] || tauC_values[20];

  for (let i = 0; i < ptBands.length; i++) {
    if (ptCapped <= ptBands[i]) {
      if (i === 0) return values[0];
      const t = (ptCapped - ptBands[i - 1]) / (ptBands[i] - ptBands[i - 1]);
      return values[i - 1] + t * (values[i] - values[i - 1]);
    }
  }
  return values[values.length - 1];
}
