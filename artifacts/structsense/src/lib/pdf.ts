import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export function exportDesignToPDF(
  title: string,
  inputs: Record<string, any>,
  results: any
) {
  const doc = new jsPDF();
  
  // Header
  doc.setFontSize(20);
  doc.setTextColor(15, 30, 60);
  doc.text(`StructSense Design Report: ${title}`, 14, 22);
  
  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30);
  
  // Inputs Section
  doc.setFontSize(14);
  doc.setTextColor(30, 30, 30);
  doc.text("Design Inputs", 14, 45);
  
  const inputRows = Object.entries(inputs).map(([k, v]) => [
    k.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()),
    String(v)
  ]);
  
  autoTable(doc, {
    startY: 50,
    head: [["Parameter", "Value"]],
    body: inputRows,
    theme: "grid",
    headStyles: { fillColor: [37, 99, 235] },
    styles: { font: "helvetica", fontSize: 10 },
  });
  
  // Checks Section
  if (results.checks && results.checks.length > 0) {
    const finalY = (doc as any).lastAutoTable.finalY + 15;
    doc.text("Design Checks", 14, finalY);
    
    const checkRows = results.checks.map((c: any) => [
      c.name,
      c.status.toUpperCase(),
      c.actual?.toFixed(2) || "-",
      c.allowable?.toFixed(2) || "-",
      c.unit || "-",
      c.message
    ]);
    
    autoTable(doc, {
      startY: finalY + 5,
      head: [["Check", "Status", "Actual", "Allowable", "Unit", "Message"]],
      body: checkRows,
      theme: "grid",
      headStyles: { fillColor: [37, 99, 235] },
      styles: { font: "helvetica", fontSize: 9 },
      didParseCell: function(data) {
        if (data.section === 'body' && data.column.index === 1) {
          if (data.cell.raw === 'PASS') data.cell.styles.textColor = [22, 163, 74];
          if (data.cell.raw === 'FAIL') data.cell.styles.textColor = [220, 38, 38];
          if (data.cell.raw === 'WARNING') data.cell.styles.textColor = [217, 119, 6];
        }
      }
    });
  }

  // Reinforcement Section
  if (results.reinforcement && results.reinforcement.length > 0) {
    const finalY = (doc as any).lastAutoTable.finalY + 15;
    doc.text("Reinforcement Details", 14, finalY);
    
    const reinfRows = results.reinforcement.map((r: any) => [
      r.location,
      `${r.diameter} mm`,
      r.count ? `${r.count} bars` : (r.spacing ? `@ ${r.spacing} c/c` : '-'),
      `${r.area.toFixed(2)} mm²`,
      r.description
    ]);
    
    autoTable(doc, {
      startY: finalY + 5,
      head: [["Location", "Diameter", "Count/Spacing", "Area", "Description"]],
      body: reinfRows,
      theme: "grid",
      headStyles: { fillColor: [37, 99, 235] },
      styles: { font: "helvetica", fontSize: 9 },
    });
  }

  // Save the PDF
  doc.save(`StructSense_${title.replace(/\s+/g, '_')}.pdf`);
}
