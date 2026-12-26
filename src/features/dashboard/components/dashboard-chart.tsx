import { useEffect, useRef, useState } from 'react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'

interface DashboardChartRow {
  module: string
  total: number
  active?: number
}

interface DashboardChartProps {
  data: DashboardChartRow[]
  config: ChartConfig
}

const COMPACT_WIDTH = 460
const MID_WIDTH = 580

export default function DashboardChart({ data, config }: DashboardChartProps) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [containerWidth, setContainerWidth] = useState(0)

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

  const isCompact = containerWidth > 0 && containerWidth < COMPACT_WIDTH
  const isMid = containerWidth >= COMPACT_WIDTH && containerWidth < MID_WIDTH
  const isAngled = isCompact || isMid

  return (
    <div ref={wrapperRef} className='w-full min-w-0'>
      <ChartContainer config={config} className='aspect-auto h-72 w-full'>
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
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar
            dataKey='total'
            fill='var(--color-total)'
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey='active'
            fill='var(--color-active)'
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ChartContainer>
    </div>
  )
}
