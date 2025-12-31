from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.units import cm
from reportlab.platypus import Paragraph
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib import colors
from PyPDF2 import PdfReader, PdfWriter
from datetime import datetime
import os
import io
from qr_utils import QR_IMAGE_PATH

# =====================================================
# BASE PATHS
# =====================================================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
TEMPLATE_PATH = os.path.join(BASE_DIR, "OriginalTemplatepdf.pdf")
PDF_DIR = os.path.join(BASE_DIR, "pdfs")

# =====================================================
# MAIN PDF FUNCTION
# =====================================================
def generate_task_pdf(data: dict, qr_path: str, output_file: str):

    os.makedirs(PDF_DIR, exist_ok=True)
    output_path = os.path.join(PDF_DIR, output_file)

    # -------------------------------------------------
    # Helper: Department – AUTO adjust (max 3 lines)
    # -------------------------------------------------
    def split_department(text):
        words = text.split()
        lines = []
        current = ""

        for w in words:
            test = (current + " " + w).strip()
            if len(test) <= 26:
                current = test
            else:
                lines.append(current)
                current = w

        if current:
            lines.append(current)

        return "<br/>".join(lines[:3])

    # =================================================
    # CREATE OVERLAY PDF
    # =================================================
    packet = io.BytesIO()
    c = canvas.Canvas(packet, pagesize=A4)
    width, height = A4

    c.setFont("Times-Bold", 10)
    c.setFillColor(colors.black)

    styles = getSampleStyleSheet()

    # =================================================
    # VALUES
    # =================================================
    system_date = datetime.now().strftime("%d-%m-%Y")
    submission_time = data["submission_time"]   # ✅ AM / PM 그대로

    # =================================================
    # Department
    # =================================================
    dept_style = styles["Normal"]
    dept_style.fontName = "Times-Bold"
    dept_style.fontSize = 10
    dept_style.leading = 12
    dept_style.alignment = 1

    dept_para = Paragraph(
        split_department(data["department"]),
        dept_style
    )

    dept_para.wrapOn(c, 6.2 * cm, 3.4 * cm)
    dept_para.drawOn(c, 2.3 * cm, height - 11 * cm)

    # =================================================
    # Category
    # =================================================
    c.drawString(9.5 * cm, height - 10.7 * cm, data["category"])

    # =================================================
    # 🟢 TASK TIMELINE (TOP)
    # =================================================
    c.setFont("Times-Bold", 9)
    c.drawString(12.8 * cm, height - 10.8 * cm, system_date)
    c.drawString(16.0 * cm, height - 10.8 * cm, system_date)
    c.drawString(17.7 * cm, height - 10.8 * cm, submission_time)

    # =================================================
    # Task Description
    # =================================================
    task_para = Paragraph(data["task"], styles["Normal"])
    task_para.wrapOn(c, width - 4.8 * cm, 3.8 * cm)
    task_para.drawOn(c, 2.9 * cm, height - 13.8 * cm)

    # =================================================
    # 🟢 DATE & TIME (BOTTOM LEFT – FIXED)
    # =================================================
    text = c.beginText()
    text.setTextOrigin(3.5 * cm, 9.3 * cm)
    text.textLine("Date & Time :")
    text.textLine(f"{system_date} & 04:30 PM ")  # ✅ FIX
    c.drawText(text)

    # =================================================
    # QR CODE
    # =================================================
    if qr_path and os.path.exists(qr_path):
        qr_size = 2.4 * cm
        qr_x = 7.7 * cm + (5.0 * cm - qr_size) / 2
        qr_y = 6.8 * cm + (5.0 * cm - qr_size) / 2

        c.drawImage(
            qr_path,
            qr_x,
            qr_y,
            width=qr_size,
            height=qr_size,
            mask="auto"
        )

    c.save()
    packet.seek(0)

    # =================================================
    # MERGE WITH TEMPLATE
    # =================================================
    template_reader = PdfReader(TEMPLATE_PATH)
    overlay_reader = PdfReader(packet)

    writer = PdfWriter()
    page = template_reader.pages[0]
    page.merge_page(overlay_reader.pages[0])
    writer.add_page(page)

    with open(output_path, "wb") as f:
        writer.write(f)

    return output_path
