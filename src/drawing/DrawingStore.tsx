import type { PropsWithChildren } from 'react'
import type { StoreApi } from 'zustand'
import type { CuboidValue } from '../util.ts'
import type { PositiveAxis } from './isometric/foreground/IsometricStructure.tsx'
import type { CubeLocation, HighlightKind, VisibleCubeFaceLocation } from './../Store.tsx'
import { Quaternion } from 'quaternion'
import { useEffect, useRef } from 'react'
import { createStore, useStore } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { useShallow } from 'zustand/react/shallow'
import { DrawingContext } from './DrawingStoreHook.ts' 
import { defaultDrawingDefinition, isCubeFaceHighlighted } from './../Store.tsx'

/** Persistent attributes that defines a drawing. */
export type DrawingDefinition = {
  /** Name of the drawing, no unique constraint since that is enforced by the definition index. */
  name: string
  /** Cuboid values array, holds cuboids of one isometric structure. */
  cuboidValues: Array<CuboidValue>
  /** Quaternion to preserve non-commutative rotations compactly. */
  rotation: Quaternion
}

/** Persistent preference that is specified manually by the user. */
export type DrawingPreference = {
  /**
   * Whether the isometric viewport is cropped to fit the axes and structure tightly.
   * To override the cropping behavior, one of the following can be done:
   *  - Set this as false and set `canHaveUndefinedSize` to true to have the size unset. (used for uncropped export)
   *  - Set `size` parameter fully. (used for main viewport)
   */
  shouldCropIsometricViewport: boolean
  /** Whether the background grid is shown on the isometric drawing. */
  shouldShowIsometricGrid: boolean
  /** Whether the background axis arrows are shown on the isometric drawing. */
  shouldShowAxisArrows: boolean
  /** Whether the foreground structure is shown on the isometric drawing. */
  shouldShowIsometricStructure: boolean
  /** Whether the numbers are shown on the coded plan. */
  shouldShowCodedPlanNumbers: boolean
}

/**
 * Store that manages states belonging to a structure.
 * If components share the same store, then they refer to the same structure.
 * Defining attributes for drawings are in `DrawingDefinition`.
 * Persistent preference attributes that are stored as a part of preset are in `DrawingPreference`.
 */
