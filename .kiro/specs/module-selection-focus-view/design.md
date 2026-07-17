# Design Document: Module Selection Focus View

## Overview

This design specifies the technical implementation for adding a module selector modal to the EduGraph knowledge graph visualizer. When users click the "Focus View" button from Galaxy View, a modal will appear allowing them to select which module to focus on before transitioning to Focus View mode.

### Current Behavior

Currently, the Expand.jsx component has two view modes:
- **Galaxy View**: Displays all modules and their prerequisites in a connected graph
- **Focus View**: Displays a single module with its prerequisites in detail

The view mode toggle button switches between these modes, but when transitioning from Galaxy to Focus View, the system defaults to showing a specific module (either from URL parameter or the first module in the array) without user selection.

### Proposed Behavior

When users click "Focus View" from Galaxy View, a modal will appear displaying all available modules. Users can:
- Browse the list of modules with visual indicators (colors, completion status)
- Select a module to focus on
- Cancel and return to Galaxy View
- Navigate using keyboard (arrow keys, Enter, Escape)

Direct navigation to Focus View (via URL, dashboard links, or sidebar navigation) will bypass the modal and go directly to the specified module.

## Architecture

### Component Structure

```
Expand.jsx (Parent Component)
├── ForceGraph2D (Graph Visualization)
├── Header (with view mode toggle)
├── Navigation Bar (module tabs - Focus View only)
├── Info Panel (node details sidebar)
└── ModuleSelector (NEW - Modal Component)
```

### State Management

The Expand.jsx component will manage the following new state:

```javascript
const [showModuleSelector, setShowModuleSelector] = useState(false);
```

This boolean state controls the visibility of the ModuleSelector modal.

### Component Interaction Flow

```mermaid
graph TD
    A[User in Galaxy View] --> B{Clicks Focus View Button}
    B --> C[Set showModuleSelector = true]
    C --> D[ModuleSelector Modal Opens]
    D --> E{User Action}
    E -->|Selects Module| F[Update activeModuleId]
    F --> G[Set viewMode = 'focused']
    G --> H[Close Modal]
    H --> I[Display Focus View]
    E -->|Clicks Cancel/Escape| J[Close Modal]
    J --> K[Remain in Galaxy View]
    E -->|Clicks Backdrop| J
```

### Direct Navigation Flow

```mermaid
graph TD
    A[User Navigates] --> B{Has module param?}
    B -->|Yes| C[Set activeModuleId from param]
    C --> D[Set viewMode = 'focused']
    D --> E[Display Focus View]
    B -->|No| F[Default to first module]
    F --> D
```

## Components and Interfaces

### ModuleSelector Component

**File Location**: `frontend/src/components/visuals/ModuleSelector.jsx`

**Props Interface**:

```typescript
interface ModuleSelectorProps {
  isOpen: boolean;                    // Controls modal visibility
  onClose: () => void;                // Callback when modal should close
  modules: Module[];                  // Array of available modules
  completedModuleIds: string[];       // Array of completed module IDs
  onSelectModule: (moduleId: string) => void; // Callback when module is selected
  theme: 'light' | 'dark';           // Current theme
}
```

**Module Data Structure**:

```typescript
interface Module {
  id: string;                         // Unique identifier (e.g., "ds-intro", "67abc123...")
  title: string;                      // Display name (e.g., "01. Intro to DS")
  longDescription: string;            // Brief description
  color: string;                      // Hex color for visual association
  prerequisites?: Prerequisite[];     // Array of prerequisite concepts
}
```

### Component Implementation

**ModuleSelector.jsx**:

