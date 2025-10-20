# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

This is a modern TypeScript implementation of a territory expansion simulation game ("侵略ゲーム"). The game simulates competing factions (representing Japanese prefectures) randomly expanding their territories in a cellular automaton-style simulation. The project includes both a game viewer and a stage editor.

## Commands

### Development
```bash
npm run dev      # Start Vite dev server (http://localhost:5173)
```

### Build
```bash
npm run build    # TypeScript compilation + production build
npm run preview  # Preview production build locally
```

## Architecture

### Multi-Page Application Structure

The application consists of two separate entry points:
- **index.html** → Game viewer (src/main.ts)
- **editor.html** → Stage editor (src/editor/editorMain.ts)

Both are configured in vite.config.ts as separate input files.

### Core Game Architecture

The game follows a clean separation of concerns with four main subsystems:

**1. State Management (src/core/GameState.ts)**
- `GameStateManager` - Central state container for all game data
- Manages territories, current/previous map states, turn counter, game speed
- Uses immutable state patterns (returns copies via getState())
- Handles initialization from stage data

**2. Game Logic (src/core/GameEngine.ts)**
- `GameEngine` - Controls game loop using requestAnimationFrame
- Orchestrates updates between state manager and battle processor
- Uses callback pattern to notify renderer of changes
- Handles game termination when only one faction remains

**3. Battle Processing (src/core/processBattle.ts)**
- `processBattleCore()` - Pure function for turn-by-turn simulation
- Each cell compares random strength values with 4-directional neighbors
- Strongest neighbor conquers the cell
- Cells with territoryId=0 are treated as walls (immutable)

**4. Rendering (src/renderer/CanvasRenderer.ts)**
- `CanvasRenderer` - Canvas 2D-based visualization
- Renders entire map or selective cell updates
- Cell size configurable (default 5px)

### Stage System (src/core/config.ts)

Stage data structure (src/types/game.ts):
```typescript
interface Stage {
  stageName?: string;
  width: number;          // Map width in cells
  height: number;         // Map height in cells
  groupsNum: number;      // Number of factions (including wall=0)
  colors: string[];       // Hex color for each faction
  groupNames: string[];   // Display name for each faction
  initialMap: number[];   // 1D array (width*height) of territory IDs
}
```

Built-in stages are in src/stages/:
- kanto128x128.ts - Kanto region prefectures
- nippon128x128.ts - All Japan prefectures

Custom stages can be imported from JSON or created via the editor. They are persisted in localStorage via src/utils/storageManager.ts.

### UI Components

**Game UI (src/ui/)**
- `ControlPanel` - Start/stop, speed control, stage selection, JSON import
- `StatsDisplay` - Real-time territory statistics display

**Editor (src/editor/)**
- `EditorCanvas` - Dual-canvas system (drawing layer + background layer)
- `EditorToolbox` - Tool selection, color palette, faction naming
- Supports background image import for tracing
- Export as JSON or save directly to localStorage

### Data Flow

```
User Action → ControlPanel
    ↓
GameEngine.start() → requestAnimationFrame loop
    ↓
GameStateManager.copyCurrentToPrevious()
    ↓
processBattleCore(previousMap) → returns newMap
    ↓
GameStateManager.updateMap() for changed cells
    ↓
Callback → CanvasRenderer.renderAll()
    ↓
StatsDisplay.update()
```

## Key Implementation Details

### Battle Algorithm
- Each turn, every non-wall cell compares its random strength with its 4 neighbors
- The strongest neighbor (or self) wins the cell
- Strength values are regenerated each turn for randomness
- Walls (territoryId=0) cannot be conquered

### State Immutability
- GameStateManager.getState() returns a shallow copy to prevent external mutations
- Maps are copied before processing: `previousMap = [...currentMap]`

### Performance Considerations
- Stats updates can be toggled off during gameplay to reduce overhead
- Canvas renders only changed cells when possible (though renderAll() is currently used)
- Game loop uses elapsed time checking to maintain consistent speed

### Storage Strategy
- Built-in stages are bundled in code
- Custom stages stored in localStorage under key "customStages"
- Each custom stage includes full Stage interface data
- StorageManager handles serialization/deserialization

## Development Notes

### Adding New Stages
1. Create new file in src/stages/ following existing pattern
2. Export as `Stage` type
3. Add to builtinStages array in src/core/config.ts

### Modifying Battle Logic
- Edit src/core/processBattle.ts
- Function must be pure (no side effects)
- Input: previousMap, width, height
- Output: new map array

### Extending UI
- UI components use vanilla TypeScript (no framework)
- All DOM elements are referenced by ID
- Components use callback pattern for event handling