export type DrawingStore = DrawingDefinition & DrawingPreference & {
  /** Sets the name of the drawing. */
  setName: (name: string) => void

  /** Whether to generate interactive faces. */
  isInteractive: boolean

  /**
   * Set whether the isometric viewport is cropped to fit the axes and structure tightly.
   * @param shouldCropIsometricViewport - The new value.
   */
  setShouldCropIsometricViewport: (shouldCropIsometricViewport: boolean) => void
  /**
   * Sets whether the background grid is shown on the isometric drawing.
   * @param shouldShowIsometricGrid - The new value.
   */
  setshouldShowIsometricGrid: (shouldShowIsometricGrid: boolean) => void
  /**
   * Sets whether the background axis arrows are shown on the isometric drawing.
   * @param shouldShowAxisArrows - The new value.
   */
  setShouldShowAxisArrows: (shouldShowAxisArrows: boolean) => void
  /**
   * Sets whether the foreground structure is shown on the isometric drawing.
   * @param shouldShowIsometricStructure - The new value.
   */
  setshouldShowIsometricStructure: (shouldShowIsometricStructure: boolean) => void
  /**
   * Sets whether the numbers are shown on the coded plan.
   * @param shouldShowCodedPlanNumbers - The new value.
   */
  setShouldShowCodedPlanNumbers: (shouldShowCodedPlanNumbers: boolean) => void
  
  /**
   * Detail required for every highlight kinds to allow switching between them,
   * null for no current highlight.
   */
  highlightedTarget: VisibleCubeFaceLocation|null
  /**
   * Request highlight for a face, highlight kind determines the final highlight area.
   * @param cubeLocation - The cube location.
   * @param axis - Positive axis which the face is facing towards.
   */
  highlightCubeFace: (cubeLocation: CubeLocation, axis: PositiveAxis) => void
  /**
   * Unhighlights if the `isCubeFaceHighlighted` function determines
   * that the given attributes match the current highlighting.
   * This is to prevent stale request if the highlight changes before the request is received.
   * @param highlightKind - Only unhighlights if the specified highlight kind is in effect.
   * @param cubeLocation - The cube location, used for attributes matching.
   */
  unhighlightCubeFace: (highlightKind: HighlightKind, cubeLocation: CubeLocation) => void

  /**
   * Sets all cuboid values wholesale, use this in provider and prefer other functions in other components.
   * @param cuboidValues - The new values to take.
   */
  setCuboidValues: (cuboidValues: Array<CuboidValue>) => void
  /**
   * Creates a new cuboid value at the end of the cuboid values array.
   * @param cuboidValue - A specific value to initialize with, default is a unit cube at origin.
   */
  newCuboidValue: (cuboidValue?: CuboidValue) => void
  /**
   * Sets the cuboid value at the given index to the given value.
   * @param index - Index of the value in the cuboid values array.
   * @param cuboidValue - The new value.
   */
  setCuboidValue: (index: number, cuboidValue: CuboidValue) => void

  /**
   * Deletes a cuboid value at the given index.
   * @param index - Index of the value in the cuboid values array.
   */
  deleteCuboidValue: (index: number) => void

  /**
   * Sets the rotation directly, use this in provider and prefer other functions in other components.
   * @param rotation - The new values to take.
   */
  setRotation: (rotation: Quaternion) => void
  /** Resets the rotation such that the rendering coordinates matches the ones denoted in the cuboid values. */
  resetRotation: () => void

  /** Rotates 90 degrees clockwise around x-axis (positive x), origin perspective. */
  rotateXClockwise: () => void
  /** Rotates 90 degrees anticlockwise around x-axis (negative x), origin perspective. */
  rotateXAnticlockwise: () => void

  /** Rotates 90 degrees clockwise around y-axis (positive y), origin perspective. */
  rotateYClockwise: () => void
  /** Rotates 90 degrees anticlockwise around y-axis (negative y), origin perspective. */
  rotateYAnticlockwise: () => void

  /** Rotates 90 degrees clockwise around z-axis (positive z), origin perspective. */
  rotateZClockwise: () => void
  /** Rotates 90 degrees anticlockwise around z-axis (negative z), origin perspective. */
  rotateZAnticlockwise: () => void
}

/**
 * Persistent preference that is specified manually by the user and a interactive flag.
 * The interactive flag resides here as it is set by the application, not the user.
 */
export type InitialPreference = Partial<DrawingPreference> & {
  /** Whether new cubes can be placed on the isometric drawing. */
  isInteractive?: boolean
}
/**
 * All attributes that are used to populate the store initially.
 * Consists of all store attributes that are not ephemeral interation states.
 * All attributes are optional.
 */
export type InitialDefinition = Partial<DrawingDefinition> & InitialPreference

/**
 * Creates a new instance of the drawing store, overriding the defaults if needed.
 * @param initialPreference - Preference to be populated initially.
 * @returns The created drawing store.
 */
