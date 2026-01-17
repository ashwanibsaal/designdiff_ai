/**
 * Semantic Feature Extractor
 * Extracts semantic features from rendered component DOM
 */

import type { ElementData } from './rendering-types';
import type { SemanticFeatures, ComponentRole, ElementType, FingerprintOptions } from './fingerprint-types';

/**
 * Extract all text content from element tree
 */
function extractTextContent(element: ElementData, texts: string[] = []): string[] {
  if (element.text && element.text.trim().length > 0) {
    texts.push(element.text.trim());
  }
  
  element.children.forEach(child => extractTextContent(child, texts));
  
  return texts;
}

/**
 * Check if element is clickable based on tag and styles
 */
function isClickable(element: ElementData): boolean {
  const clickableTags = ['button', 'a', 'input'];
  const hasClickableStyle = element.computedStyles.cursor === 'pointer';
  
  return clickableTags.includes(element.tag) || hasClickableStyle;
}

/**
 * Detect if element contains specific child types
 */
function hasChildType(element: ElementData, tag: string): boolean {
  if (element.tag === tag) return true;
  return element.children.some(child => hasChildType(child, tag));
}

/**
 * Classify component role based on structure and content
 */
function classifyComponentRole(element: ElementData, textContent: string[]): { role: ComponentRole; confidence: number } {
  const tag = element.tag;
  const styles = element.computedStyles;
  const hasText = textContent.length > 0;
  const text = textContent.join(' ').toLowerCase();
  
  // Button detection
  if (tag === 'button' || (hasText && isClickable(element))) {
    return { role: 'button', confidence: 0.95 };
  }
  
  // Input detection
  if (tag === 'input' || tag === 'textarea' || tag === 'select') {
    return { role: 'input', confidence: 0.98 };
  }
  
  // Heading detection
  if (['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(tag)) {
    return { role: 'heading', confidence: 0.95 };
  }
  
  // Link detection
  if (tag === 'a') {
    return { role: 'link', confidence: 0.95 };
  }
  
  // Image detection
  if (tag === 'img' || tag === 'svg') {
    return { role: 'image', confidence: 0.95 };
  }
  
  // List detection
  if (tag === 'ul' || tag === 'ol' || tag === 'li') {
    return { role: 'list', confidence: 0.9 };
  }
  
  // Navigation detection
  if (tag === 'nav' || text.includes('menu') || text.includes('navigation')) {
    return { role: 'navigation', confidence: 0.85 };
  }
  
  // Form detection
  if (tag === 'form' || hasChildType(element, 'input')) {
    return { role: 'form', confidence: 0.9 };
  }
  
  // Card detection (heuristic)
  const hasPadding = parseFloat(styles.padding || '0') > 10;
  const hasBorder = styles.borderWidth && parseFloat(styles.borderWidth) > 0;
  const hasBackground = styles.backgroundColor && styles.backgroundColor !== 'rgba(0, 0, 0, 0)';
  const hasShadow = styles.boxShadow && styles.boxShadow !== 'none';
  const hasChildren = element.children.length > 1;
  
  if ((hasPadding && (hasBorder || hasBackground || hasShadow)) && hasChildren) {
    return { role: 'card', confidence: 0.7 };
  }
  
  // Container detection
  if (['div', 'section', 'article', 'main'].includes(tag) && element.children.length > 2) {
    return { role: 'container', confidence: 0.6 };
  }
  
  // Text detection
  if (hasText && element.children.length === 0) {
    return { role: 'text', confidence: 0.8 };
  }
  
  // Icon detection (small, no text, has SVG or image)
  const bbox = element.boundingBox;
  const isSmall = bbox.width < 50 && bbox.height < 50;
  if (isSmall && !hasText && (hasChildType(element, 'svg') || hasChildType(element, 'img'))) {
    return { role: 'icon', confidence: 0.75 };
  }
  
  return { role: 'unknown', confidence: 0.5 };
}

/**
 * Classify element type
 */
function classifyElementType(element: ElementData): ElementType {
  const interactiveTags = ['button', 'a', 'input', 'select', 'textarea'];
  const contentTags = ['p', 'span', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li'];
  const layoutTags = ['div', 'section', 'article', 'main', 'aside', 'header', 'footer', 'nav'];
  const mediaTags = ['img', 'video', 'audio', 'svg', 'canvas'];
  const formTags = ['form', 'input', 'textarea', 'select', 'button'];
  
  if (interactiveTags.includes(element.tag)) return 'interactive';
  if (contentTags.includes(element.tag)) return 'text';
  if (layoutTags.includes(element.tag)) return 'layout';
  if (mediaTags.includes(element.tag)) return 'media';
  if (formTags.includes(element.tag)) return 'form';
  
  return 'unknown';
}

/**
 * Detect semantic patterns
 */
function detectPatterns(element: ElementData, role: ComponentRole): {
  isCard: boolean;
  isButton: boolean;
  isInput: boolean;
  isNavigation: boolean;
  isHeader: boolean;
  isFooter: boolean;
  isList: boolean;
} {
  return {
    isCard: role === 'card',
    isButton: role === 'button',
    isInput: role === 'input',
    isNavigation: role === 'navigation',
    isHeader: element.tag === 'header' || ['h1', 'h2', 'h3'].includes(element.tag),
    isFooter: element.tag === 'footer',
    isList: role === 'list' || ['ul', 'ol'].includes(element.tag),
  };
}

/**
 * Determine interactivity level
 */
function determineInteractivity(
  isClickable: boolean,
  isFormElement: boolean,
  elementType: ElementType
): 'none' | 'low' | 'medium' | 'high' {
  if (isFormElement) return 'high';
  if (isClickable) return 'medium';
  if (elementType === 'interactive') return 'low';
  return 'none';
}

/**
 * Extract all semantic features from rendered component
 */
export function extractSemanticFeatures(
  dom: ElementData,
  options: FingerprintOptions = {}
): SemanticFeatures {
  console.log('\n🧠 [Semantic Extractor] Extracting semantic features...');
  
  // Extract text content
  const textContent = extractTextContent(dom);
  const totalTextLength = textContent.join('').length;
  const hasText = textContent.length > 0;
  
  console.log(`  📝 Text content: ${textContent.length} text nodes, ${totalTextLength} chars`);
  
  // Classify role
  const { role, confidence } = classifyComponentRole(dom, textContent);
  console.log(`  🎯 Detected role: ${role} (confidence: ${Math.round(confidence * 100)}%)`);
  
  // Element type
  const elementType = classifyElementType(dom);
  
  // Content features
  const hasImages = hasChildType(dom, 'img') || hasChildType(dom, 'svg');
  const hasInputs = hasChildType(dom, 'input') || hasChildType(dom, 'textarea');
  const hasButtons = hasChildType(dom, 'button');
  
  const content = {
    text: options.includeText !== false ? textContent : [],
    totalTextLength,
    hasText,
    hasImages,
    hasInputs,
    hasButtons,
  };
  
  console.log(`  📦 Content: text=${hasText}, images=${hasImages}, inputs=${hasInputs}, buttons=${hasButtons}`);
  
  // Interactivity
  const clickable = isClickable(dom);
  const formElement = ['input', 'textarea', 'select', 'form'].includes(dom.tag);
  const interactionLevel = determineInteractivity(clickable, formElement, elementType);
  
  const interactivity = {
    isClickable: clickable,
    isFormElement: formElement,
    hasHoverState: clickable || formElement,
    interactionLevel,
  };
  
  console.log(`  🖱️  Interactivity: ${interactionLevel} (clickable=${clickable})`);
  
  // Structure
  const hasChildren = dom.children.length > 0;
  const isContainer = ['div', 'section', 'article'].includes(dom.tag) && hasChildren;
  
  const structure = {
    htmlTag: dom.tag,
    elementType,
    hasChildren,
    childrenCount: dom.children.length,
    isContainer,
  };
  
  console.log(`  🏗️  Structure: <${dom.tag}> with ${dom.children.length} children`);
  
  // Patterns
  const patterns = detectPatterns(dom, role);
  const detectedPatterns = Object.entries(patterns)
    .filter(([, value]) => value)
    .map(([key]) => key);
  
  console.log(`  🔍 Patterns detected: ${detectedPatterns.length > 0 ? detectedPatterns.join(', ') : 'none'}`);
  console.log('✅ Semantic feature extraction complete');
  
  return {
    role,
    roleConfidence: confidence,
    content,
    interactivity,
    structure,
    patterns,
  };
}