```jsx
import React, { useEffect, useRef } from 'react';
import { X, CheckCircle2, Circle } from 'lucide-react';

export default function ModuleSelector({
  isOpen,
  onClose,
  modules,
  completedModuleIds,
  onSelectModule,
  theme
}) {
  const firstModuleRef = useRef(null);
  const modalRef = useRef(null);

  // Auto-focus first module when modal opens
  useEffect(() => {
    if (isOpen && firstModuleRef.current) {
      firstModuleRef.current.focus();
    }
  }, [isOpen]);

  // Handle keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const focusableElements = modalRef.current?.querySelectorAll('[data-module-button]');
        const currentIndex = Array.from(focusableElements).indexOf(document.activeElement);
        
        if (e.key === 'ArrowDown' && currentIndex < focusableElements.length - 1) {
          focusableElements[currentIndex + 1].focus();
        } else if (e.key === 'ArrowUp' && currentIndex > 0) {
          focusableElements[currentIndex - 1].focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div 
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="module-selector-title"
    >
      <div 
        ref={modalRef}
        className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-2xl max-h-[80vh] overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col"
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
          <h2 
            id="module-selector-title"
            className="text-2xl font-bold text-slate-800 dark:text-white"
          >
            Select a Module to Focus On
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors"
            aria-label="Close module selector"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        {/* Module List */}
        <div className="flex-1 overflow-y-auto p-6">
          {modules.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Circle className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium">No modules available</p>
              <p className="text-sm mt-2">Please check back later or contact your instructor.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {modules.map((module, index) => {
                const isCompleted = completedModuleIds.includes(module.id);
                
                return (
                  <button
                    key={module.id}
                    ref={index === 0 ? firstModuleRef : null}
                    data-module-button
                    onClick={() => onSelectModule(module.id)}
                    className="w-full p-4 rounded-xl border-2 transition-all text-left hover:scale-[1.02] hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900"
                    style={{
                      borderColor: isCompleted ? '#22c55e' : module.color,
                      backgroundColor: theme === 'dark' 
                        ? `${module.color}10` 
                        : `${module.color}08`
                    }}
                    aria-label={`Select ${module.title}${isCompleted ? ' (completed)' : ''}`}
                  >
                    <div className="flex items-start gap-4">
                      {/* Color Indicator */}
                      <div 
                        className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 shadow-md"
                        style={{ backgroundColor: isCompleted ? '#22c55e' : module.color }}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="w-6 h-6 text-white" />
                        ) : (
                          <span className="text-white font-bold text-lg">
                            {module.title.match(/\d+/)?.[0] || index + 1}
                          </span>
                        )}
                      </div>

                      {/* Module Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                            {module.title}
                          </h3>
                          {isCompleted && (
                            <span className="px-2 py-0.5 text-xs font-bold bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full">
                              COMPLETED
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                          {module.longDescription}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
          <button
            onClick={onClose}
            className="w-full py-3 border-2 border-slate-300 dark:border-slate-700 rounded-xl font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
```

### Integration with Expand.jsx

**Modified View Mode Toggle Logic**:

```javascript
// Current implementation (line ~540)
<button
  onClick={() => setViewMode(prev => prev === 'focused' ? 'galaxy' : 'focused')}
  className={...}
>
  {viewMode === 'focused' ? <Globe className="w-3 h-3" /> : <Share2 className="w-3 h-3" />}
  {viewMode === 'focused' ? 'Enter Galaxy Mode' : 'Focus View'}
</button>

// New implementation
<button
  onClick={() => {
    if (viewMode === 'focused') {
      // Switching from Focus to Galaxy - direct transition
      setViewMode('galaxy');
    } else {
      // Switching from Galaxy to Focus - show module selector
      setShowModuleSelector(true);
    }
  }}
  className={...}
>
  {viewMode === 'focused' ? <Globe className="w-3 h-3" /> : <Share2 className="w-3 h-3" />}
  {viewMode === 'focused' ? 'Enter Galaxy Mode' : 'Focus View'}
</button>
```

**Module Selection Handler**:

```javascript
const handleModuleSelection = (moduleId) => {
  setActiveModuleId(moduleId);
  setViewMode('focused');
  setShowModuleSelector(false);
};

const handleCloseModuleSelector = () => {
  setShowModuleSelector(false);
  // Remain in Galaxy View
};
```

**Modal Rendering**:

