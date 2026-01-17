/**
 * Prop Inference Usage Examples
 */

import { analyzeReactComponent } from './component-analyzer';
import { inferProps, inferSimpleProps, generateMockProps, validateProps } from './prop-inference';

/**
 * Example 1: Infer props for a simple component
 */
export function exampleSimpleComponentProps() {
  const sourceCode = `
    interface ButtonProps {
      label: string;
      onClick: () => void;
      disabled?: boolean;
    }

    export function Button({ label, onClick, disabled = false }: ButtonProps) {
      return <button onClick={onClick} disabled={disabled}>{label}</button>;
    }
  `;

  const analysis = analyzeReactComponent(sourceCode);
  if (!analysis) return;

  const result = inferProps(analysis, {
    includeOptionalProps: true,
    useRealisticValues: true,
  });

  console.log('Inferred Props:');
  console.log(JSON.stringify(result.props, null, 2));
  console.log('\nMissing Required:', result.missingRequired);
  console.log('Warnings:', result.warnings);

  // Output example:
  // {
  //   "label": {
  //     "value": "Button",
  //     "type": "string",
  //     "confidence": "high",
  //     "source": "type-annotation"
  //   },
  //   "onClick": {
  //     "value": [Function],
  //     "type": "Function",
  //     "confidence": "high",
  //     "source": "type-annotation"
  //   },
  //   "disabled": {
  //     "value": false,
  //     "type": "boolean",
  //     "confidence": "high",
  //     "source": "default"
  //   }
  // }

  return result;
}

/**
 * Example 2: Generate simple props object
 */
export function exampleSimpleProps() {
  const sourceCode = `
    interface CardProps {
      title: string;
      description: string;
      imageUrl: string;
      tags: string[];
      isPublished: boolean;
    }

    export const Card = ({ title, description, imageUrl, tags, isPublished }: CardProps) => (
      <div>
        <img src={imageUrl} alt={title} />
        <h2>{title}</h2>
        <p>{description}</p>
        {tags.map(tag => <span key={tag}>{tag}</span>)}
        {isPublished && <span>Published</span>}
      </div>
    );
  `;

  const analysis = analyzeReactComponent(sourceCode);
  if (!analysis) return;

  const props = inferSimpleProps(analysis, { useRealisticValues: true });

  console.log('Simple Props:', props);

  // Output example:
  // {
  //   title: 'Sample Title',
  //   description: 'This is a sample description for the component',
  //   imageUrl: '/images/sample.jpg',
  //   tags: ['Item 1', 'Item 2', 'Item 3'],
  //   isPublished: true
  // }

  return props;
}

/**
 * Example 3: Props with complex types
 */
export function exampleComplexProps() {
  const sourceCode = `
    type User = {
      id: number;
      name: string;
      email: string;
    };

    interface UserCardProps {
      user: User;
      onEdit: (id: number) => void;
      onDelete: (id: number) => Promise<void>;
      metadata?: Record<string, any>;
    }

    export function UserCard({ user, onEdit, onDelete, metadata }: UserCardProps) {
      return (
        <div>
          <h3>{user.name}</h3>
          <p>{user.email}</p>
          <button onClick={() => onEdit(user.id)}>Edit</button>
          <button onClick={() => onDelete(user.id)}>Delete</button>
        </div>
      );
    }
  `;

  const analysis = analyzeReactComponent(sourceCode);
  if (!analysis) return;

  const props = inferSimpleProps(analysis);

  console.log('Complex Props:', JSON.stringify(props, null, 2));

  // Output example:
  // {
  //   user: {},
  //   onEdit: [Function],
  //   onDelete: [Function],
  //   metadata: {}
  // }

  return props;
}

/**
 * Example 4: Props with union types
 */
export function exampleUnionTypes() {
  const sourceCode = `
    interface AlertProps {
      message: string;
      type: 'success' | 'error' | 'warning' | 'info';
      size?: 'sm' | 'md' | 'lg';
      onClose?: () => void;
    }

    export function Alert({ message, type, size = 'md', onClose }: AlertProps) {
      return (
        <div className={\`alert alert-\${type} alert-\${size}\`}>
          {message}
          {onClose && <button onClick={onClose}>×</button>}
        </div>
      );
    }
  `;

  const analysis = analyzeReactComponent(sourceCode);
  if (!analysis) return;

  const props = inferSimpleProps(analysis, { includeOptionalProps: true });

  console.log('Union Type Props:', props);

  // Output example:
  // {
  //   message: 'Sample message',
  //   type: 'success',  // First value from union
  //   size: 'md',       // From default value
  //   onClose: [Function]
  // }

  return props;
}

/**
 * Example 5: Generate props from schema
 */
