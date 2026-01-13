"use client"

import * as React from "react"
import Link from "next/link"
import { formatDate, formatDuration } from "@/lib/utils/test-helpers"
import { TestStatusBadge, type TestStatus } from "./test-status-badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { IconDotsVertical, IconPlayerPlay, IconEdit, IconTrash } from "@tabler/icons-react"
import { Checkbox } from "@/components/ui/checkbox"

export interface TestListItem {
  id: string
  name: string
  type: 'suite' | 'case'
  suiteName?: string
  filePath?: string
  testName?: string
  description?: string | null
  lastRunStatus?: TestStatus | null
  lastRunDate?: string | null
  lastRunDuration?: number | null
}

interface TestListProps {
  tests: TestListItem[]
  selectedTests: string[]
  onSelectionChange: (selected: string[]) => void
  onRun: (testIds: string[]) => void
  onEdit: (testId: string) => void
  onDelete: (testId: string) => void
}

export function TestList({
  tests,
  selectedTests,
  onSelectionChange,
  onRun,
  onEdit,
  onDelete,
}: TestListProps) {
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
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">
              <Checkbox
                checked={allSelected}
                onCheckedChange={handleSelectAll}
                aria-label="Select all"
              />
            </TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>File Path</TableHead>
            <TableHead>Last Run</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-12"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tests.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                No tests found
              </TableCell>
            </TableRow>
          ) : (
            tests.map((test) => (
              <TableRow key={test.id}>
                <TableCell>
                  <Checkbox
                    checked={selectedTests.includes(test.id)}
                    onCheckedChange={(checked) => handleSelectTest(test.id, checked as boolean)}
                    aria-label={`Select ${test.name}`}
                  />
                </TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <Link
                      href={`/dashboard/tests/${test.id}`}
                      className="font-medium hover:underline"
                    >
                      {test.name}
                    </Link>
                    {test.description && (
                      <span className="text-sm text-muted-foreground">
                        {test.description}
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <span className="text-sm capitalize">{test.type}</span>
                  {test.suiteName && (
                    <div className="text-xs text-muted-foreground">
                      {test.suiteName}
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  {test.filePath && (
                    <code className="text-xs bg-muted px-1 py-0.5 rounded">
                      {test.filePath}
                    </code>
                  )}
                </TableCell>
                <TableCell>
                  {test.lastRunDate ? (
                    <div className="flex flex-col">
                      <span className="text-sm">{formatDate(test.lastRunDate)}</span>
                      {test.lastRunDuration && (
                        <span className="text-xs text-muted-foreground">
                          {formatDuration(test.lastRunDuration)}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-sm text-muted-foreground">Never</span>
                  )}
                </TableCell>
                <TableCell>
                  {test.lastRunStatus ? (
                    <TestStatusBadge status={test.lastRunStatus} />
                  ) : (
                    <span className="text-sm text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <IconDotsVertical className="h-4 w-4" />
                        <span className="sr-only">Open menu</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onRun([test.id])}>
                        <IconPlayerPlay className="mr-2 h-4 w-4" />
                        Run
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onEdit(test.id)}>
                        <IconEdit className="mr-2 h-4 w-4" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => onDelete(test.id)}
                        className="text-destructive"
                      >
                        <IconTrash className="mr-2 h-4 w-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}
