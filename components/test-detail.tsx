"use client"

import * as React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatDate } from "@/lib/utils/test-helpers"

export interface TestDetailData {
  id: string
  name: string
  type: 'suite' | 'case'
  description?: string | null
  suiteId?: string
  suiteName?: string
  filePath?: string
  testName?: string
  createdAt: string
  updatedAt: string
}

interface TestDetailProps {
  test: TestDetailData
}

export function TestDetail({ test }: TestDetailProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>{test.name}</CardTitle>
            <CardDescription>
              {test.type === 'suite' ? 'Test Suite' : 'Test Case'}
              {test.suiteName && ` • ${test.suiteName}`}
            </CardDescription>
          </div>
          <Badge variant="outline" className="capitalize">
            {test.type}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {test.description && (
          <div>
            <h3 className="text-sm font-medium mb-2">Description</h3>
            <p className="text-sm text-muted-foreground">{test.description}</p>
          </div>
        )}

        {test.filePath && (
          <div>
            <h3 className="text-sm font-medium mb-2">File Path</h3>
            <code className="text-xs bg-muted px-2 py-1 rounded block">
              {test.filePath}
            </code>
          </div>
        )}

        {test.testName && (
          <div>
            <h3 className="text-sm font-medium mb-2">Test Name</h3>
            <code className="text-xs bg-muted px-2 py-1 rounded block">
              {test.testName}
            </code>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 pt-4 border-t">
          <div>
            <h3 className="text-sm font-medium mb-1">Created</h3>
            <p className="text-sm text-muted-foreground">
              {formatDate(test.createdAt)}
            </p>
          </div>
          <div>
            <h3 className="text-sm font-medium mb-1">Last Updated</h3>
            <p className="text-sm text-muted-foreground">
              {formatDate(test.updatedAt)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
