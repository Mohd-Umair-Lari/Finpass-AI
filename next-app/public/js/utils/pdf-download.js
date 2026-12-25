const PENDING_REPORT_KEY = "finpass-pending-pdf-report";

export function bindPdfDownload({
  buttonId,
  statusId,
  label = "Generate PDF report",
  resumePending = false,
}) {
  const button = document.getElementById(buttonId);
  const status = document.getElementById(statusId);
  if (!button || !status) return;

  async function download() {
    const token = localStorage.getItem("access_token");
    if (!token) {
      localStorage.setItem(PENDING_REPORT_KEY, "true");
      window.open("/static-pages/login.html", "_self");
      return;
    }

    localStorage.removeItem(PENDING_REPORT_KEY);
    button.disabled = true;
    button.textContent = "Preparing PDF…";
    status.style.display = "none";
    status.textContent = "";

    try {
      const response = await fetch("/api/financial-plan/pdf", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.detail || `PDF download failed (${response.status})`);
      }

      const pdf = await response.blob();
      const url = URL.createObjectURL(pdf);
      const link = document.createElement("a");
      link.href = url;
      link.download = `finpass-financial-plan-${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      localStorage.removeItem(PENDING_REPORT_KEY);
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : "Could not create the PDF. Please try again.";
      status.style.display = "block";
      status.style.color = "#dc2626";
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  }

  button.addEventListener("click", download);
  if (resumePending && localStorage.getItem(PENDING_REPORT_KEY) === "true") {
    void download();
  }
}
