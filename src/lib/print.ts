"use client";

import { escapeHtml } from "@/components/ui/form";

/**
 * Abre un documento con la marca del consultorio listo para imprimir o
 * "Guardar como PDF". `bodyHtml` debe venir ya escapado.
 */
export function printDocument(title: string, bodyHtml: string) {
  const w = window.open("", "_blank");
  if (!w) {
    alert("Permita las ventanas emergentes para imprimir o guardar en PDF.");
    return;
  }
  const origin = window.location.origin;
  w.document.write(`<!DOCTYPE html><html lang="es-CO"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>
  @page { size: letter; margin: 18mm 16mm 20mm; }
  * { box-sizing: border-box; }
  body { font: 11pt/1.5 Georgia, "Times New Roman", serif; color: #1d1f23; margin: 0; }
  header { display: flex; align-items: center; gap: 14px; border-bottom: 2px solid #b8924a; padding-bottom: 10px; margin-bottom: 18px; }
  header img { width: 58px; height: 58px; border-radius: 8px; }
  header .n { font-size: 17pt; color: #0b1626; font-weight: 600; }
  header .s { font: 9pt Arial, sans-serif; color: #6b6f76; letter-spacing: .04em; }
  h1 { font-size: 15pt; margin: 0 0 4px; color: #0b1626; }
  h2 { font: 600 10.5pt Arial, sans-serif; color: #8a6a2f; margin: 18px 0 6px; border-bottom: 1px solid #e8dfcf; padding-bottom: 3px; }
  .meta { font: 9.5pt Arial, sans-serif; color: #555; margin-bottom: 12px; }
  table { width: 100%; border-collapse: collapse; font: 9.5pt Arial, sans-serif; }
  td { padding: 4px 6px; vertical-align: top; border-bottom: 1px solid #f0ebe1; }
  td.k { color: #6b6f76; width: 36%; }
  p { margin: 0 0 8px; text-align: justify; }
  ul { margin: 0 0 8px 18px; padding: 0; }
  .sig { display: flex; gap: 28px; margin-top: 28px; page-break-inside: avoid; }
  .sig div { flex: 1; text-align: center; font: 9pt Arial, sans-serif; }
  .sig img { height: 70px; max-width: 100%; object-fit: contain; display: block; margin: 0 auto; }
  .sig .line { border-top: 1px solid #333; padding-top: 4px; margin-top: 4px; }
  footer { margin-top: 26px; font: 8pt Arial, sans-serif; color: #888; border-top: 1px solid #e8dfcf; padding-top: 6px; }
  .void { color: #b4423a; font-weight: bold; }
</style></head><body>
<header><img src="${origin}/brand/monograma.png" alt=""><div><div class="n">Dr. Ángel Carrascal</div><div class="s">CIRUGÍA PLÁSTICA · ESTÉTICA · RECONSTRUCTIVA · FUNCIONAL</div></div></header>
${bodyHtml}
<footer>Documento generado por Plastic Surgery Pro el ${escapeHtml(new Date().toLocaleString("es-CO", { timeZone: "America/Bogota" }))}.</footer>
<script>window.onload = () => setTimeout(() => window.print(), 300);</script>
</body></html>`);
  w.document.close();
}
