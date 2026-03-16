interface BeamInput {
  span: number;
  width: number;
  depth: number;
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

export function designBeam(input: BeamInput) {
  const { span, width, depth, deadLoad, liveLoad, fck, fy, supportCondition, coverClear } = input;
  const b = width;
  const D = depth;
  const barDia = 20;
  const stirrupDia = 8;

  const effectiveDepth = D - coverClear - stirrupDia - barDia / 2;
  const selfWeight = (b / 1000) * (D / 1000) * 25; // kN/m
  const totalDead = deadLoad + selfWeight;
  const ultimateLoad = 1.5 * (totalDead + liveLoad);

  let maxMoment = 0;
  let maxShear = 0;
  let momentAtSupport = 0;

  if (supportCondition === "simply-supported") {
    maxMoment = ultimateLoad * span * span / 8;
    maxShear = ultimateLoad * span / 2;
  } else if (supportCondition === "continuous") {
    maxMoment = ultimateLoad * span * span / 10;
    momentAtSupport = ultimateLoad * span * span / 12;
    maxShear = 0.6 * ultimateLoad * span;
  } else {
    // cantilever
    maxMoment = ultimateLoad * span * span / 2;
    maxShear = ultimateLoad * span;
  }

  const checks: DesignCheck[] = [];
  const reinforcement: ReinforcementBar[] = [];

  // Check section adequacy
  const Mu = maxMoment * 1e6; // N.mm
  const Mulim = 0.138 * fck * b * effectiveDepth * effectiveDepth / 1e6;

  checks.push({
    name: "Section Adequacy",
    status: maxMoment <= Mulim ? "pass" : "fail",
    actual: parseFloat(maxMoment.toFixed(2)),
    allowable: parseFloat(Mulim.toFixed(2)),
    unit: "kN.m",
    message: maxMoment <= Mulim ? "Singly reinforced section is adequate" : "Doubly reinforced section required - increase depth",
  });

  // Tension steel (bottom)
  const term = 4.6 * Mu / (fck * b * effectiveDepth * effectiveDepth);
  const Ast = term >= 1 ? 0 : (0.5 * fck / fy) * (1 - Math.sqrt(1 - term)) * b * effectiveDepth;
  const AstMin = Math.max(0.85 * b * effectiveDepth / fy, 0.20 / 100 * b * D);

  const AstReq = Math.max(Ast, AstMin);

  // Select bar arrangement
  const { count: barCount, dia: selectedDia } = selectBars(AstReq);
  const AstProv = barCount * Math.PI / 4 * selectedDia * selectedDia;

  reinforcement.push({
    location: "Bottom (Tension)",
    diameter: selectedDia,
    count: barCount,
    area: parseFloat(AstProv.toFixed(1)),
    description: `${barCount}-T${selectedDia} (Ast = ${AstProv.toFixed(0)} mm²)`,
  });

  // Compression steel (top) - hanger bars
  const hangCount = 2;
  const hangDia = 12;
  reinforcement.push({
    location: "Top (Hanger/Compression)",
    diameter: hangDia,
    count: hangCount,
    area: parseFloat((hangCount * Math.PI / 4 * hangDia * hangDia).toFixed(1)),
    description: `${hangCount}-T${hangDia} (Hanger bars)`,
  });

  // For continuous beams - top steel at support
  if (supportCondition === "continuous") {
    const MuSupport = momentAtSupport * 1e6;
    const termS = 4.6 * MuSupport / (fck * b * effectiveDepth * effectiveDepth);
    const AstSupport = termS >= 1 ? AstReq * 0.5 : (0.5 * fck / fy) * (1 - Math.sqrt(1 - termS)) * b * effectiveDepth;
    const { count: scnt, dia: sdia } = selectBars(Math.max(AstSupport, AstMin));
    reinforcement.push({
      location: "Top at Support (Hogging)",
      diameter: sdia,
      count: scnt,
      area: parseFloat((scnt * Math.PI / 4 * sdia * sdia).toFixed(1)),
      description: `${scnt}-T${sdia} (Top reinforcement at supports)`,
    });
  }

  // Shear design
  const Vu = maxShear * 1000; // N
  const tauV = Vu / (b * effectiveDepth);
  const pt = (AstProv / (b * effectiveDepth)) * 100;
  const tauC = getTauC(fck, pt);
  const tauCMax = getTauCMax(fck);

  checks.push({
    name: "Nominal Shear Stress",
    status: tauV <= tauCMax ? "pass" : "fail",
    actual: parseFloat(tauV.toFixed(3)),
    allowable: parseFloat(tauCMax.toFixed(3)),
    unit: "N/mm²",
    message: tauV <= tauCMax ? "Nominal shear stress within max limit" : "Section size inadequate for shear",
  });

  let stirrupSpacing = 0;
  let stirrupDesc = "";

  if (tauV > tauC) {
    // Design stirrups
    const Vus = (tauV - tauC) * b * effectiveDepth; // N
    const Asv = 2 * Math.PI / 4 * stirrupDia * stirrupDia; // 2-legged
    const sv = Math.min(
      (0.87 * fy * Asv * effectiveDepth) / Vus,
      Math.min(0.75 * effectiveDepth, 300)
    );
    stirrupSpacing = Math.floor(sv / 10) * 10;
    stirrupDesc = `2L-T${stirrupDia} @ ${stirrupSpacing}mm c/c`;
  } else {
    // Nominal stirrups
    stirrupSpacing = Math.min(Math.floor(0.75 * effectiveDepth / 10) * 10, 300);
    stirrupDesc = `2L-T${stirrupDia} @ ${stirrupSpacing}mm c/c (Nominal)`;
  }

  reinforcement.push({
    location: "Shear Stirrups",
    diameter: stirrupDia,
    spacing: stirrupSpacing,
    area: parseFloat((2 * Math.PI / 4 * stirrupDia * stirrupDia).toFixed(1)),
    description: stirrupDesc,
  });

  checks.push({
    name: "Shear Reinforcement",
    status: tauV <= tauC ? "pass" : "pass",
    actual: parseFloat(tauV.toFixed(3)),
    allowable: parseFloat(tauC.toFixed(3)),
    unit: "N/mm²",
    message: tauV <= tauC ? "No shear reinforcement required; nominal provided" : `Shear stirrups: ${stirrupDesc}`,
  });

  // L/d check
  const ldRatio =
    supportCondition === "simply-supported" ? 20 :
    supportCondition === "continuous" ? 26 : 7;

  checks.push({
    name: "Deflection (l/d ratio)",
    status: (span * 1000 / effectiveDepth) <= ldRatio * 1.5 ? "pass" : "warning",
    actual: parseFloat((span * 1000 / effectiveDepth).toFixed(1)),
    allowable: ldRatio * 1.5,
    unit: "-",
    message: (span * 1000 / effectiveDepth) <= ldRatio * 1.5 ? "L/d ratio satisfactory" : "Consider increasing depth for deflection",
  });

  // Min reinforcement check
  checks.push({
    name: "Minimum Reinforcement",
    status: AstProv >= AstMin ? "pass" : "fail",
    actual: parseFloat(AstProv.toFixed(1)),
    allowable: parseFloat(AstMin.toFixed(1)),
    unit: "mm²",
    message: AstProv >= AstMin ? "Minimum reinforcement requirement satisfied" : "Increase reinforcement to meet minimum",
  });

  // SFD/BMD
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
      moment = -momentAtSupport + ultimateLoad * x * (span - x) / 2 - (maxMoment - ultimateLoad * span * span / 8) * Math.sin(Math.PI * x / span);
      moment = Math.max(0, moment);
    } else {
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
    effectiveDepth: parseFloat(effectiveDepth.toFixed(1)),
    ultimateLoad: parseFloat(ultimateLoad.toFixed(2)),
    maxMoment: parseFloat(maxMoment.toFixed(3)),
    maxShear: parseFloat(maxShear.toFixed(3)),
    reinforcement,
    checks,
    diagramPoints,
    summary: `Beam ${b}×${D}mm, L=${span}m (${supportCondition}): Mu=${maxMoment.toFixed(2)} kN.m, Vu=${maxShear.toFixed(2)} kN. Main steel: ${reinforcement[0].description}. Design as per IS456:2000.`,
  };
}

