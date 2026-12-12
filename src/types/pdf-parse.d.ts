declare module "pdf-parse/lib/pdf-parse.js" {
  function pdfParse(
    dataBuffer: Uint8Array | Buffer
  ): Promise<{ text: string; numpages: number }>;
  export default pdfParse;
}
