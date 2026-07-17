# Bugfix Requirements Document

## Introduction

This bugfix addresses a critical violation of the "One Graph per Semester" rule in EduGraph. Currently, when a faculty member gains access to a subject that already has a knowledge graph created by another faculty member, the system incorrectly displays the graph creation interface instead of the workspace view showing the existing graph. This allows potential duplicate graph creation and violates the fundamental constraint that only one graph should exist per subject per semester.

The bug undermines the system's core design principle and creates inconsistent experiences across faculty members accessing the same subject.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN a faculty member selects a subject that already has an existing graph created by another faculty member THEN the system displays the graph creation interface with editable module input fields

1.2 WHEN a faculty member with access to a subject checks the graph status on component mount THEN the system may show a "checking status" state that resolves to the creation interface even when a graph exists

1.3 WHEN multiple faculty members have approved access to the same subject THEN each faculty member sees different interfaces (creator vs workspace) based on who created the graph rather than whether a graph exists

1.4 WHEN the graph status check completes and finds an existing graph THEN the frontend state variables (`success`, `isLocked`, `graphEdges`) may not be properly synchronized, causing the creation interface to persist

### Expected Behavior (Correct)

2.1 WHEN a faculty member selects a subject that already has an existing graph THEN the system SHALL display the workspace view showing the existing graph summary, module structure, and "Open Visualizer" button

2.2 WHEN a faculty member with access to a subject loads the SyllabusUploader component THEN the system SHALL check for graph existence by subjectId and display the appropriate interface (workspace if exists, creator if not) regardless of which faculty member created the graph

2.3 WHEN multiple faculty members have approved access to the same subject THEN all faculty members SHALL see the same interface state (workspace view if graph exists, creation interface if no graph exists)

2.4 WHEN the graph status check API call returns `exists: true` THEN the frontend SHALL immediately set `success: true`, populate `graphEdges`, and render the workspace view with the existing graph data

2.5 WHEN a graph exists for a subject THEN the system SHALL prevent any faculty member from accessing the graph creation interface or generating a new graph

### Unchanged Behavior (Regression Prevention)

3.1 WHEN a faculty member selects a subject that has no existing graph THEN the system SHALL CONTINUE TO display the graph creation interface with editable module input fields

3.2 WHEN a faculty member successfully generates a new graph for a subject with no existing graph THEN the system SHALL CONTINUE TO transition from creation interface to workspace view

3.3 WHEN a faculty member locks an existing graph THEN the system SHALL CONTINUE TO update the `isLocked` state and display the locked status banner

3.4 WHEN a faculty member switches between different subjects in the dropdown THEN the system SHALL CONTINUE TO fetch and display the correct graph status for each selected subject

3.5 WHEN the graph status API returns an error or the subject has no graph THEN the system SHALL CONTINUE TO display the creation interface as the default state

3.6 WHEN a faculty member views an existing graph in workspace mode THEN the system SHALL CONTINUE TO display the prerequisite edge explanations, module structure, and "Open Visualizer" button

## Bug Condition Analysis

### Bug Condition Function

```pascal
FUNCTION isBugCondition(X)
  INPUT: X of type GraphStatusCheckInput
    WHERE X = {
      subjectId: string,
      facultyId: string,
      apiResponse: {
        exists: boolean,
        isLocked: boolean,
        generatedGraphJSON: array
      },
      frontendState: {
        success: boolean,
        isLocked: boolean,
        graphEdges: array
      }
    }
  OUTPUT: boolean
  
  // Bug occurs when graph exists but frontend shows creation interface
  RETURN (X.apiResponse.exists = true) AND 
         (X.apiResponse.generatedGraphJSON.length > 0) AND
         (X.frontendState.success = false)
END FUNCTION
```

### Property Specification: Fix Checking

```pascal
// Property: Correct Interface Display Based on Graph Existence
FOR ALL X WHERE isBugCondition(X) DO
  result ← checkGraphStatus'(X.subjectId)
  
  ASSERT result.frontendState.success = true
  ASSERT result.frontendState.graphEdges.length > 0
  ASSERT result.displayedInterface = "workspace"
  ASSERT result.displayedInterface ≠ "creation"
END FOR
```

### Property Specification: Preservation Checking

```pascal
// Property: Preserve Existing Behavior for Non-Buggy Cases
FOR ALL X WHERE NOT isBugCondition(X) DO
  ASSERT checkGraphStatus(X) = checkGraphStatus'(X)
END FOR

// Specifically:
// Case 1: No graph exists
FOR ALL X WHERE (X.apiResponse.exists = false) DO
  ASSERT checkGraphStatus'(X).displayedInterface = "creation"
END FOR

// Case 2: Graph exists and frontend state is already correct
FOR ALL X WHERE (X.apiResponse.exists = true) AND (X.frontendState.success = true) DO
  ASSERT checkGraphStatus'(X).displayedInterface = "workspace"
END FOR
```

### Key Definitions

- **F**: The original (unfixed) `SyllabusUploader.jsx` component and `graph-status` API endpoint
- **F'**: The fixed component and API endpoint that correctly synchronizes graph existence with UI state
- **C(X)**: Graph exists in database but frontend displays creation interface
- **P(result)**: Frontend displays workspace view when graph exists
- **¬C(X)**: Either no graph exists (shows creation correctly) or graph exists and workspace is shown correctly
