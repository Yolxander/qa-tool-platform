"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { TestRunner, type TestOption } from "@/components/test-runner"
import { TestProgress } from "@/components/test-progress"
import { Button } from "@/components/ui/button"
import { IconArrowLeft } from "@tabler/icons-react"
import { toast } from "sonner"
import Link from "next/link"

export default function TestRunPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const runIdParam = searchParams.get('runId')

  const [tests, setTests] = React.useState<TestOption[]>([])
  const [selectedTests, setSelectedTests] = React.useState<string[]>([])
  const [environment, setEnvironment] = React.useState('local')
  const [runId, setRunId] = React.useState<string | null>(runIdParam)
  const [runStatus, setRunStatus] = React.useState<any>(null)
  const [loading, setLoading] = React.useState(true)
  const [running, setRunning] = React.useState(false)

  // Fetch available tests
  React.useEffect(() => {
    fetchTests()
  }, [])

  // Poll for run status if runId exists
  React.useEffect(() => {
    if (runId) {
      fetchRunStatus()
      const interval = setInterval(() => {
        fetchRunStatus()
      }, 2000) // Poll every 2 seconds

      return () => clearInterval(interval)
    }
  }, [runId])

  const fetchTests = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/tests?includeCases=true', {
        cache: 'no-store',
      })
      if (!response.ok) {
        console.error('Failed to fetch tests:', response.status)
        setTests([])
        return
      }

      const data = await response.json()
      const testOptions: TestOption[] = []

      if (data.suites && Array.isArray(data.suites)) {
        data.suites.forEach((suite: any) => {
          testOptions.push({
            id: suite.id,
            name: suite.name,
            type: 'suite',
          })

          if (suite.testCases && Array.isArray(suite.testCases)) {
            suite.testCases.forEach((testCase: any) => {
              testOptions.push({
                id: testCase.id,
                name: testCase.name,
                type: 'case',
                suiteName: suite.name,
              })
            })
          }
        })
      }

      setTests(testOptions)
    } catch (error) {
      console.error('Error fetching tests:', error)
      setTests([])
      // Don't show toast on initial load
    } finally {
      setLoading(false)
    }
  }

  const fetchRunStatus = async () => {
    if (!runId) return

    try {
      const response = await fetch(`/api/tests/runs/${runId}`, {
        cache: 'no-store',
      })
      if (!response.ok) {
        console.error('Failed to fetch run status:', response.status)
        return
      }

      const data = await response.json()
      setRunStatus(data)

      // Stop polling if test is complete
      if (data.status === 'passed' || data.status === 'failed' || data.status === 'cancelled') {
        setRunning(false)
      } else {
        setRunning(true)
      }
    } catch (error) {
      console.error('Error fetching run status:', error)
      // Don't block UI if status fetch fails
    }
  }

  const handleRun = async () => {
    if (selectedTests.length === 0) {
      toast.error('Please select at least one test')
      return
    }

    try {
      setRunning(true)
      const response = await fetch('/api/tests/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testCaseIds: selectedTests.filter(id => {
            const test = tests.find(t => t.id === id)
            return test?.type === 'case'
          }),
          suiteId: selectedTests.find(id => {
            const test = tests.find(t => t.id === id)
            return test?.type === 'suite'
          }),
          environment,
        }),
      })

      if (!response.ok) throw new Error('Failed to run tests')

      const data = await response.json()
      setRunId(data.runId)
      toast.success(`Test run started: ${data.runId}`)
      
      // Update URL with runId
      router.push(`/dashboard/tests/run?runId=${data.runId}`)
    } catch (error) {
      console.error('Error running tests:', error)
      toast.error('Failed to start test run')
      setRunning(false)
    }
  }

  const handleCancel = async () => {
    if (!runId) return

    try {
      const response = await fetch(`/api/tests/runs/${runId}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to cancel test')

      toast.success('Test run cancelled')
      setRunning(false)
      setRunId(null)
      router.push('/dashboard/tests/run')
    } catch (error) {
      console.error('Error cancelling test:', error)
      toast.error('Failed to cancel test run')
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
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" asChild>
                  <Link href="/dashboard/tests">
                    <IconArrowLeft className="h-4 w-4" />
                  </Link>
                </Button>
                <div>
                  <h1 className="text-2xl font-bold">Test Execution</h1>
                  <p className="text-muted-foreground">
                    Run tests and monitor execution progress
                  </p>
                </div>
              </div>
            </div>

            {runStatus && (
              <TestProgress
                runId={runStatus.id}
                status={runStatus.status}
                totalTests={runStatus.total_tests}
                passedTests={runStatus.passed_tests}
                failedTests={runStatus.failed_tests}
                skippedTests={runStatus.skipped_tests}
                duration={runStatus.duration}
                startedAt={runStatus.started_at}
              />
            )}

            {(!runId || runStatus?.status === 'passed' || runStatus?.status === 'failed' || runStatus?.status === 'cancelled') && (
              <TestRunner
                tests={tests}
                selectedTests={selectedTests}
                onSelectionChange={setSelectedTests}
                environment={environment}
                onEnvironmentChange={setEnvironment}
                onRun={handleRun}
                onCancel={runId ? handleCancel : undefined}
                running={running}
              />
            )}

            {runStatus && (runStatus.status === 'passed' || runStatus.status === 'failed') && (
              <div className="flex justify-end">
                <Button asChild>
                  <Link href={`/dashboard/results/${runStatus.id}`}>
                    View Results
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
