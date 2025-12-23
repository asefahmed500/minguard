import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';

export interface SessionReportData {
    sessionId: string;
    startTime: Date;
    endTime: Date;
    messages: Array<{
        role: string;
        content: string;
        timestamp: Date;
    }>;
    emotions: string[];
    riskLevel: string;
    summary: string;
    suggestions: string[];
}

export class ReportService {
    static generatePDF(data: SessionReportData) {
        const doc = new jsPDF();

        // Header
        doc.setFontSize(22);
        doc.setTextColor(220, 38, 38); // Red-600
        doc.text('MindGuard AI - Therapy Session Report', 20, 20);

        doc.setFontSize(12);
        doc.setTextColor(100);
        doc.text(`Session ID: ${data.sessionId}`, 20, 30);
        doc.text(`Date: ${data.startTime.toLocaleDateString()}`, 20, 35);

        // Summary Section
        doc.setFontSize(16);
        doc.setTextColor(0);
        doc.text('Session Summary', 20, 50);
        doc.setFontSize(11);
        const splitText = doc.splitTextToSize(data.summary, 170);
        doc.text(splitText, 20, 60);

        // Suggestions
        let yPos = 60 + (splitText.length * 7);
        doc.setFontSize(16);
        doc.text('AI Suggestions', 20, yPos);
        doc.setFontSize(11);
        data.suggestions.forEach((s, i) => {
            doc.text(`• ${s}`, 25, yPos + 10 + (i * 7));
        });

        // Chat History Table
        const tableData = data.messages.map(m => [
            m.timestamp.toLocaleTimeString(),
            m.role === 'user' ? 'User' : 'MindGuard AI',
            m.content
        ]);

        (doc as any).autoTable({
            startY: yPos + 20 + (data.suggestions.length * 7),
            head: [['Time', 'Role', 'Message']],
            body: tableData,
            headStyles: { fillColor: [220, 38, 38] },
        });

        doc.save(`MindGuard_Report_${data.sessionId.substring(0, 8)}.pdf`);
    }

    static generateExcel(data: SessionReportData) {
        const historySheet = XLSX.utils.json_to_sheet(data.messages.map(m => ({
            Time: m.timestamp.toLocaleString(),
            Role: m.role,
            Message: m.content
        })));

        const summarySheet = XLSX.utils.json_to_sheet([
            { Field: 'Session ID', Value: data.sessionId },
            { Field: 'Start Time', Value: data.startTime.toLocaleString() },
            { Field: 'End Time', Value: data.endTime.toLocaleString() },
            { Field: 'Final Risk Level', Value: data.riskLevel.toUpperCase() },
            { Field: 'Summary', Value: data.summary }
        ]);

        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');
        XLSX.utils.book_append_sheet(workbook, historySheet, 'Chat History');

        XLSX.writeFile(workbook, `MindGuard_Report_${data.sessionId.substring(0, 8)}.xlsx`);
    }
}
