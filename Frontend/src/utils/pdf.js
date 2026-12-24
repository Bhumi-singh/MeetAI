
import { jsPDF } from "jspdf";

export const downloadMeetingPDF = (meeting) => {

    const doc = new jsPDF();

    const summary = meeting.aiSummary;

    const width = doc.internal.pageSize.getWidth();
    const height = doc.internal.pageSize.getHeight();

    const margin = 18;
    let y = 20;

    const addText = (text, size = 11, bold = false) => {

        doc.setFont("helvetica", bold ? "bold" : "normal");
        doc.setFontSize(size);

        const lines = doc.splitTextToSize(
            String(text),
            width - margin * 2
        );

        for (const line of lines) {

            if (y > height - 22) {
                doc.addPage();
                y = 20;
            }

            doc.text(line, margin, y);
            y += size * 0.45;
        }

        y += 4;
    };

    doc.setTextColor(37, 99, 235);

    addText("MeetAI", 26, true);
    addText("AI Meeting Minutes", 18, true);

    doc.setTextColor(40, 40, 40);

    addText(`Meeting: ${meeting.title || "MeetAI Meeting"}`);

    addText(`Date: ${
        new Date(meeting.createdAt).toLocaleString()
    }`);

    addText(`Status: ${meeting.status}`);
    addText("Topics Discussed", 16, true);

if (summary?.topicsDiscussed?.length) {

    summary.topicsDiscussed.forEach((topic, index) => {
        addText(`${index + 1}. ${topic}`);
    });

} else {
    addText("No topics recorded.");
}

addText("Shared Screen Insights", 16, true);

addText(
    summary?.screenOverview ||
    "No shared screen summary available."
);

    addText("Meeting Summary", 16, true);

    addText(
        summary?.overview ||
        "No AI summary available."
    );

    addText("Key Decisions", 16, true);

    if (summary?.decisions?.length) {
        summary.decisions.forEach((decision, index) => {
            addText(`${index + 1}. ${decision}`);
        });
    } else {
        addText("No decisions recorded.");
    }

    addText("Action Items", 16, true);

    if (summary?.actionItems?.length) {
        summary.actionItems.forEach((item, index) => {

            addText(
                `${index + 1}. ${item.task}`,
                12,
                true
            );

            addText(`Owner: ${item.owner}`);
            addText(`Deadline: ${item.deadline}`);
        });
    } else {
        addText("No action items recorded.");
    }

    addText(
        "AI-generated minutes. Review for accuracy.",
        10
    );

    const totalPages = doc.getNumberOfPages();

    for (let i = 1; i <= totalPages; i++) {

        doc.setPage(i);
        doc.setFontSize(9);
        doc.setTextColor(120, 120, 120);

        doc.text(
            `MeetAI | Page ${i} of ${totalPages}`,
            margin,
            height - 10
        );
    }

    const safeCode = String(meeting.meetingCode)
        .replace(/[^a-zA-Z0-9-]/g, "");

    doc.save(`MeetAI-Minutes-${safeCode}.pdf`);
};
