# Implementation Plan: Module Selection Focus View

## Overview

This implementation plan guides the development of a module selector modal for the EduGraph knowledge graph visualizer. When users click "Focus View" from Galaxy View, a modal will appear allowing them to select which module to focus on. The implementation uses React with JSX and integrates with the existing Expand.jsx component.

## Tasks

- [ ] 1. Create ModuleSelector component foundation
  - Create new file `frontend/src/components/visuals/ModuleSelector.jsx`
  - Implement basic component structure with props interface (isOpen, onClose, modules, completedModuleIds, onSelectModule, theme)
  - Add modal backdrop with semi-transparent overlay
  - Implement conditional rendering based on isOpen prop
  - _Requirements: 1.1, 1.4_

- [ ] 2. Implement modal layout and structure
  - [ ] 2.1 Create modal header section
    - Add title "Select a Module to Focus On"
    - Add close button with X icon from lucide-react
    - Apply theme-aware styling for header background
    - _Requirements: 1.6, 3.1, 3.3_
  
  - [ ] 2.2 Create scrollable module list container
    - Implement flex-1 overflow-y-auto container for module list
    - Add proper padding and spacing
    - Handle empty state with "No modules available" message
    - _Requirements: 1.2, 3.2, 7.5_
  
  - [ ] 2.3 Create modal footer with cancel button
    - Add full-width cancel button
    - Apply theme-aware styling
    - Wire up onClose callback
    - _Requirements: 1.5_

- [ ] 3. Implement module list item rendering
  - [ ] 3.1 Create module button component structure
    - Map over modules array to render individual module buttons
    - Apply dynamic border color based on module.color
    - Add semi-transparent background using module color with opacity
    - Implement hover effects (scale-[1.02], shadow-lg)
    - _Requirements: 1.2, 1.3, 2.5, 3.2, 3.4_
  
  - [ ] 3.2 Add module visual indicators
    - Create color indicator box (12x12) with module color or green for completed
    - Display CheckCircle2 icon for completed modules
    - Display module number for non-completed modules
    - _Requirements: 3.4, 3.5_
  
  - [ ] 3.3 Add module information display
    - Display module title with proper typography
    - Add "COMPLETED" badge for completed modules
    - Display module longDescription with line-clamp-2
    - Apply theme-aware text colors
    - _Requirements: 1.3, 3.3, 3.5_

- [ ] 4. Implement modal interaction handlers
  - [ ] 4.1 Add module selection handler
    - Wire onClick to call onSelectModule with module.id
    - Ensure modal closes after selection
    - _Requirements: 2.1, 2.2_
  
  - [ ] 4.2 Add backdrop click-to-close
    - Implement handleBackdropClick function
    - Check if click target is backdrop (e.target === e.currentTarget)
    - Call onClose when backdrop is clicked
    - _Requirements: 1.5_
  
  - [ ] 4.3 Add close button handler
    - Wire close button onClick to onClose callback
    - _Requirements: 1.5_

- [ ] 5. Implement keyboard navigation and accessibility
  - [ ] 5.1 Add auto-focus on modal open
    - Create ref for first module button
    - Use useEffect to focus first module when isOpen becomes true
    - _Requirements: 4.1_
  
  - [ ] 5.2 Implement Escape key handler
    - Add keydown event listener in useEffect
    - Call onClose when Escape key is pressed
    - Clean up event listener on unmount
    - _Requirements: 4.2_
  
  - [ ] 5.3 Implement arrow key navigation
    - Query all module buttons with data-module-button attribute
    - Handle ArrowDown to focus next module
    - Handle ArrowUp to focus previous module
    - Prevent default scroll behavior
    - _Requirements: 4.4_
  
  - [ ] 5.4 Add ARIA attributes for accessibility
    - Add role="dialog" and aria-modal="true" to modal container
    - Add aria-labelledby pointing to title element
    - Add aria-label to each module button with completion status
    - Add aria-label to close button
    - _Requirements: 4.5_
  
  - [ ]* 5.5 Implement focus trap
    - Query all focusable elements within modal
    - Handle Tab key to cycle forward through elements
    - Handle Shift+Tab to cycle backward
    - Prevent focus from leaving modal
    - _Requirements: 4.5_