```jsx
{/* Add before closing div of main component */}
<ModuleSelector
  isOpen={showModuleSelector}
  onClose={handleCloseModuleSelector}
  modules={dynamicModules}
  completedModuleIds={completedNodeIds}
  onSelectModule={handleModuleSelection}
  theme={theme}
/>
```

**Graph Interaction Prevention**:

```jsx
<ForceGraph2D
  ref={fgRef}
  graphData={graphData}
  backgroundColor="rgba(0,0,0,0)"
  
  // Disable interactions when modal is open
  onNodeClick={showModuleSelector ? null : handleNodeClick}
  onBackgroundClick={showModuleSelector ? null : handleBackgroundClick}
  enableNodeDrag={!showModuleSelector}
  enableZoomInteraction={!showModuleSelector}
  enablePanInteraction={!showModuleSelector}
  
  // ... rest of props
/>
```

## Data Models

### State Variables

```javascript
// Existing state in Expand.jsx
const [selectedNode, setSelectedNode] = useState(null);
const [viewMode, setViewMode] = useState('focused');
const [dynamicModules, setDynamicModules] = useState(dsModules);
const [activeModuleId, setActiveModuleId] = useState(searchParams.get('module') || dynamicModules[0]?.id);
const [completedNodeIds, setCompletedNodeIds] = useState([]);

// New state
const [showModuleSelector, setShowModuleSelector] = useState(false);
```

### Module Data Flow

```mermaid
sequenceDiagram
    participant User
    participant Expand
    participant API
    participant ModuleSelector

    User->>Expand: Page Load
    Expand->>API: GET /api/syllabus/graph-data
    API-->>Expand: Return modules array
    Expand->>Expand: Sort modules alphabetically
    Expand->>Expand: Set dynamicModules state
    
    User->>Expand: Click "Focus View" button
    Expand->>Expand: Set showModuleSelector = true
    Expand->>ModuleSelector: Render with modules prop
    ModuleSelector-->>User: Display modal
    
    User->>ModuleSelector: Select module
    ModuleSelector->>Expand: onSelectModule(moduleId)
    Expand->>Expand: Update activeModuleId
    Expand->>Expand: Set viewMode = 'focused'
    Expand->>Expand: Set showModuleSelector = false
    Expand-->>User: Display Focus View
```

## Error Handling

### Loading State

When modules are still being fetched from the API:

```jsx
{modules.length === 0 && !loadingError ? (
  <div className="text-center py-12">
    <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
    <p className="text-slate-600 dark:text-slate-400">Loading modules...</p>
  </div>
) : modules.length === 0 ? (
  <div className="text-center py-12 text-slate-400">
    <Circle className="w-12 h-12 mx-auto mb-4 opacity-50" />
    <p className="text-lg font-medium">No modules available</p>
    <p className="text-sm mt-2">Please check back later or contact your instructor.</p>
  </div>
) : (
  // Render module list
)}
```

### API Fetch Error Handling

In Expand.jsx, enhance the existing fetch error handling:

```javascript
useEffect(() => {
  setLoadingModules(true);
  fetch('http://localhost:5001/api/syllabus/graph-data')
    .then(res => {
      if (!res.ok) throw new Error("Failed to fetch dynamic graph data");
      return res.json();
    })
    .then(data => {
      if (data && data.length > 0) {
        data.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
        setDynamicModules(data);
        setLoadingError(null);
        
        // ... existing logic
      } else {
        setLoadingError("No modules found");
      }
    })
    .catch(err => {
      console.error("Could not fetch dynamic modules:", err);
      setLoadingError(err.message);
      // Fallback to static modules if available
      if (dsModules.length > 0) {
        setDynamicModules(dsModules);
      }
    })
    .finally(() => {
      setLoadingModules(false);
    });
}, []);
```

### Invalid Module Selection

If a user somehow selects an invalid module ID:

