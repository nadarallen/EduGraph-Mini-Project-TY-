# Requirements Document

## Introduction

This document specifies requirements for adding a module selection interface to the EduGraph knowledge graph visualizer. Currently, when users switch from Galaxy View to Focus View, the system defaults to showing a specific module without allowing the user to choose which module to focus on. This feature will introduce a module selector that appears when transitioning to Focus View, enabling users to explicitly select which module they want to examine in detail.

## Glossary

- **Galaxy_View**: The visualization mode that displays all modules and their prerequisites in a connected graph
- **Focus_View**: The visualization mode that displays a single module with its prerequisites in detail
- **Module**: A main learning topic in the knowledge graph (e.g., "Module 3: Linked Lists")
- **Module_Selector**: The UI component that allows users to choose which module to focus on
- **View_Mode_Button**: The button in the header that toggles between Galaxy View and Focus View
- **Expand_Component**: The React component (Expand.jsx) that renders the graph visualization

## Requirements

### Requirement 1: Module Selector Display

**User Story:** As a student, I want to see a list of available modules when I click "Focus View", so that I can choose which specific module to study in detail.

#### Acceptance Criteria

1. WHEN the user clicks the View_Mode_Button while in Galaxy_View, THE Module_Selector SHALL display before transitioning to Focus_View
2. THE Module_Selector SHALL display all available modules fetched from the backend API
3. THE Module_Selector SHALL show each module's title in the selection interface
4. THE Module_Selector SHALL use a modal overlay design that appears centered on the screen
5. THE Module_Selector SHALL include a close/cancel option that returns the user to Galaxy_View without changing modes

### Requirement 2: Module Selection Interaction

**User Story:** As a student, I want to click on a module in the selector, so that the graph immediately focuses on my chosen module.

#### Acceptance Criteria

1. WHEN the user clicks a module in the Module_Selector, THE Expand_Component SHALL transition to Focus_View showing the selected module
2. WHEN the user clicks a module in the Module_Selector, THE Module_Selector SHALL close automatically
3. WHEN the user selects a module, THE Expand_Component SHALL update the activeModuleId state to the selected module's ID
4. WHEN the user selects a module, THE Expand_Component SHALL update the URL query parameter to reflect the selected module
5. THE Module_Selector SHALL provide visual feedback on hover for each module option

### Requirement 3: Module Selector Visual Design

**User Story:** As a student, I want the module selector to be visually clear and consistent with the application's design, so that I can easily understand and use it.

#### Acceptance Criteria

1. THE Module_Selector SHALL use a semi-transparent backdrop that dims the graph behind it
2. THE Module_Selector SHALL display modules in a vertical list format with clear spacing
3. THE Module_Selector SHALL apply theme-appropriate colors (dark mode and light mode support)
4. THE Module_Selector SHALL use the same color palette as the graph nodes to visually associate each module with its graph representation
5. WHEN a module is completed, THE Module_Selector SHALL display a visual indicator (such as a checkmark or green highlight) next to that module
6. THE Module_Selector SHALL include a header with the text "Select a Module to Focus On" or similar instructional text

### Requirement 4: Keyboard and Accessibility Support

**User Story:** As a student using keyboard navigation, I want to select modules and close the selector using keyboard controls, so that I can navigate efficiently without a mouse.

#### Acceptance Criteria

1. WHEN the Module_Selector is open, THE Expand_Component SHALL focus the first module option automatically
2. WHEN the user presses the Escape key while the Module_Selector is open, THE Module_Selector SHALL close and return to Galaxy_View
3. WHEN the user presses the Enter key on a focused module option, THE Expand_Component SHALL select that module and transition to Focus_View
4. THE Module_Selector SHALL support arrow key navigation to move between module options
5. THE Module_Selector SHALL include appropriate ARIA labels for screen reader accessibility

### Requirement 5: Direct Focus View Access Preservation

**User Story:** As a student accessing a specific module via URL or navigation, I want to go directly to Focus View without seeing the selector, so that I can quickly access bookmarked or linked modules.

#### Acceptance Criteria

1. WHEN the user navigates to the Expand_Component with a module query parameter in the URL, THE Expand_Component SHALL display Focus_View for that module without showing the Module_Selector
2. WHEN the user clicks a module from the navigation bar in Focus_View, THE Expand_Component SHALL switch to that module without showing the Module_Selector
3. WHEN the user clicks a module card from the Dashboard, THE Expand_Component SHALL display Focus_View for that module without showing the Module_Selector
4. THE Module_Selector SHALL only appear when explicitly triggered by clicking the View_Mode_Button from Galaxy_View

### Requirement 6: Module Selector State Management

**User Story:** As a developer, I want the module selector state to be properly managed, so that the component behaves predictably and maintains consistency with the application state.

#### Acceptance Criteria

1. THE Expand_Component SHALL maintain a boolean state variable to control Module_Selector visibility
2. WHEN the Module_Selector opens, THE Expand_Component SHALL preserve the current viewMode state until a module is selected
3. WHEN the user cancels the Module_Selector, THE Expand_Component SHALL remain in Galaxy_View
4. WHEN the user selects a module, THE Expand_Component SHALL update both the viewMode state to "focused" and the activeModuleId state to the selected module
5. THE Expand_Component SHALL prevent graph interactions (node clicks, panning, zooming) while the Module_Selector is open

### Requirement 7: Loading and Error States

**User Story:** As a student, I want to see appropriate feedback if modules are loading or if an error occurs, so that I understand the system status.

#### Acceptance Criteria

1. WHEN the Module_Selector is opened and modules are still loading from the API, THE Module_Selector SHALL display a loading indicator
2. IF the module data fetch fails, THEN THE Module_Selector SHALL display an error message with an option to retry or cancel
3. WHEN modules are successfully loaded, THE Module_Selector SHALL display the complete list of modules sorted alphabetically by title
4. THE Module_Selector SHALL disable module selection interactions until the module data is fully loaded
5. IF no modules are available, THEN THE Module_Selector SHALL display a message indicating no modules are available and provide a close option
