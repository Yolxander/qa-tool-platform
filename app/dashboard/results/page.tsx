"use client"

import * as React from "react"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { TestStatusBadge } from "@/components/test-status-badge"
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
import Link from "next/link"
import { toast } from "sonner"

export default function ResultsPage() {
  const [runs, setRuns] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)
  const [stats, setStats] = React.useState({
    total: 0,
    passed: 0,
    failed: 0,
    passRate: 0,
  })

  React.useEffect(() => {
    fetchResults()
  }, [])

  const fetchResults = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/tests/results?limit=50', {
        cache: 'no-store',
      })
      if (!response.ok) {
        console.error('Failed to fetch results:', response.status)
        setRuns([])
        return
      }

      const data = await response.json()
      setRuns(data.runs || [])

      // Calculate stats
      const total = data.runs?.length || 0
      const passed = data.runs?.filter((r: any) => r.status === 'passed').length || 0
      const failed = data.runs?.filter((r: any) => r.status === 'failed').length || 0
      const passRate = total > 0 ? Math.round((passed / total) * 100) : 0

      setStats({ total, passed, failed, passRate })
    } catch (error) {
      console.error('Error fetching results:', error)
      // Don't show toast on initial load to avoid blocking
      setRuns([])
      setStats({ total: 0, passed: 0, failed: 0, passRate: 0 })
    } finally {
      setLoading(false)
    }
  }

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <div className="flex flex-1 flex-col">
          <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
            <div>
              <h1 className="text-2xl font-bold">Test Results</h1>
              <p className="text-muted-foreground">
                View and analyze test execution results
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Total Runs</CardDescription>
                  <CardTitle className="text-3xl">{stats.total}</CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Passed</CardDescription>
                  <CardTitle className="text-3xl text-green-600 dark:text-green-400">
                    {stats.passed}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Failed</CardDescription>
                  <CardTitle className="text-3xl text-red-600 dark:text-red-400">
                    {stats.failed}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Pass Rate</CardDescription>
                  <CardTitle className="text-3xl">{stats.passRate}%</CardTitle>
                </CardHeader>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Recent Test Runs</CardTitle>
                <CardDescription>Latest test execution results</CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center text-muted-foreground py-8">
                    Loading results...
                  </div>
                ) : runs.length === 0 ? (
                  <div className="text-center text-muted-foreground py-8">
                    No test runs found
                  </div>
                ) : (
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
                            <span className="text-sm capitalize">{run.environment}</span>
                          </TableCell>
                          <TableCell>
                            {run.started_at ? (
                              <span className="text-sm">{formatDate(run.started_at)}</span>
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
                                {run.passed_tests} passed
                              </span>
                              {run.failed_tests > 0 && (
                                <span className="text-red-600 dark:text-red-400">
                                  {run.failed_tests} failed
                                </span>
                              )}
                              {run.skipped_tests > 0 && (
                                <span className="text-muted-foreground">
                                  {run.skipped_tests} skipped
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
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
