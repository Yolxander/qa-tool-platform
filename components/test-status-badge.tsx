"use client"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export type TestStatus = 'passed' | 'failed' | 'skipped' | 'running' | 'queued' | 'cancelled'

interface TestStatusBadgeProps {
  status: TestStatus
  className?: string
}

const statusConfig: Record<TestStatus, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  passed: { label: 'Passed', variant: 'default' },
  failed: { label: 'Failed', variant: 'destructive' },
  skipped: { label: 'Skipped', variant: 'secondary' },
  running: { label: 'Running', variant: 'outline' },
  queued: { label: 'Queued', variant: 'outline' },
  cancelled: { label: 'Cancelled', variant: 'secondary' },
}

export function TestStatusBadge({ status, className }: TestStatusBadgeProps) {
  const config = statusConfig[status]
  
  return (
    <Badge variant={config.variant} className={cn(className)}>
      {config.label}
    </Badge>
  )
}
