import { useLayoutEffect, useRef } from 'react'
import { drawItem } from '../game/itemArt'

export function ItemIcon({ index }: { index: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const c = ref.current!.getContext('2d')!
    c.clearRect(0, 0, 96, 96)
    drawItem(c, index, 0, 0, 96)
  }, [index])
  return <canvas ref={ref} width={96} height={96} className="itemArt" aria-hidden="true" />
}
