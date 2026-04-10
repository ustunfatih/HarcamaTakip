declare module 'pdfmake/build/pdfmake' {
  interface PdfBlobBuilder {
    getBlob(callback: (blob: Blob) => void): void;
  }

  interface PdfMakeClient {
    vfs?: Record<string, string>;
    fonts?: Record<string, unknown>;
    addVirtualFileSystem?: (files: Record<string, string>) => void;
    addFonts?: (fonts: Record<string, unknown>) => void;
    createPdf(docDefinition: unknown): PdfBlobBuilder;
  }

  const pdfMake: PdfMakeClient;
  export default pdfMake;
}

declare module 'pdfmake/build/pdfmake.js' {
  interface PdfBlobBuilder {
    getBlob(callback: (blob: Blob) => void): void;
  }

  interface PdfMakeClient {
    vfs?: Record<string, string>;
    fonts?: Record<string, unknown>;
    addVirtualFileSystem?: (files: Record<string, string>) => void;
    addFonts?: (fonts: Record<string, unknown>) => void;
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
    ['module.exports']?: Record<string, string>;
  }

  const vfsModule: PdfMakeVfsModule;
  export default vfsModule;
  export const pdfMake: { vfs?: Record<string, string> };
}

declare module 'pdfmake/build/vfs_fonts.js' {
  interface PdfMakeVfsModule {
    default?: {
      pdfMake?: {
        vfs?: Record<string, string>;
      };
    } | Record<string, string>;
    pdfMake?: {
      vfs?: Record<string, string>;
    };
    ['module.exports']?: Record<string, string>;
  }

  const vfsModule: PdfMakeVfsModule;
  export default vfsModule;
  export const pdfMake: { vfs?: Record<string, string> };
}
