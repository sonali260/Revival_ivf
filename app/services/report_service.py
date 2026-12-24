from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from pathlib import Path


def create_report(session, output_path):

    output_path = Path(output_path)

    pdf = canvas.Canvas(
        str(output_path),
        pagesize=A4
    )

    width, height = A4

    y = height - 60

    pdf.setFont("Helvetica-Bold", 18)

    pdf.drawString(
        50,
        y,
        "REVIVAL IVF - TIME LAPSE REPORT"
    )

    y -= 50

    pdf.setFont("Helvetica", 11)

    details = [
        f"Session ID: {session.id}",
        f"Patient Code: {session.patient_code}",
        f"Embryo Code: {session.embryo_code}",
        f"Source Type: {session.source_type}",
        f"Number of Frames: {len(session.frames)}",
        f"Number of Events: {len(session.events)}"
    ]

    for detail in details:

        pdf.drawString(50, y, detail)

        y -= 25

    y -= 20

    pdf.setFont("Helvetica-Bold", 13)

    pdf.drawString(
        50,
        y,
        "Developmental Observations"
    )

    y -= 30

    pdf.setFont("Helvetica", 10)

    for event in session.events:

        text = (
            f"{event.event_name}: "
            f"{event.notes or 'No notes'}"
        )

        pdf.drawString(50, y, text[:100])

        y -= 20

        if y < 60:

            pdf.showPage()

            y = height - 60

            pdf.setFont("Helvetica", 10)

    pdf.save()

    return output_path
