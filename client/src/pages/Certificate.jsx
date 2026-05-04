import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../services/api";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

export default function Certificate() {
  const { skillId } = useParams();
  const [data, setData] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const certificateRef = useRef(null);

  useEffect(() => {
    api
      .get(`/certificate/${skillId}/`)
      .then((r) => setData(r.data))
      .catch(() => {});
  }, [skillId]);

  const handleDownloadPDF = async () => {
    if (!certificateRef.current || !data) return;

    try {
      setDownloading(true);

      const canvas = await html2canvas(certificateRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
      });

      const imgData = canvas.toDataURL("image/png");

      const pdf = new jsPDF("landscape", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight);

      const finalWidth = imgWidth * ratio;
      const finalHeight = imgHeight * ratio;

      const x = (pdfWidth - finalWidth) / 2;
      const y = (pdfHeight - finalHeight) / 2;

      pdf.addImage(imgData, "PNG", x, y, finalWidth, finalHeight);
      pdf.save(`${data.skill_title.replace(/\s+/g, "_")}_Certificate.pdf`);
    } catch (error) {
      console.error("PDF download failed:", error);
      alert("Unable to download certificate PDF");
    } finally {
      setDownloading(false);
    }
  };

  if (!data) {
    return (
      <div className="certificate-page">
        <h2>Loading Certificate...</h2>
      </div>
    );
  }

  return (
    <div className="certificate-page">
      <div className="certificate-actions">
        <button
          className="primary-btn"
          onClick={handleDownloadPDF}
          disabled={downloading}
        >
          {downloading ? "Preparing PDF..." : "⬇ Download PDF"}
        </button>
      </div>

      <div className="certificate-card premium-certificate" ref={certificateRef}>
        <div className="cert-watermark">SwapXSkill</div>

        <div className="cert-topbar">
          <div className="cert-logo-block">
            <div className="cert-logo-icon">S</div>
            <div>
              <h4 className="cert-brand">SwapXSkill</h4>
              <p className="cert-brand-sub">Learn. Share. Grow.</p>
            </div>
          </div>
        </div>

        <div className="cert-divider"></div>

        <h1 className="cert-title">Certificate of Completion</h1>

        <p className="cert-sub">This is to certify that</p>

        <h2 className="cert-name">{data.user_name}</h2>

        <p className="cert-sub">has successfully completed</p>

        <h3 className="cert-skill">{data.skill_title}</h3>

        <p className="cert-meta">
          under the guidance of <strong>{data.mentor_name}</strong>
        </p>

        <p className="cert-meta">
          Completed on: {data.completed_on}
        </p>

        <div className="cert-footer-row single-signature">
          <div className="cert-sign-block">
            <div className="cert-signature mentor-sign small-sign">
              {data.mentor_name}
            </div>
            <div className="cert-sign-line"></div>
            <p className="cert-sign-label">Mentor</p>
          </div>
        </div>

        <p className="cert-id">
          Certificate ID: {data.certificate_id}
        </p>
      </div>
    </div>
  );
}