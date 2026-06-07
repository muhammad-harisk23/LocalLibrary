/**
 * PDF Layer Runtime Diagnostic Tool
 * 
 * Run this in the browser console while the reader is open:
 *   import { auditPDFLayers } from "@/lib/pdf-layer-debug";
 *   auditPDFLayers();
 * 
 * Or paste the function directly into the console after opening a book:
 *   (copy the function below and run)
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function auditPDFLayers() {
  const results: string[] = [];
  const pass = (msg: string) => results.push(`✅ ${msg}`);
  const fail = (msg: string) => results.push(`❌ ${msg}`);
  const info = (msg: string) => results.push(`ℹ️ ${msg}`);

  info("=== PDF LAYER AUDIT ===");

  // 1. Find all canvas elements
  const canvases = document.querySelectorAll('canvas');
  info(`Found ${canvases.length} canvas elements`);
  
  // 2. Find text layer containers
  const allDivs = document.querySelectorAll('div');
  const textLayers: Element[] = [];
  const highlightLayers: Element[] = [];
  
  allDivs.forEach(div => {
    const style = window.getComputedStyle(div);
    if (style.userSelect === 'text' && div.getBoundingClientRect().width > 100) {
      textLayers.push(div);
    }
    if (style.mixBlendMode === 'multiply') {
      highlightLayers.push(div);
    }
  });

  info(`Found ${textLayers.length} text layers`);
  info(`Found ${highlightLayers.length} highlight layers`);

  // 3. Check canvas vs text layer alignment (first rendered page)
  if (canvases.length > 0 && textLayers.length > 0) {
    const canvas = canvases[0];
    const canvasRect = canvas.getBoundingClientRect();
    const canvasStyle = window.getComputedStyle(canvas);
    const canvasCSSWidth = parseFloat(canvasStyle.width);
    const canvasCSSHeight = parseFloat(canvasStyle.height);
    
    info(`Canvas 0: cssW=${canvasCSSWidth}px, cssH=${canvasCSSHeight}px`);
    info(`Canvas 0: actualW=${canvas.width}, actualH=${canvas.height} (buffer)`);
    info(`Canvas 0: pos=(${canvasRect.left}, ${canvasRect.top})`);

    // Find the text layer for this page (should be a sibling inside same parent)
    const textLayer = textLayers[0];
    const textRect = textLayer.getBoundingClientRect();
    const textStyle = window.getComputedStyle(textLayer);
    const textCSSWidth = parseFloat(textStyle.width);
    const textCSSHeight = parseFloat(textStyle.height);
    
    info(`TextLayer 0: cssW=${textCSSWidth}px, cssH=${textCSSHeight}px`);
    info(`TextLayer 0: pos=(${textRect.left}, ${textRect.top})`);
    info(`TextLayer 0: zIndex=${textStyle.zIndex}`);

    // Check alignment
    const dx = Math.abs(canvasRect.left - textRect.left);
    const dy = Math.abs(canvasRect.top - textRect.top);
    const dw = Math.abs(canvasCSSWidth - textCSSWidth);
    const dh = Math.abs(canvasCSSHeight - textCSSHeight);
    
    if (dx < 2 && dy < 2) {
      pass(`Canvas and text layer position match (dx=${dx.toFixed(1)}px, dy=${dy.toFixed(1)}px)`);
    } else {
      fail(`Canvas and text layer MISALIGNED (dx=${dx.toFixed(1)}px, dy=${dy.toFixed(1)}px)`);
    }
    
    if (dw < 2 && dh < 2) {
      pass(`Canvas and text layer dimensions match (dw=${dw.toFixed(1)}px, dh=${dh.toFixed(1)}px)`);
    } else {
      fail(`Canvas and text layer dimensions MISMATCH (dw=${dw.toFixed(1)}px, dh=${dh.toFixed(1)}px)`);
    }

    // 4. Check canvas CSS transform
    const canvasTransform = canvasStyle.transform;
    const textTransform = textStyle.transform;
    if (canvasTransform === 'none') pass('Canvas has no CSS transform');
    else info(`Canvas transform: ${canvasTransform}`);
    if (textTransform === 'none') pass('Text layer has no CSS transform');
    else info(`Text layer transform: ${textTransform}`);

    // 5. Check parent transforms
    let parent = textLayer.parentElement;
    let parentTransform = 'none';
    while (parent && parent !== document.body) {
      const ps = window.getComputedStyle(parent);
      if (ps.transform !== 'none') {
        parentTransform = ps.transform;
        info(`Parent (${parent.className.slice(0, 40)}) transform: ${ps.transform}`);
      }
      parent = parent.parentElement;
    }
    if (parentTransform === 'none') pass('No parent containers have CSS transforms');

    // 6. Check the highlight layer inside this text layer
    const parentOfText = textLayer.parentElement;
    if (parentOfText) {
      const highlightDivs = parentOfText.querySelectorAll('div');
      let highlightFound = false;
      highlightDivs.forEach(hd => {
        const hs = window.getComputedStyle(hd);
        if (hs.mixBlendMode === 'multiply') {
          highlightFound = true;
          const hw = parseFloat(hs.width);
          const hh = parseFloat(hs.height);
          const hx = hd.getBoundingClientRect().left;
          const hy = hd.getBoundingClientRect().top;
          info(`Highlight layer: w=${hw}px, h=${hh}px, pos=(${hx}, ${hy})`);
          pass('Highlight layer found with mix-blend-mode: multiply');
        }
      });
      if (!highlightFound) {
        fail('No highlight layer with mix-blend-mode found in text page');
      }
    }

    // 7. Check for duplicate text rendering
    // If user can select text AND it's visible, there's duplication
    // Our text spans have color:transparent, so any visible text is from the canvas
    const fillColor = (textStyle as any).webkitTextFillColor || '';
    if (textStyle.color === 'transparent' || fillColor === 'transparent') {
      pass('Text layer is transparent (no visual duplication)');
    } else {
      fail(`Text layer color is ${textStyle.color} - may cause visual duplication`);
    }
  } else {
    fail('No canvases or text layers found - is a book open?');
  }

  // 8. Count layers per page using data-page attributes
  const pageContainers = document.querySelectorAll('[data-page]');
  info(`Found ${pageContainers.length} page containers`);
  pageContainers.forEach((pc, idx) => {
    const pageNum = pc.getAttribute('data-page');
    const canvasesInPage = pc.querySelectorAll('canvas').length;
    const textLayersInPage = pc.querySelectorAll('[data-tl-page]').length;
    const highlightOverlays = pc.querySelectorAll('[style*="mix-blend-mode: multiply"]').length;
    const tlInstances = new Set();
    pc.querySelectorAll('[data-tl-instance]').forEach(el => tlInstances.add(el.getAttribute('data-tl-instance')));
    
    info(`Page ${pageNum}: canvas=${canvasesInPage} textLayers=${textLayersInPage} highlights=${highlightOverlays} uniqueTLinstances=${tlInstances.size}`);
    
    if (canvasesInPage === 1 && textLayersInPage === 1) {
      pass(`Page ${pageNum}: 1 canvas + 1 text layer = correct`);
    } else {
      fail(`Page ${pageNum}: ${canvasesInPage} canvases + ${textLayersInPage} text layers — DUPLICATE DETECTED`);
    }
    
    // Log text layer details from data attributes
    const tlEl = pc.querySelector('[data-tl-page]');
    if (tlEl) {
      info(`  TextLayer: instance=${tlEl.getAttribute('data-tl-instance')} spans=${tlEl.getAttribute('data-tl-spans')} unique=${tlEl.getAttribute('data-tl-unique')} chars=${tlEl.getAttribute('data-tl-chars')} vp=${tlEl.getAttribute('data-tl-vp')}`);
    }
  });

  // 9. Check for PDF.js default text layer (separate from our custom one)
  const defaultTextLayers = document.querySelectorAll('.textLayer');
  if (defaultTextLayers.length > 0) {
    fail(`Found ${defaultTextLayers.length} PDF.js default .textLayer elements — these should NOT exist`);
  } else {
    pass('No PDF.js default text layers found (only custom TextLayer)');
  }

  // 10. Check for PDF.js annotation layers
  const annotationLayers = document.querySelectorAll('.annotationLayer');
  if (annotationLayers.length > 0) {
    info(`Found ${annotationLayers.length} PDF.js annotation layers (separate from our system)`);
  }

  // 11. Count total spans across all text layers
  let totalSpans = 0;
  document.querySelectorAll('[data-tl-spans]').forEach(el => {
    totalSpans += parseInt(el.getAttribute('data-tl-spans') || '0');
  });
  info(`Total text spans across all layers: ${totalSpans}`);

  // 12. Summary
  const totalCanvases = document.querySelectorAll('canvas').length;
  const totalTL = document.querySelectorAll('[data-tl-page]').length;
  info(`=== SUMMARY ===`);
  info(`Total canvases: ${totalCanvases}`);
  info(`Total TextLayer containers: ${totalTL}`);
  info(`Total page containers: ${pageContainers.length}`);
  if (totalCanvases === totalTL && totalTL === pageContainers.length) {
    pass(`Perfect 1:1:1 ratio — ${totalCanvases} canvases = ${totalTL} text layers = ${pageContainers.length} pages`);
  } else {
    fail(`Imbalanced — ${totalCanvases} canvases ≠ ${totalTL} text layers ≠ ${pageContainers.length} pages`);
  }

  info("=== AUDIT COMPLETE ===");
  return results;
}

// Make it available globally for quick access
if (typeof window !== 'undefined') {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (window as any).auditPDFLayers = auditPDFLayers;
}