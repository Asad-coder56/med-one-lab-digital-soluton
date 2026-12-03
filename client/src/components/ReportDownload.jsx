import { useState } from 'react';
import { FileDown, Loader2 } from 'lucide-react';
import { toast } from './Toast.jsx';

export default function ReportDownload({
  reportCode = '',
  patientName = '',
  testName = '',
  doctorName = '',
  notes = '',
  status = '',
  date = '',
  label = 'Summary PDF',
  className = '',
}) {
  const [loading, setLoading] = useState(false);

  const handleDownload = async () => {
    setLoading(true);
    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

      // Header bar
      doc.setFillColor(10, 36, 99);
      doc.rect(0, 0, 210, 34, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text('MED-ONE LAB DIGITAL', 15, 15);
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.text('24-Kamran Block, Wahdat Road, Allama Iqbal Town, Lahore | 0321 4790619', 15, 24);

      // Document title
      doc.setTextColor(10, 36, 99);
      doc.setFontSize(15);
      doc.setFont('helvetica', 'bold');
      doc.text('Diagnostic Report / Booking Summary', 15, 48);

      // Info panel
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(15, 55, 180, 36, 3, 3, 'F');
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(15, 55, 180, 36, 3, 3, 'D');

      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.setFont('helvetica', 'normal');
      doc.text('Reference / Code', 20, 63);
      doc.text('Patient Name', 80, 63);
      doc.text('Date', 150, 63);

      doc.setFontSize(10.5);
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.text(String(reportCode || 'N/A').slice(0, 24), 20, 70);
      doc.text(String(patientName || 'N/A').slice(0, 28), 80, 70);
      doc.text(String(date ? new Date(date).toLocaleDateString() : new Date().toLocaleDateString()), 150, 70);

      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.setFont('helvetica', 'normal');
      doc.text('Test / Service', 20, 80);
      doc.text('Status', 150, 80);

      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.text(String(testName || 'Lab Service').slice(0, 52), 20, 86);
      doc.text(String(status || 'Verified').toUpperCase(), 150, 86);

      let y = 104;
      if (doctorName) {
        doc.setFontSize(10);
        doc.setTextColor(10, 36, 99);
        doc.setFont('helvetica', 'bold');
        doc.text(`Assigned Clinician: ${doctorName}`, 15, y);
        y += 10;
      }

      doc.setFontSize(11);
      doc.setTextColor(10, 36, 99);
      doc.setFont('helvetica', 'bold');
      doc.text('Clinical Notes & Details', 15, y);
      doc.setDrawColor(10, 36, 99);
      doc.line(15, y + 2, 195, y + 2);

      doc.setFontSize(10);
      doc.setTextColor(51, 65, 85);
      doc.setFont('helvetica', 'normal');
      const lines = doc.splitTextToSize(String(notes || 'Report record verified on Med One Patient Portal.'), 180);
      doc.text(lines, 15, y + 10);

      // Footer
      doc.setFillColor(10, 36, 99);
      doc.rect(0, 272, 210, 25, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(8);
      doc.text('MED-ONE LAB DIGITAL — Electronically generated summary from Patient Portal', 15, 282);
      doc.text(`Generated: ${new Date().toLocaleString()}`, 15, 288);

      const safeFile = String(reportCode || testName || 'Report').replace(/[^A-Za-z0-9_-]/g, '_');
      doc.save(`MedOneLab_${safeFile}.pdf`);
      toast('Summary PDF downloaded.', 'success');
    } catch {
      toast('Could not generate PDF.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={loading}
      className={
        className ||
        'inline-flex items-center justify-center gap-1.5 rounded-xl border border-brand/25 bg-white px-3.5 py-2 text-xs font-bold text-brand transition hover:bg-mist disabled:opacity-50'
      }
    >
      {loading ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <FileDown className="size-3.5" aria-hidden="true" />}
      {loading ? 'Generating...' : label}
    </button>
  );
}
