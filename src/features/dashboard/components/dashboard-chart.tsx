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

export default function DashboardChart({ data, config }: DashboardChartProps) {
  return (
    <ChartContainer config={config} className='h-72 w-full'>
      <BarChart data={data}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey='module'
          tickLine={false}
          axisLine={false}
          fontSize={12}
        />
        <YAxis
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
          fontSize={12}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar dataKey='total' fill='var(--color-total)' radius={[4, 4, 0, 0]} />
        <Bar
          dataKey='active'
          fill='var(--color-active)'
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ChartContainer>
  )
}
