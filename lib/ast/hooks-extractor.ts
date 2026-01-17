/**
 * Hooks Extractor
 * Extracts React hooks usage from components
 */

import traverse from '@babel/traverse';
import * as t from '@babel/types';
import type { HookInfo } from './analyzer-types';

/**
 * Common React hooks
 */
const REACT_HOOKS = [
  'useState',
  'useEffect',
  'useContext',
  'useReducer',
  'useCallback',
  'useMemo',
  'useRef',
  'useImperativeHandle',
  'useLayoutEffect',
  'useDebugValue',
  'useDeferredValue',
  'useTransition',
  'useId',
  'useSyncExternalStore',
  'useInsertionEffect',
];

/**
 * Check if identifier is a React hook
 */
function isReactHook(name: string): boolean {
  return REACT_HOOKS.includes(name) || /^use[A-Z]/.test(name);
}

/**
 * Extract arguments from hook call
 */
function extractHookArguments(node: t.CallExpression): string[] {
  return node.arguments.map((arg) => {
    if (t.isIdentifier(arg)) {
      return arg.name;
    }
    if (t.isStringLiteral(arg)) {
      return `"${arg.value}"`;
    }
    if (t.isNumericLiteral(arg)) {
      return arg.value.toString();
    }
    if (t.isBooleanLiteral(arg)) {
      return arg.value.toString();
    }
    if (t.isArrowFunctionExpression(arg) || t.isFunctionExpression(arg)) {
      return 'function';
    }
    if (t.isArrayExpression(arg)) {
      return `[${arg.elements.length} items]`;
    }
    if (t.isObjectExpression(arg)) {
      return `{${arg.properties.length} props}`;
    }
    return 'expression';
  });
}

/**
 * Extract hooks from a component node
 */
export function extractHooks(node: t.Node): HookInfo[] {
  const hooks: HookInfo[] = [];

  traverse(node as any, {
    noScope: true,
    CallExpression(path) {
      const callee = path.node.callee;

      // Direct hook call: useState(...)
      if (t.isIdentifier(callee) && isReactHook(callee.name)) {
        hooks.push({
          name: callee.name,
          arguments: extractHookArguments(path.node),
          line: path.node.loc?.start.line,
        });
      }
      // Hook from React namespace: React.useState(...)
      else if (
        t.isMemberExpression(callee) &&
        t.isIdentifier(callee.object, { name: 'React' }) &&
        t.isIdentifier(callee.property) &&
        isReactHook(callee.property.name)
      ) {
        hooks.push({
          name: callee.property.name,
          arguments: extractHookArguments(path.node),
          line: path.node.loc?.start.line,
        });
      }
    },
  });

  return hooks;
}

/**
 * Group hooks by type
 */
export function groupHooksByType(hooks: HookInfo[]): Record<string, HookInfo[]> {
  return hooks.reduce(
    (groups, hook) => {
      if (!groups[hook.name]) {
        groups[hook.name] = [];
      }
      groups[hook.name].push(hook);
      return groups;
    },
    {} as Record<string, HookInfo[]>
  );
}

/**
 * Get hook usage statistics
 */
export function getHookStatistics(hooks: HookInfo[]): {
  total: number;
  byType: Record<string, number>;
  hasState: boolean;
  hasEffects: boolean;
} {
  const byType: Record<string, number> = {};
  let hasState = false;
  let hasEffects = false;

  hooks.forEach((hook) => {
    byType[hook.name] = (byType[hook.name] || 0) + 1;

    if (hook.name === 'useState' || hook.name === 'useReducer') {
      hasState = true;
    }
    if (hook.name === 'useEffect' || hook.name === 'useLayoutEffect') {
      hasEffects = true;
    }
  });

  return {
    total: hooks.length,
    byType,
    hasState,
    hasEffects,
  };
}