- [ ] 6. Integrate ModuleSelector with Expand.jsx
  - [ ] 6.1 Add state management for modal visibility
    - Import useState from React
    - Add showModuleSelector state variable initialized to false
    - _Requirements: 6.1_
  
  - [ ] 6.2 Modify view mode toggle button logic
    - Update onClick handler to check current viewMode
    - If viewMode is 'focused', set viewMode to 'galaxy' (direct transition)
    - If viewMode is 'galaxy', set showModuleSelector to true (show modal)
    - _Requirements: 1.1, 5.4_
  
  - [ ] 6.3 Create module selection handler
    - Implement handleModuleSelection function
    - Update activeModuleId state with selected module ID
    - Set viewMode to 'focused'
    - Set showModuleSelector to false
    - _Requirements: 2.3, 2.4, 6.4_
  
  - [ ] 6.4 Create modal close handler
    - Implement handleCloseModuleSelector function
    - Set showModuleSelector to false
    - Keep viewMode as 'galaxy'
    - _Requirements: 6.3_
  
  - [ ] 6.5 Render ModuleSelector component
    - Import ModuleSelector component
    - Add ModuleSelector JSX before closing div of main component
    - Pass all required props (isOpen, onClose, modules, completedModuleIds, onSelectModule, theme)
    - _Requirements: 1.1, 1.2, 1.3_

- [ ] 7. Disable graph interactions when modal is open
  - Update ForceGraph2D props to conditionally disable interactions
  - Set onNodeClick to null when showModuleSelector is true
  - Set onBackgroundClick to null when showModuleSelector is true
  - Add enableNodeDrag prop set to !showModuleSelector
  - Add enableZoomInteraction prop set to !showModuleSelector
  - Add enablePanInteraction prop set to !showModuleSelector
  - _Requirements: 6.5_

- [ ] 8. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 9. Add loading and error state handling
  - [ ] 9.1 Add loading state to Expand.jsx
    - Add loadingModules state variable
    - Set to true before fetch, false after fetch completes
    - _Requirements: 7.1, 7.4_
  
  - [ ] 9.2 Add error state to Expand.jsx
    - Add loadingError state variable
    - Set error message on fetch failure
    - Clear error on successful fetch
    - _Requirements: 7.2_
  
  - [ ] 9.3 Implement loading state in ModuleSelector
    - Check if modules.length === 0 and no error
    - Display loading spinner with "Loading modules..." text
    - _Requirements: 7.1_
  
  - [ ] 9.4 Implement error state in ModuleSelector
    - Check if loadingError exists
    - Display error message with retry option
    - _Requirements: 7.2_
  
  - [ ] 9.5 Add module validation in selection handler
    - Check if selected module exists in dynamicModules array
    - Fallback to first module if invalid
    - Log error for debugging
    - _Requirements: 7.3_

- [ ]* 10. Add unit tests for ModuleSelector component
  - [ ]* 10.1 Write rendering tests
    - Test component renders when isOpen is true
    - Test component does not render when isOpen is false
    - Test all modules from props are displayed
    - Test empty state message displays when modules array is empty
    - _Requirements: 1.1, 1.2, 7.5_
  
  - [ ]* 10.2 Write interaction tests
    - Test onSelectModule is called with correct module ID on click
    - Test onClose is called when close button is clicked
    - Test onClose is called when backdrop is clicked
    - Test onClose is called when Escape key is pressed
    - Test modal content click does not close modal
    - _Requirements: 1.5, 2.1, 2.2, 4.2_
  
  - [ ]* 10.3 Write visual indicator tests
    - Test checkmark displays for completed modules
    - Test correct color styling based on module.color
    - Test "COMPLETED" badge shows for completed modules
    - Test theme-based styling is applied correctly
    - _Requirements: 3.4, 3.5_
  
  - [ ]* 10.4 Write keyboard navigation tests
    - Test first module is auto-focused on modal open
    - Test ArrowDown moves focus to next module
    - Test ArrowUp moves focus to previous module
    - Test Enter key calls onSelectModule
    - Test Tab key cycles through focusable elements
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [ ]* 11. Add integration tests for Expand.jsx
  - [ ]* 11.1 Write state management tests
    - Test showModuleSelector is false by default
    - Test clicking "Focus View" from Galaxy View sets showModuleSelector to true
    - Test clicking "Enter Galaxy Mode" does not show modal
    - Test selecting module updates activeModuleId and viewMode
    - Test closing modal keeps viewMode as 'galaxy'
    - _Requirements: 6.1, 6.2, 6.3, 6.4_
  
  - [ ]* 11.2 Write direct navigation tests
    - Test URL with module parameter bypasses modal
    - Test dashboard link navigation bypasses modal
    - Test sidebar navigation bypasses modal
    - Test invalid module ID falls back to first module
    - _Requirements: 5.1, 5.2, 5.3, 5.4_
  
  - [ ]* 11.3 Write graph interaction tests
    - Test graph interactions disabled when modal is open
    - Test graph interactions enabled when modal is closed
    - Test node clicks do not trigger when modal is open
    - Test zoom and pan disabled when modal is open
    - _Requirements: 6.5_

- [ ] 12. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- The implementation uses React with JSX and integrates with existing Expand.jsx component
- All styling uses Tailwind CSS classes consistent with the existing codebase
- Lucide-react icons are used for visual elements (X, CheckCircle2, Circle, AlertCircle)
