"use client"

import * as React from "react"
import { useRouter, useParams } from "next/navigation"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { TestDetail, type TestDetailData } from "@/components/test-detail"
import { TestHistory, type TestRunHistory } from "@/components/test-history"
import { TestEditor, type TestEditorData } from "@/components/test-editor"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { IconPlayerPlay, IconEdit, IconX } from "@tabler/icons-react"
import { toast } from "sonner"

export default function TestDetailPage() {
  const router = useRouter()
  const params = useParams()
  const testId = params.id as string

  const [test, setTest] = React.useState<TestDetailData | null>(null)
  const [runs, setRuns] = React.useState<TestRunHistory[]>([])
  const [editing, setEditing] = React.useState(false)
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    if (testId) {
      fetchTest()
      fetchTestHistory()
    }
  }, [testId])

  const fetchTest = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/tests/${testId}`, {
        cache: 'no-store',
      })
      if (!response.ok) {
        console.error('Failed to fetch test:', response.status)
        setTest(null)
        return
      }

      const data = await response.json()

      // Determine if it's a suite or case
      const isSuite = !data.file_path

      setTest({
        id: data.id,
        name: data.name,
        type: isSuite ? 'suite' : 'case',
        description: data.description,
        suiteId: data.suite_id,
        suiteName: isSuite ? undefined : data.suite?.name,
        filePath: data.file_path,
        testName: data.test_name,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      })
    } catch (error) {
      console.error('Error fetching test:', error)
      setTest(null)
      // Don't show toast on initial load
    } finally {
      setLoading(false)
    }
  }

  const fetchTestHistory = async () => {
    try {
      // Fetch runs that include this test case or suite
      const response = await fetch(`/api/tests/results?limit=10`, {
        cache: 'no-store',
      })
      if (!response.ok) {
        console.warn('Failed to fetch test history:', response.status)
        return
      }

      const data = await response.json()
      // Filter runs that are related to this test
      // For now, show all recent runs - can be improved to filter by test case
      const filteredRuns = (data.runs || []).slice(0, 10)
      setRuns(filteredRuns)
    } catch (error) {
      console.error('Error fetching test history:', error)
      // Don't block page render if history fails
    }
  }

  const handleRun = async () => {
    try {
      const response = await fetch('/api/tests/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          [test?.type === 'suite' ? 'suiteId' : 'testCaseIds']: test?.type === 'suite' ? testId : [testId],
          environment: 'local',
        }),
      })

      if (!response.ok) throw new Error('Failed to run test')

      const data = await response.json()
      toast.success(`Test run started: ${data.runId}`)
      router.push(`/dashboard/tests/run?runId=${data.runId}`)
    } catch (error) {
      console.error('Error running test:', error)
      toast.error('Failed to start test run')
    }
  }

  const handleSave = async (data: TestEditorData) => {
    try {
      const response = await fetch(`/api/tests/${testId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.name,
          description: data.description,
          filePath: data.filePath,
          testName: data.testName,
        }),
      })

      if (!response.ok) throw new Error('Failed to update test')

      toast.success('Test updated successfully')
      setEditing(false)
      fetchTest()
    } catch (error) {
      console.error('Error updating test:', error)
      toast.error('Failed to update test')
      throw error
    }
  }

  if (loading) {
    return (
      <SidebarProvider>
        <AppSidebar variant="inset" />
        <SidebarInset>
          <SiteHeader />
          <div className="flex items-center justify-center py-12">
            <div className="text-muted-foreground">Loading test...</div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    )
  }

  if (!test) {
    return (
      <SidebarProvider>
        <AppSidebar variant="inset" />
        <SidebarInset>
          <SiteHeader />
          <div className="flex items-center justify-center py-12">
            <div className="text-muted-foreground">Test not found</div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    )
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
              <div>
                <h1 className="text-2xl font-bold">{test.name}</h1>
                <p className="text-muted-foreground">
                  {test.type === 'suite' ? 'Test Suite' : 'Test Case'}
                </p>
              </div>
              <div className="flex gap-2">
                <Button onClick={handleRun}>
                  <IconPlayerPlay className="mr-2 h-4 w-4" />
                  Run Test
                </Button>
                {!editing && (
                  <Button variant="outline" onClick={() => setEditing(true)}>
                    <IconEdit className="mr-2 h-4 w-4" />
                    Edit
                  </Button>
                )}
                {editing && (
                  <Button variant="outline" onClick={() => setEditing(false)}>
                    <IconX className="mr-2 h-4 w-4" />
                    Cancel
                  </Button>
                )}
              </div>
            </div>

            <Tabs defaultValue="details" className="w-full">
              <TabsList>
                <TabsTrigger value="details">Details</TabsTrigger>
                <TabsTrigger value="history">History</TabsTrigger>
              </TabsList>

              <TabsContent value="details" className="space-y-4">
                {editing ? (
                  <TestEditor
                    test={{
                      name: test.name,
                      description: test.description || '',
                      filePath: test.filePath,
                      testName: test.testName,
                    }}
                    onSave={handleSave}
                    onCancel={() => setEditing(false)}
                  />
                ) : (
                  <TestDetail test={test} />
                )}
              </TabsContent>

              <TabsContent value="history">
                <TestHistory testId={testId} runs={runs} />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
