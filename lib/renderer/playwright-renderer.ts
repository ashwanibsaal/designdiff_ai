/**
 * Playwright Rendering Engine
 * Render React components using Playwright browser automation
 */

import { chromium, type Browser, type Page } from 'playwright';
import type { RenderResult, RenderingOptions, ElementData, BoundingBox, ComputedStyles } from './rendering-types';
import fs from 'fs';
import path from 'path';
import os from 'os';

let browserInstance: Browser | null = null;

/**
 * Get or create browser instance
 */
async function getBrowser(): Promise<Browser> {
  if (!browserInstance) {
    console.log('🌐 Launching Playwright browser...');
    browserInstance = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    console.log('✅ Browser launched');
  }
  return browserInstance;
}

/**
 * Close browser instance
 */
export async function closeBrowser(): Promise<void> {
  if (browserInstance) {
    console.log('🔒 Closing browser...');
    await browserInstance.close();
    browserInstance = null;
    console.log('✅ Browser closed');
  }
}

/**
 * Extract element data recursively
 */
async function extractElementData(page: Page, selector: string = '#root'): Promise<ElementData> {
  console.log(`📊 Extracting DOM structure from "${selector}"...`);
  
  const elementData = await page.evaluate((sel) => {
    function getElementData(element: Element): any {
      const rect = element.getBoundingClientRect();
      const styles = window.getComputedStyle(element);
      
      // Extract relevant computed styles
      const computedStyles: Record<string, string> = {};
      const importantProps = [
        'display', 'position', 'width', 'height',
        'margin', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft',
        'padding', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
        'border', 'borderWidth', 'borderStyle', 'borderColor',
        'backgroundColor', 'color', 'fontSize', 'fontFamily', 'fontWeight',
        'lineHeight', 'textAlign', 'flexDirection', 'justifyContent', 'alignItems',
        'gridTemplateColumns', 'gridTemplateRows', 'gap',
      ];
      
      importantProps.forEach(prop => {
        computedStyles[prop] = styles.getPropertyValue(prop);
      });
      
      // Get children
      const children: any[] = [];
      Array.from(element.children).forEach((child) => {
        children.push(getElementData(child));
      });
      
      return {
        tag: element.tagName.toLowerCase(),
        id: element.id || undefined,
        className: element.className || undefined,
        text: element.textContent?.substring(0, 100) || undefined,
        boundingBox: {
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
          top: rect.top,
          right: rect.right,
          bottom: rect.bottom,
          left: rect.left,
        },
        computedStyles,
        children,
      };
    }
    
    const rootElement = document.querySelector(sel);
    if (!rootElement) {
      throw new Error(`Element not found: ${sel}`);
    }
    
    return getElementData(rootElement);
  }, selector);
  
  console.log('✅ DOM structure extracted');
  
  return elementData as ElementData;
}

/**
 * Render component and capture data
 */