export function exampleGenerateFromSchema() {
  const propsSchema = [
    { name: 'username', type: 'string', required: true },
    { name: 'age', type: 'number', required: true },
    { name: 'email', type: 'string', required: true },
    { name: 'isAdmin', type: 'boolean', required: false },
    { name: 'tags', type: 'string[]', required: false },
  ];

  const mockProps = generateMockProps(propsSchema, { useRealisticValues: true });

  console.log('Generated Props:', mockProps);

  // Output example:
  // {
  //   username: 'John Doe',
  //   age: 42,
  //   email: 'user@example.com',
  //   isAdmin: true,
  //   tags: ['Item 1', 'Item 2', 'Item 3']
  // }

  return mockProps;
}

/**
 * Example 6: Validate props
 */
export function exampleValidateProps() {
  const sourceCode = `
    interface FormProps {
      title: string;
      onSubmit: (data: any) => void;
      isLoading: boolean;
    }

    export function Form({ title, onSubmit, isLoading }: FormProps) {
      return (
        <form onSubmit={onSubmit}>
          <h2>{title}</h2>
          <button disabled={isLoading}>Submit</button>
        </form>
      );
    }
  `;

  const analysis = analyzeReactComponent(sourceCode);
  if (!analysis) return;

  // Valid props
  const validProps = {
    title: 'My Form',
    onSubmit: () => {},
    isLoading: false,
  };

  const validResult = validateProps(analysis, validProps);
  console.log('Valid Props:', validResult);

  // Invalid props (missing required)
  const invalidProps = {
    title: 'My Form',
    // missing onSubmit and isLoading
  };

  const invalidResult = validateProps(analysis, invalidProps);
  console.log('Invalid Props:', invalidResult);

  // Extra props
  const extraProps = {
    title: 'My Form',
    onSubmit: () => {},
    isLoading: false,
    extraProp: 'not needed',
  };

  const extraResult = validateProps(analysis, extraProps);
  console.log('Extra Props:', extraResult);

  return { validResult, invalidResult, extraResult };
}

/**
 * Example 7: Deterministic generation with seed
 */
export function exampleDeterministicProps() {
  const sourceCode = `
    interface Props {
      name: string;
      count: number;
      active: boolean;
    }

    export const Component = ({ name, count, active }: Props) => (
      <div>{name}: {count}</div>
    );
  `;

  const analysis = analyzeReactComponent(sourceCode);
  if (!analysis) return;

  // Generate with seed
  const props1 = inferSimpleProps(analysis, { seed: 12345 });
  const props2 = inferSimpleProps(analysis, { seed: 12345 });
  const props3 = inferSimpleProps(analysis, { seed: 67890 });

  console.log('Props 1 (seed 12345):', props1);
  console.log('Props 2 (seed 12345):', props2);
  console.log('Props 3 (seed 67890):', props3);

  // props1 and props2 should be identical
  console.log('Props 1 === Props 2:', JSON.stringify(props1) === JSON.stringify(props2));

  return { props1, props2, props3 };
}

/**
 * Example 8: Realistic vs simple values
 */
export function exampleRealisticVsSimple() {
  const sourceCode = `
    interface ProfileProps {
      name: string;
      email: string;
      age: number;
      isActive: boolean;
    }

    export const Profile = ({ name, email, age, isActive }: ProfileProps) => (
      <div>
        <h2>{name}</h2>
        <p>{email}</p>
        <p>Age: {age}</p>
        <p>Status: {isActive ? 'Active' : 'Inactive'}</p>
      </div>
    );
  `;

  const analysis = analyzeReactComponent(sourceCode);
  if (!analysis) return;

  const realisticProps = inferSimpleProps(analysis, { useRealisticValues: true });
  const simpleProps = inferSimpleProps(analysis, { useRealisticValues: false });

  console.log('Realistic Props:', realisticProps);
  // { name: 'John Doe', email: 'user@example.com', age: 42, isActive: true }

  console.log('Simple Props:', simpleProps);
  // { name: 'Sample text', email: 'Sample text', age: 42, isActive: true }

  return { realisticProps, simpleProps };
}

// Run examples if this file is executed directly
if (require.main === module) {
  console.log('=== Example 1: Simple Component Props ===');
  exampleSimpleComponentProps();

  console.log('\n=== Example 2: Simple Props Object ===');
  exampleSimpleProps();

  console.log('\n=== Example 3: Complex Props ===');
  exampleComplexProps();

  console.log('\n=== Example 4: Union Types ===');
  exampleUnionTypes();

  console.log('\n=== Example 5: Generate from Schema ===');
  exampleGenerateFromSchema();

  console.log('\n=== Example 6: Validate Props ===');
  exampleValidateProps();

  console.log('\n=== Example 7: Deterministic Props ===');
  exampleDeterministicProps();

  console.log('\n=== Example 8: Realistic vs Simple ===');
  exampleRealisticVsSimple();
}