function selectBars(Ast: number): { count: number; dia: number } {
  const diameters = [12, 16, 20, 25, 32];
  for (const dia of diameters) {
    const areaPerBar = Math.PI / 4 * dia * dia;
    const count = Math.ceil(Ast / areaPerBar);
    if (count <= 8) return { count, dia };
  }
  return { count: Math.ceil(Ast / (Math.PI / 4 * 32 * 32)), dia: 32 };
}

function getTauC(fck: number, pt: number): number {
  const ptBands = [0.15, 0.25, 0.50, 0.75, 1.00, 1.25, 1.50, 2.00, 3.00];
  const tauC_values: Record<number, number[]> = {
    20: [0.28, 0.36, 0.48, 0.56, 0.62, 0.67, 0.74, 0.84, 0.92],
    25: [0.29, 0.36, 0.49, 0.57, 0.64, 0.70, 0.76, 0.88, 0.95],
    30: [0.29, 0.37, 0.50, 0.59, 0.66, 0.71, 0.78, 0.91, 0.98],
  };
  const ptCapped = Math.min(pt, 3.0);
  const fckKey = Math.max(20, Math.min(30, Math.round(fck / 5) * 5)) as keyof typeof tauC_values;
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

function getTauCMax(fck: number): number {
  if (fck <= 20) return 2.8;
  if (fck <= 25) return 3.1;
  if (fck <= 30) return 3.5;
  if (fck <= 35) return 3.7;
  return 4.0;
}
