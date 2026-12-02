import type { DrawingDefinition } from './drawing/DrawingStore.tsx'
import type { Coordinates, PositiveAxis } from './drawing/isometric/foreground/IsometricStructure.tsx'
import { Quaternion } from 'quaternion'
import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

/** Kinds of highlighting available. */
export type HighlightKind = 'cuboid' | 'face'
/**
 * Coordinates with the cuboid index so that receivers know where is the cube and which cuboid.
 * The receivers can decide whether to act on the individual cube or the entire cuboid.
 */
export type CubeLocation = {
  /** Index of the value in the cuboid values array. */
  cuboidIndex: number
} & Coordinates
/**
 * Location of the cube and an axis that specifies the face.
 * Can only specify faces that are facing towards the user.
 */
export type VisibleCubeFaceLocation = {
  /** Location of the cube. */
  cubeLocation: CubeLocation
  /** Facing axis. */
  axis: PositiveAxis
}

/** Global states to be shared within the application. */
type Store = {
  /** Whether the device supports hovering properly. */
  supportsHover: boolean
  /**
   * Sets whether the device supports hovering properly.
   * @param supportsHover - The new value.
   */
  setSupportsHover: (supportsHover: boolean) => void
}

/**
 * Creates a default isometric drawing definition, which consists of the default cube.
 * @returns The default isometric drawing definition.
 */
export function defaultDrawingDefinition(): DrawingDefinition {
  const DEFAULT_CUBOID_VALUES = [{ x: 0, y: 0, z: 0, dx: 1, dy: 1, dz: 1 }]
  const DEFAULT_ROTATION = new Quaternion()

  return {
    name: 'Untitled Drawing',
    cuboidValues: DEFAULT_CUBOID_VALUES,
    rotation: DEFAULT_ROTATION
  }
}

/**
 * Checks if the given attributes match the current highlighting.
 * @param highlightKind - Current highlight kind which determines what attributes to check.
 * @param highlightedTarget - Current highlighted target that is stored.
 * @param cubeLocation - Cuboid index is checked if kind is `cuboid`, coordinates are checked otherwise.
 * @param axis - Additional axis check for face highlighting if non-null.
 * @returns Highlight kind if the given attributes match the current highlighting, null otherwise.
 */
export function isCubeFaceHighlighted(
  highlightKind: HighlightKind,
  highlightedTarget: VisibleCubeFaceLocation|null,
  cubeLocation: CubeLocation,
  axis: PositiveAxis|null
): HighlightKind|null {
  if (highlightedTarget === null) return null

  if (highlightKind === 'cuboid') {
    if (cubeLocation.cuboidIndex === highlightedTarget.cubeLocation.cuboidIndex) return 'cuboid'
    return null
  }

  const faceHighlighted = cubeLocation.x === highlightedTarget.cubeLocation.x &&
      cubeLocation.y === highlightedTarget.cubeLocation.y &&
      cubeLocation.z === highlightedTarget.cubeLocation.z &&
      (axis === null || axis === highlightedTarget.axis)

  if (faceHighlighted) return 'face'
  return null
}

/** Uses storage for global states to be shared within the application. */
export const useStore = create<Store>()(immer((set) => ({
  supportsHover: true,

  setSupportsHover: (supportsHover: boolean) => {
    set((state) => {
      state.supportsHover = supportsHover
    })
  }
})))