export async function renderComponent(
  htmlContent: string,
  componentName: string,
  options: RenderingOptions = {}
): Promise<RenderResult> {
  const startTime = Date.now();
  const errors: string[] = [];
  const warnings: string[] = [];
  
  console.log(`\n🎨 [Playwright Renderer] Rendering component: ${componentName}`);
  console.log('⏰ Start time:', new Date().toISOString());
  
  const {
    width = 1280,
    height = 720,
    timeout = 30000,
    waitForStyles = true,
    captureScreenshot = true,
    captureStyles = true,
    captureBoundingBoxes = true,
  } = options;
  
  console.log('⚙️  Rendering options:', { width, height, timeout, captureScreenshot });
  
  let page: Page | null = null;
  let screenshot: string | undefined;
  let dom: ElementData | null = null;
  
  try {
    // Get browser
    const browser = await getBrowser();
    
    // Create page
    console.log('📄 Creating new page...');
    page = await browser.newPage({
      viewport: { width, height },
    });
    
    // Set up console logging from page
    page.on('console', msg => {
      const type = msg.type();
      const text = msg.text();
      if (type === 'error') {
        console.error(`  [Browser Console Error] ${text}`);
        errors.push(text);
      } else if (type === 'warning') {
        console.warn(`  [Browser Console Warning] ${text}`);
        warnings.push(text);
      } else {
        console.log(`  [Browser Console] ${text}`);
      }
    });
    
    // Set up error handling
    page.on('pageerror', error => {
      console.error('  [Browser Page Error]', error);
      errors.push(error.message);
    });
    
    // Write HTML to temp file
    const tempDir = os.tmpdir();
    const tempFile = path.join(tempDir, `render-${Date.now()}.html`);
    console.log(`💾 Writing HTML to: ${tempFile}`);
    fs.writeFileSync(tempFile, htmlContent);
    
    // Navigate to the page
    console.log('🔗 Loading HTML...');
    await page.goto(`file://${tempFile}`, {
      waitUntil: 'networkidle',
      timeout,
    });
    
    // Wait for React to render
    console.log('⏳ Waiting for component to render...');
    await page.waitForFunction(
      () => (window as any).__RENDER_READY__ === true,
      { timeout }
    );
    
    // Wait for styles to settle
    if (waitForStyles) {
      console.log('💅 Waiting for styles to settle...');
      await page.waitForTimeout(500);
    }
    
    console.log('✅ Component rendered');
    
    // Capture screenshot
    if (captureScreenshot) {
      console.log('📸 Capturing screenshot...');
      const screenshotBuffer = await page.screenshot({
        type: 'png',
        fullPage: false,
      });
      screenshot = screenshotBuffer.toString('base64');
      console.log(`✅ Screenshot captured (${screenshotBuffer.length} bytes)`);
    }
    
    // Extract DOM data
    if (captureStyles || captureBoundingBoxes) {
      dom = await extractElementData(page);
    }
    
    // Clean up temp file
    try {
      fs.unlinkSync(tempFile);
      console.log('🗑️  Temp file cleaned up');
    } catch (e) {
      console.warn('⚠️  Failed to delete temp file:', e);
    }
    
  } catch (error) {
    console.error('❌ Rendering error:', error);
    errors.push(error instanceof Error ? error.message : 'Unknown rendering error');
  } finally {
    if (page) {
      await page.close();
      console.log('📄 Page closed');
    }
  }
  
  const renderTime = Date.now() - startTime;
  
  const result: RenderResult = {
    success: errors.length === 0,
    componentName,
    screenshot,
    dom: dom || { 
      tag: 'div', 
      boundingBox: { x: 0, y: 0, width: 0, height: 0, top: 0, right: 0, bottom: 0, left: 0 },
      computedStyles: {},
      children: []
    },
    errors,
    warnings,
    renderTime,
  };
  
  console.log(`\n✅ [Playwright Renderer] Rendering complete`);
  console.log(`⏱️  Render time: ${renderTime}ms`);
  console.log(`📊 Status: ${result.success ? 'Success' : 'Failed'}`);
  if (errors.length > 0) {
    console.error(`❌ Errors: ${errors.length}`);
  }
  if (warnings.length > 0) {
    console.warn(`⚠️  Warnings: ${warnings.length}`);
  }
  
  return result;
}

/**
 * Batch render multiple components
 */
export async function renderComponents(
  components: Array<{ html: string; name: string }>,
  options: RenderingOptions = {}
): Promise<RenderResult[]> {
  console.log(`\n🎨 [Batch Renderer] Rendering ${components.length} component(s)...`);
  
  const results: RenderResult[] = [];
  
  for (const { html, name } of components) {
    try {
      const result = await renderComponent(html, name, options);
      results.push(result);
    } catch (error) {
      console.error(`❌ Failed to render ${name}:`, error);
      results.push({
        success: false,
        componentName: name,
        dom: { 
          tag: 'div', 
          boundingBox: { x: 0, y: 0, width: 0, height: 0, top: 0, right: 0, bottom: 0, left: 0 },
          computedStyles: {},
          children: []
        },
        errors: [error instanceof Error ? error.message : 'Unknown error'],
        warnings: [],
        renderTime: 0,
      });
    }
  }
  
  console.log(`✅ [Batch Renderer] Complete: ${results.filter(r => r.success).length}/${results.length} succeeded`);
  
  return results;
}

// Cleanup on process exit
if (typeof process !== 'undefined') {
  process.on('exit', () => {
    if (browserInstance) {
      browserInstance.close().catch(console.error);
    }
  });
}

