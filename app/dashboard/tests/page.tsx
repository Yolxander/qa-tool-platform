"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { TestList, type TestListItem } from "@/components/test-list"
import { TestFilter, type TestFilters } from "@/components/test-filter"
import { Button } from "@/components/ui/button"
import { IconPlus, IconPlayerPlay } from "@tabler/icons-react"
import { toast } from "sonner"

export default function TestsPage() {
  const router = useRouter()
  const [tests, setTests] = React.useState<TestListItem[]>([])
  const [suites, setSuites] = React.useState<Array<{ id: string; name: string }>>([])
  const [selectedTests, setSelectedTests] = React.useState<string[]>([])
  const [filters, setFilters] = React.useState<TestFilters>({
    search: '',
    suiteId: null,
    status: null,
    environment: null,
  })
  const [loading, setLoading] = React.useState(true)

  // Fetch tests and suites
  React.useEffect(() => {
    // Use a small timeout to ensure page renders first
    const timer = setTimeout(() => {
      fetchTests()
      fetchSuites()
    }, 100)
    
    return () => clearTimeout(timer)
  }, [])

  const fetchTests = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/tests?includeCases=true', {
        cache: 'no-store',
      })
      
      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Unknown error')
        console.error(`API error: ${response.status}`, errorText)
        throw new Error(`Failed to fetch tests: ${response.status}`)
      }
      
      const data = await response.json()
      
      // Transform API data to TestListItem format
      const testItems: TestListItem[] = []
      
      // Add suites (handle case where suites might be undefined or empty)
      if (data.suites && Array.isArray(data.suites)) {
        data.suites.forEach((suite: any) => {
          testItems.push({
            id: suite.id,
            name: suite.name,
            type: 'suite',
            description: suite.description,
          })
          
          // Add test cases (handle case where testCases might be undefined)
          if (suite.testCases && Array.isArray(suite.testCases)) {
            suite.testCases.forEach((testCase: any) => {
              testItems.push({
                id: testCase.id,
                name: testCase.name,
                type: 'case',
                suiteName: suite.name,
                filePath: testCase.file_path,
                testName: testCase.test_name,
                description: testCase.description,
              })
            })
          }
        })
      }
      
      setTests(testItems)
    } catch (error) {
      console.error('Error fetching tests:', error)
      // Don't show toast on initial load to avoid blocking
      // Set empty array so page still renders
      setTests([])
    } finally {
      setLoading(false)
    }
  }

  const fetchSuites = async () => {
    try {
      const response = await fetch('/api/tests', {
        cache: 'no-store',
      })
      if (!response.ok) {
        console.warn('Failed to fetch suites:', response.status)
        return
      }
      
      const data = await response.json()
      if (data.suites && Array.isArray(data.suites)) {
        setSuites(data.suites.map((s: any) => ({ id: s.id, name: s.name })))
      }
    } catch (error) {
      console.error('Error fetching suites:', error)
      // Don't block page render if suites fail to load
    }
  }

  const handleRun = async (testIds: string[]) => {
    try {
      const response = await fetch('/api/tests/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testCaseIds: testIds.filter(id => {
            const test = tests.find(t => t.id === id)
            return test?.type === 'case'
          }),
          environment: filters.environment || 'local',
        }),
      })

      if (!response.ok) throw new Error('Failed to run tests')

      const data = await response.json()
      toast.success(`Test run started: ${data.runId}`)
      router.push(`/dashboard/tests/run?runId=${data.runId}`)
    } catch (error) {
      console.error('Error running tests:', error)
      toast.error('Failed to start test run')
    }
  }

  const handleEdit = (testId: string) => {
    router.push(`/dashboard/tests/${testId}`)
  }

  const handleDelete = async (testId: string) => {
    if (!confirm('Are you sure you want to delete this test?')) return

    try {
      const response = await fetch(`/api/tests/${testId}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete test')

      toast.success('Test deleted')
      fetchTests()
    } catch (error) {
      console.error('Error deleting test:', error)
      toast.error('Failed to delete test')
    }
  }

  // Filter tests
  const filteredTests = React.useMemo(() => {
    if (!tests || tests.length === 0) return []
    
    return tests.filter(test => {
      if (filters.search && !test.name.toLowerCase().includes(filters.search.toLowerCase())) {
        return false
      }
      if (filters.suiteId && test.type === 'case') {
        // Filter by suite name if suiteId matches
        const suite = suites.find(s => s.id === filters.suiteId)
        if (suite && test.suiteName !== suite.name) {
          return false
        }
      }
      return true
    })
  }, [tests, filters, suites])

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
                <h1 className="text-2xl font-bold">Test Management</h1>
                <p className="text-muted-foreground">
                  Manage and execute your test suites and cases
                </p>
              </div>
              <div className="flex gap-2">
                {selectedTests.length > 0 && (
                  <Button onClick={() => handleRun(selectedTests)}>
                    <IconPlayerPlay className="mr-2 h-4 w-4" />
                    Run Selected ({selectedTests.length})
                  </Button>
                )}
                <Button onClick={() => router.push('/dashboard/tests/run')}>
                  <IconPlus className="mr-2 h-4 w-4" />
                  New Test
                </Button>
              </div>
            </div>

            <TestFilter
              filters={filters}
              onFiltersChange={setFilters}
              suites={suites}
            />

            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="flex flex-col items-center gap-2">
                  <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  <div className="text-muted-foreground">Loading tests...</div>
                </div>
              </div>
            ) : filteredTests.length === 0 && tests.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 border rounded-lg">
                <div className="text-muted-foreground mb-4">No tests found</div>
                <Button onClick={() => router.push('/dashboard/tests/run')}>
                  <IconPlus className="mr-2 h-4 w-4" />
                  Create Your First Test
                </Button>
              </div>
            ) : (
              <TestList
                tests={filteredTests}
                selectedTests={selectedTests}
                onSelectionChange={setSelectedTests}
                onRun={handleRun}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            )}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