```javascript
const handleModuleSelection = (moduleId) => {
  const moduleExists = dynamicModules.find(m => m.id === moduleId);
  
  if (!moduleExists) {
    console.error(`Invalid module ID: ${moduleId}`);
    // Fallback to first module
    setActiveModuleId(dynamicModules[0]?.id);
  } else {
    setActiveModuleId(moduleId);
  }
  
  setViewMode('focused');
  setShowModuleSelector(false);
};
```

### Modal Accessibility Errors

Ensure proper ARIA attributes and keyboard navigation:

```jsx
<div 
  role="dialog"
  aria-modal="true"
  aria-labelledby="module-selector-title"
  aria-describedby="module-selector-description"
>
  <h2 id="module-selector-title">Select a Module to Focus On</h2>
  <p id="module-selector-description" className="sr-only">
    Choose a module from the list below to view its detailed knowledge graph
  </p>
  {/* ... */}
</div>
```

## Testing Strategy

### Unit Tests

**ModuleSelector Component Tests**:

1. **Rendering Tests**:
   - Renders correctly when `isOpen` is true
   - Does not render when `isOpen` is false
   - Displays all modules from props
   - Shows "No modules available" message when modules array is empty
   - Displays loading state appropriately

2. **Interaction Tests**:
   - Calls `onSelectModule` with correct module ID when module is clicked
   - Calls `onClose` when close button is clicked
   - Calls `onClose` when backdrop is clicked
   - Calls `onClose` when Escape key is pressed
   - Does not close when clicking inside modal content

3. **Visual Indicator Tests**:
   - Displays checkmark for completed modules
   - Applies correct color styling based on module color
   - Shows "COMPLETED" badge for completed modules
   - Applies correct theme-based styling

4. **Keyboard Navigation Tests**:
   - Auto-focuses first module when modal opens
   - Arrow Down moves focus to next module
   - Arrow Up moves focus to previous module
   - Enter key on focused module calls `onSelectModule`
   - Tab key cycles through focusable elements

**Expand.jsx Integration Tests**:

1. **State Management Tests**:
   - `showModuleSelector` is false by default
   - Clicking "Focus View" from Galaxy View sets `showModuleSelector` to true
   - Clicking "Enter Galaxy Mode" from Focus View does not show modal
   - Selecting a module updates `activeModuleId` and `viewMode`
   - Closing modal without selection keeps `viewMode` as 'galaxy'

2. **Direct Navigation Tests**:
   - URL with module parameter bypasses modal
   - Dashboard link navigation bypasses modal
   - Sidebar navigation bypasses modal
   - Invalid module ID in URL falls back to first module

3. **Graph Interaction Tests**:
   - Graph interactions are disabled when modal is open
   - Graph interactions are enabled when modal is closed
   - Node clicks do not trigger when modal is open
   - Zoom and pan are disabled when modal is open

### Integration Tests

1. **End-to-End User Flow**:
   - User loads page in Galaxy View
   - User clicks "Focus View" button
   - Modal appears with module list
   - User selects a module
   - Graph transitions to Focus View showing selected module
   - URL updates with module parameter

2. **Keyboard Navigation Flow**:
   - User opens modal
   - User navigates with arrow keys
   - User selects module with Enter
   - Graph transitions correctly

3. **Cancel Flow**:
   - User opens modal
   - User presses Escape
   - Modal closes
   - User remains in Galaxy View

4. **Direct Navigation Flow**:
   - User clicks module card from Dashboard
   - Page loads directly in Focus View
   - Modal does not appear
   - Correct module is displayed

### Manual Testing Checklist

- [ ] Modal appears centered on screen
- [ ] Modal backdrop dims the graph behind it
- [ ] Module colors match graph node colors
- [ ] Completed modules show green checkmark
- [ ] Hover effects work on module buttons
- [ ] Focus ring appears on keyboard navigation
- [ ] Modal is responsive on different screen sizes
- [ ] Dark mode styling is correct
- [ ] Light mode styling is correct
- [ ] Animations are smooth (fade-in, scale)
- [ ] Screen reader announces modal correctly
- [ ] All interactive elements are keyboard accessible

