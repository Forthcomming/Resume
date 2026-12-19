import { downloadResumePdfBlob } from "./render-resume-pdf";

export async function downloadPreviewPdf(stage: HTMLElement, title: string) {
  const pages = Array.from(stage.querySelectorAll<HTMLElement>("[data-resume-print-page]"));
  if (!pages.length) throw new Error("简历预览还未就绪，请稍后重试");

  const body = document.createElement("body");
  body.className = `${document.documentElement.className} ${document.body.className}`;
  const styles = document.createElement("style");
  styles.textContent = Array.from(document.styleSheets, (sheet) =>
    Array.from(sheet.cssRules, (rule) => rule.cssText).join("\n")
  ).join("\n");
  const wrapper = document.createElement("div");
  wrapper.className = "resume-print-wrapper";
  wrapper.replaceChildren(...pages.map((page) => page.cloneNode(true)));
  // Only embedded avatars travel with the snapshot. Do not make the renderer
  // request URLs from the imported document.
  await Promise.all(Array.from(wrapper.querySelectorAll("img"), async (image) => {
    if (!image.src || image.src.startsWith("data:")) return;
    const response = await fetch(image.src, { credentials: "omit" });
    if (!response.ok) throw new Error("头像无法读取，请重新上传头像后再下载");
    const blob = await response.blob();
    image.src = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }));
  body.append(styles, wrapper);

  const response = await fetch("/api/resume/export-pdf", { method: "POST", body: body.outerHTML });
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new Error(result?.error || "下载 PDF 失败，请稍后重试");
  }
  downloadResumePdfBlob(await response.blob(), title);
}
