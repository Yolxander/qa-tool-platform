"use client"

import * as React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { TestStatusBadge } from "./test-status-badge"
import { formatDuration } from "@/lib/utils/test-helpers"

interface TestProgressProps {
  runId: string
  status: 'queued' | 'running' | 'passed' | 'failed' | 'cancelled'
  totalTests: number
  passedTests: number
  failedTests: number
  skippedTests: number
  duration: number | null
  startedAt: string | null
}

export function TestProgress({
  runId,
  status,
  totalTests,
  passedTests,
  failedTests,
  skippedTests,
  duration,
  startedAt,
}: TestProgressProps) {
  const progress = totalTests > 0 
    ? ((passedTests + failedTests + skippedTests) / totalTests) * 100 
    : 0

  const isRunning = status === 'running' || status === 'queued'

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Test Execution Progress</CardTitle>
            <CardDescription>Run ID: {runId.substring(0, 8)}...</CardDescription>
          </div>
          <TestStatusBadge status={status} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Progress</span>
            <span className="text-sm text-muted-foreground">
              {passedTests + failedTests + skippedTests} / {totalTests} tests
            </span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        <div className="grid grid-cols-3 gap-4 pt-4 border-t">
          <div>
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
              {passedTests}
            </div>
            <div className="text-sm text-muted-foreground">Passed</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-red-600 dark:text-red-400">
              {failedTests}
            </div>
            <div className="text-sm text-muted-foreground">Failed</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-muted-foreground">
              {skippedTests}
            </div>
            <div className="text-sm text-muted-foreground">Skipped</div>
          </div>
        </div>

        {duration && (
          <div className="text-sm text-muted-foreground">
            Duration: {formatDuration(duration)}
          </div>
        )}

        {isRunning && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <div className="h-2 w-2 bg-primary rounded-full animate-pulse" />
            <span>Tests are running...</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