## Accessibility Considerations

### ARIA Attributes

```jsx
<div 
  role="dialog"
  aria-modal="true"
  aria-labelledby="module-selector-title"
  aria-describedby="module-selector-description"
>
  <h2 id="module-selector-title">Select a Module to Focus On</h2>
  <p id="module-selector-description" className="sr-only">
    Choose a module from the list below to view its detailed knowledge graph. 
    Use arrow keys to navigate and Enter to select.
  </p>
</div>
```

### Keyboard Navigation

- **Tab**: Cycle through focusable elements (close button, module buttons, cancel button)
- **Shift+Tab**: Reverse cycle
- **Arrow Down**: Move focus to next module
- **Arrow Up**: Move focus to previous module
- **Enter**: Select focused module
- **Escape**: Close modal and return to Galaxy View
- **Space**: Select focused module (button default behavior)

### Focus Management

1. When modal opens, focus moves to first module button
2. Focus is trapped within modal (cannot tab to elements behind modal)
3. When modal closes, focus returns to the "Focus View" button that opened it
4. Focus ring is clearly visible on all interactive elements

### Screen Reader Support

```jsx
<button
  aria-label={`Select ${module.title}${isCompleted ? ' (completed)' : ''}`}
  aria-describedby={`module-desc-${module.id}`}
>
  {/* Visual content */}
  <span id={`module-desc-${module.id}`} className="sr-only">
    {module.longDescription}
  </span>
</button>
```

### Color Contrast

- Ensure text on colored backgrounds meets WCAG AA standards (4.5:1 for normal text)
- Use semi-transparent overlays on module buttons to maintain readability
- Provide visual indicators beyond color (checkmarks, badges) for completed modules

### Reduced Motion

```css
@media (prefers-reduced-motion: reduce) {
  .animate-fade-in,
  .hover\\:scale-\\[1\\.02\\] {
    animation: none;
    transform: none;
  }
}
```

## Performance Considerations

### Rendering Optimization

1. **Memoization**: Use `React.memo` for ModuleSelector if parent re-renders frequently
2. **Virtual Scrolling**: If module list exceeds 50 items, implement virtual scrolling
3. **Lazy Loading**: Load module descriptions on demand if they are large

```jsx
const ModuleSelector = React.memo(({ isOpen, onClose, modules, ... }) => {
  // Component implementation
});
```

### Animation Performance

1. Use CSS transforms for animations (GPU-accelerated)
2. Avoid animating expensive properties (width, height, top, left)
3. Use `will-change` sparingly for critical animations

```css
.modal-backdrop {
  will-change: opacity;
  transition: opacity 200ms ease-in-out;
}

.modal-content {
  will-change: transform, opacity;
  transition: transform 200ms ease-out, opacity 200ms ease-in-out;
}
```

### Event Listener Cleanup

Ensure all event listeners are properly cleaned up:

```javascript
useEffect(() => {
  if (!isOpen) return;

  const handleKeyDown = (e) => {
    // Handle keyboard events
  };

  document.addEventListener('keydown', handleKeyDown);
  
  // Cleanup function
  return () => {
    document.removeEventListener('keydown', handleKeyDown);
  };
}, [isOpen, onClose]);
```

### Focus Trap Implementation

Implement focus trap to prevent focus from leaving modal:

```javascript
useEffect(() => {
  if (!isOpen) return;

  const modal = modalRef.current;
  if (!modal) return;

  const focusableElements = modal.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );
  
  const firstElement = focusableElements[0];
  const lastElement = focusableElements[focusableElements.length - 1];

  const handleTabKey = (e) => {
    if (e.key !== 'Tab') return;

    if (e.shiftKey) {
      if (document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
      }
    } else {
      if (document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
      }
    }
  };

  modal.addEventListener('keydown', handleTabKey);
  return () => modal.removeEventListener('keydown', handleTabKey);
}, [isOpen]);
```

## Implementation Checklist

