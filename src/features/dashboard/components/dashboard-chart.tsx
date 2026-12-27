import {
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
} from 'react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { formatNumber } from '@/lib/formatters'
import { cn } from '@/lib/utils'
import { type ChartConfig, ChartContainer } from '@/components/ui/chart'

interface DashboardChartRow {
  module: string
  total: number
  active: number
}

interface DashboardChartProps {
  data: DashboardChartRow[]
  config: ChartConfig
}

interface ChartBox {
  left: number
  top: number
  width: number
  height: number
}

interface TooltipAnchor {
  x: number
  y: number
  placeLeft: boolean
}

interface BarInteraction {
  index: number
  box: ChartBox
  anchor: TooltipAnchor
}

const COMPACT_WIDTH = 460
const MID_WIDTH = 580
const TAP_MOVE_THRESHOLD = 10

export default function DashboardChart({ data, config }: DashboardChartProps) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const touchStartRef = useRef<{
    pointerId: number
    x: number
    y: number
  } | null>(null)
  const [containerWidth, setContainerWidth] = useState(0)
  const [hoverBox, setHoverBox] = useState<ChartBox | null>(null)
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const [tooltipAnchor, setTooltipAnchor] = useState<TooltipAnchor | null>(null)

  useEffect(() => {
    const element = wrapperRef.current
    if (!element || typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const nextWidth = Math.round(entry.contentRect.width)
      setContainerWidth((prev) => (prev === nextWidth ? prev : nextWidth))
    })

    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    function handleDocumentPointerDown(event: PointerEvent) {
      if (event.pointerType !== 'touch') return

      const root = wrapperRef.current
      if (
        !root ||
        !(event.target instanceof Node) ||
        !root.contains(event.target)
      ) {
        touchStartRef.current = null
        setHoverBox(null)
        setHoveredIndex(null)
        setTooltipAnchor(null)
      }
    }

    document.addEventListener('pointerdown', handleDocumentPointerDown)
    return () =>
      document.removeEventListener('pointerdown', handleDocumentPointerDown)
  }, [])

  const isCompact = containerWidth > 0 && containerWidth < COMPACT_WIDTH
  const isMid = containerWidth >= COMPACT_WIDTH && containerWidth < MID_WIDTH
  const isAngled = isCompact || isMid

  function clearHover() {
    setHoverBox(null)
    setHoveredIndex(null)
    setTooltipAnchor(null)
  }

  function resolveBarInteraction(
    clientX: number,
    clientY: number
  ): BarInteraction | null {
    const root = wrapperRef.current
    if (!root || data.length === 0) {
      return null
    }

    const hostEl = root.querySelector<HTMLElement>('[data-slot="chart"]')
    if (!hostEl) {
      return null
    }

    const rootRect = root.getBoundingClientRect()
    const hostRect = hostEl.getBoundingClientRect()
    const gridRect = hostEl
      .querySelector<SVGGElement>('.recharts-cartesian-grid')
      ?.getBoundingClientRect()

    const plotTop =
      gridRect && gridRect.height > 0 ? gridRect.top : hostRect.top + 8
    const plotBottom =
      gridRect && gridRect.height > 0
        ? gridRect.bottom
        : hostRect.bottom - (isCompact ? 84 : isMid ? 60 : 34)
    const plotLeft =
      gridRect && gridRect.width > 0
        ? gridRect.left
        : hostRect.left + (isCompact ? 32 : 36)
    const plotRight =
      gridRect && gridRect.width > 0
        ? gridRect.right
        : hostRect.right - (isCompact ? 8 : isMid ? 16 : 8)

    if (clientY < plotTop || clientY > plotBottom) {
      return null
    }

    const count = data.length
    const barRects = Array.from(
      hostEl.querySelectorAll<SVGGElement>('.recharts-bar-rectangle')
    )
      .map((group) => group.getBoundingClientRect())
      .filter((rect) => rect.width > 0)
      .sort((a, b) => a.left - b.left)

    const seriesCount = Object.keys(config).length
    const hasMeasuredBars =
      seriesCount > 0 && barRects.length === count * seriesCount

    const centers = hasMeasuredBars
      ? Array.from({ length: count }, (_, index) => {
          const group = barRects.slice(
            index * seriesCount,
            (index + 1) * seriesCount
          )
          return (
            group.reduce((sum, rect) => sum + rect.left + rect.width / 2, 0) /
            group.length
          )
        })
      : Array.from(
          { length: count },
          (_, index) =>
            plotLeft + ((index + 0.5) / count) * (plotRight - plotLeft)
        )

    const fallbackStep = (plotRight - plotLeft) / count
    const firstCenter = centers[0] ?? plotLeft
    const lastCenter = centers[count - 1] ?? plotRight
    const step =
      count > 1 ? (lastCenter - firstCenter) / (count - 1) : fallbackStep

    const bands = centers.map((center, index) => {
      const previous = centers[index - 1] ?? center
      const next = centers[index + 1] ?? center
      const left =
        index === 0
          ? Math.max(plotLeft, center - step / 2)
          : (previous + center) / 2
      const right =
        index === count - 1
          ? Math.min(plotRight, center + step / 2)
          : (center + next) / 2

      return { left, right }
    })

    const activeIndex = bands.findIndex(
      (band) => clientX >= band.left && clientX <= band.right
    )

    if (activeIndex === -1) {
      return null
    }

    const activeBand = bands[activeIndex]
    const activeCenter = centers[activeIndex]
    if (!activeBand || activeCenter === undefined) {
      return null
    }
    const bandBars = barRects.filter((rect) => {
      const center = rect.left + rect.width / 2
      return center >= activeBand.left && center <= activeBand.right
    })
    const visualWidth =
      bandBars.length > 0
        ? Math.max(...bandBars.map((rect) => rect.right)) -
          Math.min(...bandBars.map((rect) => rect.left)) +
          24
        : Math.max(0, activeBand.right - activeBand.left - 16)
    const visualLeft = Math.max(
      hostRect.left,
      Math.min(hostRect.right - visualWidth, activeCenter - visualWidth / 2)
    )

    const offsetX = 14
    const relX = clientX - rootRect.left
    const relY = clientY - rootRect.top
    const placeLeft = relX > rootRect.width * 0.55

    return {
      index: activeIndex,
      box: {
        left: Math.max(0, visualLeft - rootRect.left),
        top: Math.max(0, plotTop - rootRect.top),
        width: Math.max(0, visualWidth),
        height: Math.max(0, plotBottom - plotTop),
      },
      anchor: {
        x: Math.max(
          4,
          Math.min(
            rootRect.width - 4,
            placeLeft ? relX - offsetX : relX + offsetX
          )
        ),
        y: Math.max(4, Math.min(relY - 24, rootRect.height - 84)),
        placeLeft,
      },
    }
  }

  function applyBarInteraction(interaction: BarInteraction) {
    setHoverBox(interaction.box)
    setHoveredIndex(interaction.index)
    setTooltipAnchor(interaction.anchor)
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'touch') return

    touchStartRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    }
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'touch') {
      const start = touchStartRef.current
      if (
        start &&
        Math.hypot(event.clientX - start.x, event.clientY - start.y) >
          TAP_MOVE_THRESHOLD
      ) {
        touchStartRef.current = null
      }
      return
    }

    const interaction = resolveBarInteraction(event.clientX, event.clientY)
    if (!interaction) {
      clearHover()
      return
    }

    applyBarInteraction(interaction)
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'touch') return

    const start = touchStartRef.current
    touchStartRef.current = null
    if (!start || start.pointerId !== event.pointerId) return

    if (
      Math.hypot(event.clientX - start.x, event.clientY - start.y) >
      TAP_MOVE_THRESHOLD
    ) {
      return
    }

    const interaction = resolveBarInteraction(event.clientX, event.clientY)
    if (!interaction || hoveredIndex === interaction.index) {
      clearHover()
      return
    }

    applyBarInteraction(interaction)
  }

  function handlePointerCancel(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'touch') {
      touchStartRef.current = null
    }
  }

  function handlePointerLeave(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'touch') return
    clearHover()
  }

  const hoveredDatum =
    hoveredIndex === null ? null : (data[hoveredIndex] ?? null)

  return (
    <div
      ref={wrapperRef}
      data-chart-wrapper
      className='relative w-full min-w-0'
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerLeave={handlePointerLeave}
    >
      <ChartContainer
        config={config}
        className='relative z-10 aspect-auto h-72 w-full'
      >
        <BarChart
          data={data}
          margin={{
            top: 8,
            right: isCompact ? 8 : isMid ? 16 : 8,
            left: 0,
            bottom: isCompact ? 16 : isMid ? 12 : 4,
          }}
        >
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey='module'
            tickLine={false}
            axisLine={false}
            fontSize={isAngled ? 11 : 12}
            interval={0}
            angle={isCompact ? -35 : isMid ? -20 : 0}
            textAnchor={isAngled ? 'end' : 'middle'}
            height={isCompact ? 68 : isMid ? 48 : 30}
          />
          <YAxis
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            fontSize={isCompact ? 11 : 12}
            width={isCompact ? 32 : 36}
          />
          <Bar
            dataKey='total'
            fill='var(--color-total)'
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
          <Bar
            dataKey='active'
            fill='var(--color-active)'
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ChartContainer>

      {hoverBox && (
        <div
          data-chart-hover-box
          aria-hidden='true'
          className='pointer-events-none absolute z-0 rounded-xs bg-muted transition-all duration-150'
          style={{
            left: `${hoverBox.left}px`,
            top: `${hoverBox.top}px`,
            width: `${hoverBox.width}px`,
            height: `${hoverBox.height}px`,
          }}
        />
      )}

      {tooltipAnchor && hoveredDatum && (
        <div
          data-chart-tooltip
          className={cn(
            'pointer-events-none absolute z-20',
            tooltipAnchor.placeLeft && '-translate-x-full'
          )}
          style={{
            left: `${tooltipAnchor.x}px`,
            top: `${tooltipAnchor.y}px`,
          }}
        >
          <div className='grid min-w-36 gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl'>
            <div className='font-medium'>{hoveredDatum.module}</div>
            <div className='grid gap-1.5'>
              {Object.entries(config).map(([key, item]) => (
                <div
                  key={key}
                  className='flex w-full items-center justify-between gap-4'
                >
                  <span className='flex items-center gap-1.5 text-muted-foreground'>
                    <span
                      className='size-2.5 shrink-0 rounded-[2px]'
                      style={{
                        backgroundColor: item.color ?? `var(--color-${key})`,
                      }}
                    />
                    <span>{item.label ?? key}</span>
                  </span>
                  <span className='font-mono font-medium text-foreground tabular-nums'>
                    {formatNumber(
                      Number(hoveredDatum[key as keyof DashboardChartRow] ?? 0)
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
