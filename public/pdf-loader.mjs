// Wrapper that imports the pdfjs-dist ES module bundle and exposes it on globalThis.
// The main bundle (pdf-lib.mjs) uses ES module `export {}` which does NOT set globals.
// This thin loader re-exports everything AND sets globalThis.pdfjsLib so that
// pdf-utils.ts can access the library after the script tag loads.
import * as pdfjsLib from "./pdf-lib.mjs";
globalThis.pdfjsLib = pdfjsLib;