const createDrawingStore = (initialPreference: InitialPreference) => createStore<DrawingStore>()(immer((set, get) => ({ ...{
  name: 'Untitled Drawing',

  setName: (name: string) => {
    set((state) => {
      state.name = name
    })
  },

  isInteractive: true,

  shouldCropIsometricViewport: true,

  setShouldCropIsometricViewport: (shouldCropIsometricViewport: boolean) => {
    set((state) => {
      state.shouldCropIsometricViewport = shouldCropIsometricViewport
    })
  },

  shouldShowIsometricGrid: true,

  setshouldShowIsometricGrid: (shouldShowIsometricGrid: boolean) => {
    set((state) => {
      state.shouldShowIsometricGrid = shouldShowIsometricGrid
    })
  },

  shouldShowAxisArrows: true,

  setShouldShowAxisArrows: (shouldShowAxisArrows: boolean) => {
    set((state) => {
      state.shouldShowAxisArrows = shouldShowAxisArrows
    })
  },

  shouldShowIsometricStructure: true,

  setshouldShowIsometricStructure: (shouldShowIsometricStructure: boolean) => {
    set((state) => {
      state.shouldShowIsometricStructure = shouldShowIsometricStructure
    })
  },

  shouldShowCodedPlanNumbers: true,

  setShouldShowCodedPlanNumbers: (shouldShowCodedPlanNumbers: boolean) => {
    set((state) => {
      state.shouldShowCodedPlanNumbers = shouldShowCodedPlanNumbers
    })
  },

  highlightedTarget: null,

  highlightCubeFace: (cubeLocation: CubeLocation, axis: PositiveAxis) => {
    set((state) => {
      state.highlightedTarget = { cubeLocation, axis }
    })
  },

  unhighlightCubeFace: (highlightKind: HighlightKind, cubeLocation: CubeLocation) => {
    if (isCubeFaceHighlighted(highlightKind, get().highlightedTarget, cubeLocation, null) !== null) {
      set((state) => { state.highlightedTarget = null })
    }
  },

  cuboidValues: [
    { x: 0, y: 0, z: 0, dx: 1, dy: 1, dz: 1 }
  ],

  setCuboidValues: (cuboidValues: Array<CuboidValue>) => {
    set((state) => {
      state.cuboidValues = cuboidValues
    })
  },

  newCuboidValue: (cuboidValue: CuboidValue = { x: 0, y: 0, z: 0, dx: 1, dy: 1, dz: 1 }) => {
    set((state) => {
      state.cuboidValues.push(cuboidValue)
    })
  },

  setCuboidValue: (index: number, cuboidValue: CuboidValue) => {
    set((state) => {
      state.cuboidValues[index] = cuboidValue
    })
  },

  deleteCuboidValue: (index: number) => {
    set((state) => {
      state.cuboidValues.splice(index, 1)
    })
  },

  rotation: new Quaternion(),

  setRotation: (rotation: Quaternion) => {
    set((state) => {
      state.rotation = rotation
    })
  },

  resetRotation: () => {
    set((state) => {
      state.rotation = new Quaternion()
    })
  },

  rotateXClockwise: () => {
    set((state) => {
      state.rotation = Quaternion.fromAxisAngle([1, 0, 0], Math.PI / 2).mul(state.rotation)
    })
  },

  rotateXAnticlockwise: () => {
    set((state) => {
      state.rotation = Quaternion.fromAxisAngle([1, 0, 0], -Math.PI / 2).mul(state.rotation)
    })
  },

  rotateYClockwise: () => {
    set((state) => {
      state.rotation = Quaternion.fromAxisAngle([0, 1, 0], Math.PI / 2).mul(state.rotation)
    })
  },

  rotateYAnticlockwise: () => {
    set((state) => {
      state.rotation = Quaternion.fromAxisAngle([0, 1, 0], -Math.PI / 2).mul(state.rotation)
    })
  },

  rotateZClockwise: () => {
    set((state) => {
      state.rotation = Quaternion.fromAxisAngle([0, 0, 1], Math.PI / 2).mul(state.rotation)
    })
  },

  rotateZAnticlockwise: () => {
    set((state) => {
      state.rotation = Quaternion.fromAxisAngle([0, 0, 1], -Math.PI / 2).mul(state.rotation)
    })
  }
}, ...initialPreference })))

/**
 * Provider that injects context value (the drawing store) for children that are using the drawing store.
 * It is an error to use components that relies on the drawing store without a provider parent.
 * Default attribute values will be used for missing attributes in the given definition.
 * If no definition is given, all attributes will be set to the default values.
 */
export function DrawingProvider({ initialDefinition, children }: PropsWithChildren<{ initialDefinition?: InitialDefinition }>) {
  const storeRef = useRef<StoreApi<DrawingStore>|null>(null)

  const { name, cuboidValues, rotation, ...rest } = { ...defaultDrawingDefinition(), ...initialDefinition }

  // preference is not externally changeable after the first value
  // set it in the effect below if changing preference dynamically is required
  if (storeRef.current === null) storeRef.current = createDrawingStore(rest)

  const [
    setName,
    setCuboidValues,
    setRotation
  ] = useStore(storeRef.current, useShallow((state) => [
    state.setName,
    state.setCuboidValues,
    state.setRotation
  ]))

  // detects external change to the definition and synchronize the store with it
  useEffect(() => {
    if (initialDefinition !== undefined) {
      setName(name)

      setCuboidValues(cuboidValues)
      // rotation for a provider is separate from the initial definition, clone it
      setRotation(rotation.clone())
    }
  }, [cuboidValues, initialDefinition, name, rotation, setCuboidValues, setName, setRotation])

  return (
    <DrawingContext.Provider value={storeRef.current}>
      {children}
    </DrawingContext.Provider>
  )
}