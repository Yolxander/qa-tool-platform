"use client"

import * as React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { TestStatusBadge } from "./test-status-badge"
import { IconPlayerPlay, IconX } from "@tabler/icons-react"

export interface TestOption {
  id: string
  name: string
  type: 'suite' | 'case'
  suiteName?: string
}

interface TestRunnerProps {
  tests: TestOption[]
  selectedTests: string[]
  onSelectionChange: (selected: string[]) => void
  environment: string
  onEnvironmentChange: (env: string) => void
  onRun: () => void
  onCancel?: () => void
  running?: boolean
}

export function TestRunner({
  tests,
  selectedTests,
  onSelectionChange,
  environment,
  onEnvironmentChange,
  onRun,
  onCancel,
  running = false,
}: TestRunnerProps) {
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      onSelectionChange(tests.map(t => t.id))
    } else {
      onSelectionChange([])
    }
  }

  const handleSelectTest = (testId: string, checked: boolean) => {
    if (checked) {
      onSelectionChange([...selectedTests, testId])
    } else {
      onSelectionChange(selectedTests.filter(id => id !== testId))
    }
  }

  const allSelected = tests.length > 0 && selectedTests.length === tests.length
  const someSelected = selectedTests.length > 0 && selectedTests.length < tests.length

  return (
    <Card>
      <CardHeader>
        <CardTitle>Select Tests to Run</CardTitle>
        <CardDescription>Choose tests and environment for execution</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <Label htmlFor="environment">Environment</Label>
          <Select value={environment} onValueChange={onEnvironmentChange} disabled={running}>
            <SelectTrigger id="environment" className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="local">Local</SelectItem>
              <SelectItem value="staging">Staging</SelectItem>
              <SelectItem value="production">Production</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="border rounded-md">
          <div className="p-2 border-b flex items-center gap-2">
            <Checkbox
              checked={allSelected}
              onCheckedChange={handleSelectAll}
              aria-label="Select all"
              disabled={running}
            />
            <span className="text-sm font-medium">
              {selectedTests.length} of {tests.length} tests selected
            </span>
          </div>
          <div className="max-h-[400px] overflow-y-auto">
            {tests.map((test) => (
              <div
                key={test.id}
                className="p-2 border-b last:border-b-0 flex items-center gap-2 hover:bg-muted/50"
              >
                <Checkbox
                  checked={selectedTests.includes(test.id)}
                  onCheckedChange={(checked) => handleSelectTest(test.id, checked as boolean)}
                  aria-label={`Select ${test.name}`}
                  disabled={running}
                />
                <div className="flex-1">
                  <div className="font-medium text-sm">{test.name}</div>
                  {test.suiteName && (
                    <div className="text-xs text-muted-foreground">{test.suiteName}</div>
                  )}
                </div>
                <TestStatusBadge status="queued" />
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t">
          {onCancel && (
            <Button variant="outline" onClick={onCancel} disabled={!running}>
              <IconX className="mr-2 h-4 w-4" />
              Cancel
            </Button>
          )}
          <Button onClick={onRun} disabled={selectedTests.length === 0 || running}>
            <IconPlayerPlay className="mr-2 h-4 w-4" />
            {running ? 'Running...' : `Run ${selectedTests.length} Test${selectedTests.length !== 1 ? 's' : ''}`}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
