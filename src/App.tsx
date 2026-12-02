import type { HighlightKind } from './Store.tsx'
import { useCallback, useEffect, useState } from 'react'
import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch'
import { CodedPlan } from './drawing/auxiliary/CodedPlan.tsx'
import { DrawingProvider } from './drawing/DrawingStore.tsx'
import { IsometricViewport } from './drawing/isometric/IsometricViewport.tsx'
import { IsometricViewport3D } from './drawing/3d/IsometricViewport3D.tsx'
import { ResetConfirmDialog } from './dialog/ResetConfirmDialog.tsx'
import { RotationButtons } from './drawing/control/RotationButtons.tsx'
import { defaultDrawingDefinition, useStore } from './Store.tsx'
import { useShallow } from 'zustand/react/shallow'

function App() {
  const [setSupportsHover] = useStore(useShallow((state) => [
    state.setSupportsHover
  ]))
  const [highlightKind, setHighlightKind] = useState<HighlightKind>('face')
  /** Whether the isometric drawing card has swapped with the 3D object card. */
  const [isDrawingFocused, setIsDrawingFocused] = useState(false)

  const keyDownCallback = useCallback((event: KeyboardEvent) => {
    if (event.repeat || (event.key !== 'd' && event.code !== 'Delete')) return
    setHighlightKind('cuboid')
  }, [setHighlightKind])
  const keyUpCallback = useCallback((event: KeyboardEvent) => {
    if (event.repeat || (event.key !== 'd' && event.code !== 'Delete')) return
    setHighlightKind('face')
  }, [setHighlightKind])

  useEffect(() => {
    document.addEventListener('keydown', keyDownCallback)
    document.addEventListener('keyup', keyUpCallback)

    const media = window.matchMedia('(hover: hover)')
    setSupportsHover(media.matches)
    const supportsHoverChangedCallback = () => setSupportsHover(media.matches)
    media.addEventListener('change', supportsHoverChangedCallback)

    return () => {
      document.removeEventListener('keydown', keyDownCallback)
      document.removeEventListener('keyup', keyUpCallback)
      media.removeEventListener('change', supportsHoverChangedCallback)
    }
  })

  const [appInitialDefinition, setAppInitialDefinition] = useState(defaultDrawingDefinition())
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false)

  // toggle swap between 3D object and isometric drawing cards
  const toggleFocus = () => setIsDrawingFocused((focused) => !focused)

  return (
    <DrawingProvider initialDefinition={appInitialDefinition}>
      {/* =====================================================
          Top navigation bar (Figma)
      ===================================================== */}
      <header className='app-topbar'>
        <div className='app-topbar__logo'>STEM SPACE</div>
        <nav className='app-topbar__nav'>
          <button className='app-topbar__nav-btn is-active' type='button'>Explore</button>
          <button className='app-topbar__nav-btn' type='button'>Play</button>
        </nav>
      </header>

      {/* =====================================================
          Three view cards (Figma Explore layout)
          `cards--focused` swaps 3D Object and Isometric Drawing.
      ===================================================== */}
      <section className={`cards${isDrawingFocused ? ' cards--focused' : ''}`}>

        {/* ---- Isometric Drawing card (swaps with 3D when focused) ---- */}
        <div className='card card--iso'>
          <button className='card__header' type='button' onClick={toggleFocus} title='Swap with 3D Object'>
            <span className='card__heading'>
              <h2 className='card__title'>Isometric Drawing</h2>
              <span className='card__swap' aria-hidden='true'>⇄</span>
            </span>
          </button>
          <div className='card__body'>
            <div className='toolbar'>
              <button
                className={`toolbar__btn${highlightKind === 'face' ? ' is-active' : ''}`}
                type='button'
                onClick={() => setHighlightKind('face')}
              >
                Pen
              </button>
              <button className='toolbar__btn' type='button' disabled title='Coming soon'>Eraser</button>
              <button className='toolbar__btn' type='button' disabled title='Coming soon'>Undo</button>
              <button
                className={`toolbar__btn${highlightKind === 'cuboid' ? ' is-active' : ''}`}
                type='button'
                onClick={() => setHighlightKind('cuboid')}
              >
                Delete
              </button>
              <button
                className='toolbar__btn'
                type='button'
                onClick={() => setIsResetDialogOpen(true)}
              >
                Reset structure
              </button>
            </div>
            <div className='viewport'>
              <TransformWrapper centerOnInit={true} initialScale={6} panning={{ velocityDisabled: true }}>
                <TransformComponent wrapperStyle={{ width: '100%', height: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 600, height: 500 }}>
                    <IsometricViewport
                      highlightKind={highlightKind}
                      canHaveUndefinedSize={false}
                      size={{ width: 600, height: 500, viewBox: '-20 -20 40 40' }}
                    />
                  </div>
                </TransformComponent>
              </TransformWrapper>
            </div>
          </div>
        </div>

        {/* ---- 3D Object card ---- */}
        <div className='card card--3d'>
          <button className='card__header' type='button' onClick={toggleFocus} title='Swap with Isometric Drawing'>
            <span className='card__heading'>
              <h2 className='card__title'>3D Object</h2>
              <span className='card__swap' aria-hidden='true'>⇄</span>
            </span>
          </button>
          <div className='card__body'>
            <div className='viewport'>
              <span className='viewport__hint'>Drag to rotate</span>
              <IsometricViewport3D placeholder='Loading...' />
            </div>
            <RotationButtons />
          </div>
        </div>

        {/* ---- Coded Plan card ---- */}
        <div className='card card--plan'>
          <div className='card__header'>
            <span className='card__heading'>
              <h2 className='card__title'>Coded Plan</h2>
            </span>
          </div>
          <div className='card__body'>
            <div className='toolbar'>
              <span className='toolbar__label'>Columns / Rows</span>
            </div>
            <div className='viewport'>
              <CodedPlan />
            </div>
          </div>
        </div>
      </section>

      {/* Dialogs */}   
      <ResetConfirmDialog
        isOpen={isResetDialogOpen}
        close={() => setIsResetDialogOpen(false)}
        onConfirm={() => setAppInitialDefinition(defaultDrawingDefinition())}
      />
    </DrawingProvider>
  )
}

export default App
