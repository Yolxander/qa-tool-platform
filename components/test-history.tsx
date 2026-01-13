"use client"

import * as React from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { TestStatusBadge } from "./test-status-badge"
import { formatDate, formatDuration } from "@/lib/utils/test-helpers"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

export interface TestRunHistory {
  id: string
  status: 'passed' | 'failed' | 'running' | 'queued' | 'cancelled'
  environment: string
  startedAt: string | null
  completedAt: string | null
  duration: number | null
  totalTests: number
  passedTests: number
  failedTests: number
  skippedTests: number
}

interface TestHistoryProps {
  testId: string
  runs: TestRunHistory[]
}

export function TestHistory({ testId, runs }: TestHistoryProps) {
  if (runs.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Test History</CardTitle>
          <CardDescription>Previous test runs for this test</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-8">
            No test runs found
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Test History</CardTitle>
        <CardDescription>Previous test runs for this test</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Run ID</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Environment</TableHead>
              <TableHead>Started</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Results</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {runs.map((run) => (
              <TableRow key={run.id}>
                <TableCell>
                  <code className="text-xs">{run.id.substring(0, 8)}...</code>
                </TableCell>
                <TableCell>
                  <TestStatusBadge status={run.status} />
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="capitalize">
                    {run.environment}
                  </Badge>
                </TableCell>
                <TableCell>
                  {run.startedAt ? (
                    <span className="text-sm">{formatDate(run.startedAt)}</span>
                  ) : (
                    <span className="text-sm text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell>
                  {run.duration ? (
                    <span className="text-sm">{formatDuration(run.duration)}</span>
                  ) : (
                    <span className="text-sm text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex gap-2 text-sm">
                    <span className="text-green-600 dark:text-green-400">
                      {run.passedTests} passed
                    </span>
                    {run.failedTests > 0 && (
                      <span className="text-red-600 dark:text-red-400">
                        {run.failedTests} failed
                      </span>
                    )}
                    {run.skippedTests > 0 && (
                      <span className="text-muted-foreground">
                        {run.skippedTests} skipped
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <Button variant="ghost" size="sm" asChild>
                    <Link href={`/dashboard/results/${run.id}`}>View</Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
