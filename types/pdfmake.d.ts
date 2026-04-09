declare module 'pdfmake/build/pdfmake' {
  interface PdfBlobBuilder {
    getBlob(callback: (blob: Blob) => void): void;
  }

  interface PdfMakeClient {
    vfs?: Record<string, string>;
    createPdf(docDefinition: unknown): PdfBlobBuilder;
  }

  const pdfMake: PdfMakeClient;
  export default pdfMake;
}

declare module 'pdfmake/build/vfs_fonts' {
  interface PdfMakeVfsModule {
    default?: {
      pdfMake?: {
        vfs?: Record<string, string>;
      };
    };
    pdfMake?: {
      vfs?: Record<string, string>;
    };
  }

  const vfsModule: PdfMakeVfsModule;
  export default vfsModule;
  export const pdfMake: { vfs?: Record<string, string> };
}
