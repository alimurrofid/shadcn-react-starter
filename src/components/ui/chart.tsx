import {
  type CSSProperties,
  type ReactNode,
  createContext,
  useContext,
  useId,
} from 'react'
import * as RechartsPrimitive from 'recharts'
import { cn } from '@/lib/utils'

export type ChartConfig = Record<
  string,
  {
    label?: ReactNode
    color?: string
  }
>

interface ChartContextValue {
  config: ChartConfig
}

const ChartContext = createContext<ChartContextValue | null>(null)

function useChart() {
  const ctx = useContext(ChartContext)
  if (!ctx) {
    throw new Error('useChart must be used inside a ChartContainer')
  }
  return ctx
}

export function ChartContainer({
  id,
  className,
  children,
  config,
}: {
  id?: string
  className?: string
  config: ChartConfig
  children: React.ComponentProps<
    typeof RechartsPrimitive.ResponsiveContainer
  >['children']
}) {
  const uniqueId = useId()
  const chartId = `chart-${id ?? uniqueId.replace(/:/g, '')}`

  const style = Object.entries(config).reduce<Record<string, string>>(
    (acc, [key, value]) => {
      if (value.color) {
        acc[`--color-${key}`] = value.color
      }
      return acc
    },
    {}
  )

  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-slot='chart'
        data-chart={chartId}
        style={style as CSSProperties}
        className={cn(
          'flex aspect-video min-w-0 justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line]:stroke-border/50 [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted',
          className
        )}
      >
        <RechartsPrimitive.ResponsiveContainer>
          {children}
        </RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  )
}

export const ChartTooltip = RechartsPrimitive.Tooltip

interface TooltipPayloadEntry {
  dataKey?: string | number
  name?: string | number
  value?: string | number
  color?: string
}

export function ChartTooltipContent({
  active,
  payload,
  label,
  className,
}: {
  active?: boolean
  payload?: TooltipPayloadEntry[]
  label?: string | number
  className?: string
}) {
  const { config } = useChart()

  if (!active || !payload?.length) return null

  return (
    <div
      className={cn(
        'grid min-w-36 gap-1.5 rounded-lg border border-border/60 bg-background px-3 py-2 text-xs shadow-lg',
        className
      )}
    >
      {label !== undefined && (
        <div className='font-medium text-foreground'>{label}</div>
      )}
      <div className='grid gap-1'>
        {payload.map((entry, idx) => {
          const key = String(entry.dataKey ?? entry.name ?? idx)
          const cfg = config[key]
          return (
            <div key={key} className='flex items-center justify-between gap-4'>
              <span className='flex items-center gap-1.5 text-muted-foreground'>
                <span
                  className='size-2.5 shrink-0 rounded-[2px]'
                  style={{ backgroundColor: entry.color ?? cfg?.color }}
                />
                <span>{cfg?.label ?? entry.name ?? key}</span>
              </span>
              <span className='font-mono font-medium text-foreground tabular-nums'>
                {entry.value}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