### Phase 1: Component Creation
- [ ] Create `ModuleSelector.jsx` component file
- [ ] Implement basic modal structure (backdrop, container, header, footer)
- [ ] Add module list rendering with proper styling
- [ ] Implement close button functionality
- [ ] Add backdrop click-to-close functionality

### Phase 2: Visual Design
- [ ] Apply theme-aware styling (dark/light mode)
- [ ] Add module color indicators
- [ ] Implement completion status badges
- [ ] Add hover effects and transitions
- [ ] Ensure responsive design for mobile/tablet

### Phase 3: Keyboard Navigation
- [ ] Implement auto-focus on first module
- [ ] Add arrow key navigation
- [ ] Add Enter key selection
- [ ] Add Escape key close
- [ ] Implement focus trap

### Phase 4: Integration
- [ ] Add state variable to Expand.jsx
- [ ] Modify view mode toggle button logic
- [ ] Create module selection handler
- [ ] Add modal rendering in Expand.jsx
- [ ] Disable graph interactions when modal is open

### Phase 5: Accessibility
- [ ] Add ARIA attributes
- [ ] Implement screen reader support
- [ ] Ensure keyboard accessibility
- [ ] Test with screen reader
- [ ] Verify color contrast ratios

### Phase 6: Error Handling
- [ ] Add loading state handling
- [ ] Implement empty state display
- [ ] Add API error handling
- [ ] Validate module selection

### Phase 7: Testing
- [ ] Write unit tests for ModuleSelector
- [ ] Write integration tests for Expand.jsx
- [ ] Perform manual testing
- [ ] Test keyboard navigation
- [ ] Test screen reader compatibility
- [ ] Test on different browsers
- [ ] Test on mobile devices

### Phase 8: Documentation
- [ ] Add JSDoc comments to component
- [ ] Document props interface
- [ ] Add usage examples
- [ ] Update README if necessary

## Future Enhancements

### Search Functionality

Add a search input to filter modules:

```jsx
const [searchQuery, setSearchQuery] = useState('');

const filteredModules = modules.filter(module =>
  module.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
  module.longDescription.toLowerCase().includes(searchQuery.toLowerCase())
);
```

### Module Preview

Show a mini preview of the module's graph structure on hover:

```jsx
<div className="absolute right-0 top-0 w-64 h-48 bg-white dark:bg-slate-800 rounded-lg shadow-xl p-4">
  <MiniGraphPreview moduleId={module.id} />
</div>
```

### Recently Viewed Modules

Track and display recently viewed modules at the top of the list:

```jsx
const recentModules = getRecentlyViewedModules(); // From localStorage

<div className="mb-4">
  <h3 className="text-sm font-bold text-slate-500 uppercase mb-2">Recently Viewed</h3>
  {recentModules.map(module => (
    // Render module button
  ))}
</div>
```

### Module Progress Indicators

Show progress percentage for each module:

```jsx
<div className="mt-2">
  <div className="flex justify-between text-xs text-slate-500 mb-1">
    <span>Progress</span>
    <span>{module.progress}%</span>
  </div>
  <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full">
    <div 
      className="h-full bg-blue-500 rounded-full transition-all"
      style={{ width: `${module.progress}%` }}
    />
  </div>
</div>
```

### Recommended Next Module

Highlight the recommended next module based on completion status:

```jsx
{module.isRecommended && (
  <span className="absolute top-2 right-2 px-2 py-1 text-xs font-bold bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 rounded-full">
    RECOMMENDED
  </span>
)}
```

## Conclusion

This design provides a comprehensive implementation plan for adding a module selector modal to the EduGraph visualizer. The modal will enhance user experience by allowing explicit module selection when transitioning to Focus View, while maintaining direct navigation capabilities for bookmarked or linked modules.

The implementation follows existing design patterns in the codebase (similar to AddQuestionModal, StudentProgressModal, and ScheduleTestModal), ensures accessibility compliance, and provides a smooth, intuitive user experience with proper keyboard navigation and visual feedback.
