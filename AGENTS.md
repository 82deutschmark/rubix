# AGENTS.md

This file provides guidance to AI coding assistants (e.g., Claude Code, GitHub Copilot, Cursor, etc.) when working with code in this repository.

## Project Overview

This is a 3D interactive Rubik's Cube web application built with Three.js and TypeScript. The project runs entirely in the browser without a build system - it uses import maps to load Three.js from a CDN and relies on the browser's native TypeScript support.

## Running the Application

Since this is a browser-based application with no build step:

1. **Development Server**: You need to serve the files via HTTP (not file://) for module imports to work:
   ```bash
   # Using Python
   python -m http.server 8000

   # Using Node.js (if http-server is installed)
   npx http-server -p 8000
   ```

2. **Access**: Open `http://localhost:8000` in a browser

3. **No Build Required**: The browser loads TypeScript directly and resolves Three.js via the import map in index.html

## Architecture

### Core Structure

The application follows a clean separation of concerns:

- **main.ts**: Entry point that initializes the Game and sets up UI
- **game.ts**: Main Game class that manages the Three.js scene, camera, renderer, controls, and user interactions
- **entities.ts**: RubiksCube class representing the cube itself with 27 individual cubie meshes
- **utils.ts**: Shared utilities (colors, easing functions, mouse position helpers)
- **libs/persistence.ts**: Persistence layer (currently references a non-existent window.persistentStorage API)

### Key Components

**Game Class (game.ts)**
- Manages the Three.js scene, camera, and renderer
- Handles OrbitControls for camera movement
- Implements raycasting for cube face interaction
- Processes pointer events to determine which slice to rotate based on:
  - The clicked cubie and face normal
  - The drag direction (screen space)
  - Complex projection math to map 2D drag to 3D rotation axis

**RubiksCube Class (entities.ts)**
- Extends THREE.Group to contain 27 cubie meshes
- Each cubie positioned at integer coordinates (-1, 0, 1) on x/y/z axes
- Uses a pivot object for smooth slice rotations
- `rotateSlice(axis, index, direction, duration)`: Animates a 90° rotation of a slice
  - Temporarily reparents cubies to a pivot object
  - Animates rotation with easing
  - Snaps positions/rotations back to integer values to prevent drift

**Interaction System**
- User drags on a cube face → Game calculates which slice and axis to rotate
- The calculation in `handleCubeInteraction()` (game.ts:127-318):
  1. Transforms face normal from local to world space
  2. Finds the two axes parallel to that face
  3. Projects those axes to screen space
  4. Compares with mouse drag direction to determine rotation axis
  5. Uses cross product (Normal × MoveDir) to find rotation axis
  6. Simulates a small rotation to determine correct direction

### Color System

Cube faces follow standard Rubik's cube coloring (utils.ts:4-13):
- Right (R): Red (0xb90000)
- Left (L): Orange (0xff5900)
- Up (U): White (0xffffff)
- Down (D): Yellow (0xffd500)
- Front (F): Green (0x009b48)
- Back (B): Blue (0x0045ad)

### Animation System

- Slice rotations use easeInOutCubic for smooth animations
- Default rotation duration: 300ms
- Scramble uses 100ms per move for faster execution
- `isAnimating` flag prevents concurrent rotations

### Coordinate System

- Cubies positioned at integer coordinates: -1, 0, 1 on each axis
- Positions/rotations snapped to integers after each rotation to prevent floating-point drift
- Slice index determined by cubie position along the rotation axis

## Known Issues

- **persistence.ts**: References `window.persistentStorage` which doesn't exist - this API is not implemented
- **Unused files**: `definitions.original.ts` and `ui.original.ts` appear to be leftover files
- **Rotation direction heuristic**: The calculation in game.ts:281-314 is complex and may need tuning if rotation directions feel reversed

## Three.js Dependencies

The project uses Three.js 0.163 loaded via CDN (see index.html:13-19):
- Main module: `three`
- Addons: OrbitControls from `three/addons/controls/OrbitControls.js`

When modifying Three.js usage, ensure compatibility with version 0.163.
